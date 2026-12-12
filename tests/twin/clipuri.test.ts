import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { seedClipuri, SEED_CAMPAIGN_ID } from '../../src/domain/clipuri/seed'
import { syncLiveCampaigns } from '../../src/domain/clipuri/cron'
import { pickProviders } from '../../src/domain/clipuri/providers'
import { seedDemoBuyers } from '../../src/domain/demo-seed'
import type { Store } from '../../src/domain/store'
import { GET as cronGet } from '../../src/app/api/cron/clipuri/route'
import { createSeededStore } from '../../src/twin/context'
import { createTwinYoga } from '../../src/twin/yoga'

let store: Store
let yoga: ReturnType<typeof createTwinYoga>

async function gql(query: string, variables?: Record<string, unknown>) {
  const res = await yoga.fetch('http://twin.test/api/graphql', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  })
  return (await res.json()) as { data: Record<string, any>; errors?: unknown[] } // eslint-disable-line @typescript-eslint/no-explicit-any
}

const NOW = '2026-11-26T12:00:00Z'

beforeEach(() => {
  store = createSeededStore()
  seedDemoBuyers(store)
  seedClipuri(store)
  yoga = createTwinYoga(store, () => new Date(NOW), undefined, undefined, pickProviders({}))
})
afterEach(() => vi.unstubAllEnvs())

describe('scena_ Clipuri', () => {
  it('campania de pornire se vede cu regulile, premiile și eticheta de simulare', async () => {
    const c = (await gql(`{ scena_campaigns { id title status participant_count uses_simulated last_read_at rules { hashtags min_views_per_clip min_age platforms } prizes { place_from place_to label } materials { title kind } } }`)).data.scena_campaigns
    expect(c).toHaveLength(1)
    expect(c[0]).toMatchObject({ id: SEED_CAMPAIGN_ID, status: 'live', participant_count: 14, uses_simulated: true, last_read_at: '2026-11-26T12:00:00.000Z' })
    expect(c[0].rules).toMatchObject({ hashtags: ['BeachPlease2027', 'ScenaDemo'], min_views_per_clip: 5000, min_age: 18 })
    expect(c[0].prizes[0].label).toBe('Acces backstage și timp cu artistul preferat')
    expect((await gql(`query($i:String!){ scena_campaign(id:$i){ title } }`, { i: SEED_CAMPAIGN_ID })).data.scena_campaign.title).toBe('Beach, Please! 2027 · Clipuri')
  })

  it('clasamentul: zece locuri, limita, și biletele aduse de fanul ANDRU27', async () => {
    const top = (await gql(`query($c:String!){ scena_leaderboard(campaignId:$c){ rank display_name total_views eligible_clips accounts growth_last_sync tickets_brought prize } }`, { c: SEED_CAMPAIGN_ID })).data.scena_leaderboard
    expect(top).toHaveLength(10)
    expect(top.map((r: { rank: number }) => r.rank)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    expect(top.find((r: { display_name: string }) => r.display_name === 'Fan demo').tickets_brought).toBe(4)
    const three = (await gql(`query($c:String!){ scena_leaderboard(campaignId:$c, limit:3){ rank } }`, { c: SEED_CAMPAIGN_ID })).data.scena_leaderboard
    expect(three).toHaveLength(3)
  })

  it('pagina participantului, cu clipuri și motive în română', async () => {
    const row = (await gql(`query($c:String!){ scena_leaderboard(campaignId:$c, limit:1){ fan_id } }`, { c: SEED_CAMPAIGN_ID })).data.scena_leaderboard[0]
    const p = (await gql(`query($c:String!,$f:String!){ scena_participant(campaignId:$c, fanId:$f){ display_name rank code total_views simulated accounts { handle provider verified } clips { views growth eligible reasons moderation simulated } } }`, { c: SEED_CAMPAIGN_ID, f: row.fan_id })).data.scena_participant
    expect(p.rank).toBe(1)
    expect(p.simulated).toBe(true)
    expect(p.accounts.every((a: { provider: string }) => a.provider === 'simulated')).toBe(true)
    expect(p.clips.length).toBeGreaterThan(0)
    expect(p.clips.every((c: { eligible: boolean; reasons: string[] }) => c.eligible === (c.reasons.length === 0))).toBe(true)
  })

  it('parcurs complet: creare, înscriere, cont, clip, citire, clasament, moderare', async () => {
    const created = (await gql(`mutation($i:scena_CampaignInput!){ scena_createCampaign(input:$i){ campaign{ id status rules{ hashtags starts_at } prizes{ label } } user_errors{ code } } }`, {
      i: { event_name: 'NIBIRU', organizer: 'NIBIRU', title: 'NIBIRU · Clipuri', platforms: ['tiktok'], hashtags: ['#Nibiru'], starts_at: '2026-11-15', ends_at: '2027-02-01', min_views_per_clip: 1000, prizes: [{ place_from: 1, place_to: 1, benefit_id: 'benefit:clipuri:merch' }] },
    })).data.scena_createCampaign
    expect(created.user_errors).toEqual([])
    expect(created.campaign.rules.hashtags).toEqual(['Nibiru'])
    expect(created.campaign.prizes[0].label).toBe('Merch')
    const cid = created.campaign.id

    const joined = (await gql(`mutation($c:String!){ scena_joinCampaign(campaignId:$c, email:"ana@example.test", display_name:"Ana", birth_year:1999, accepts_label_rule:true){ participant{ fan_id code } user_errors{ code } } }`, { c: cid })).data.scena_joinCampaign
    expect(joined.user_errors).toEqual([])
    expect(store.coupons.get(joined.participant.code)).toBe(joined.participant.fan_id)

    const acc = (await gql(`mutation($c:String!,$f:String!){ scena_connectAccount(campaignId:$c, fanId:$f, platform:"tiktok", handle:"@ana.pop"){ account{ id verified provider } user_errors{ code } } }`, { c: cid, f: joined.participant.fan_id })).data.scena_connectAccount
    expect(acc.account).toMatchObject({ verified: true, provider: 'simulated' })

    const clip = (await gql(`mutation($c:String!,$a:String!){ scena_registerClip(campaignId:$c, accountId:$a, url:"https://www.tiktok.com/@ana.pop/video/7312345678901234567"){ clip{ id platform eligibility{ ok reasons } } user_errors{ code } } }`, { c: cid, a: acc.account.id })).data.scena_registerClip
    expect(clip.clip.platform).toBe('tiktok')
    expect(clip.clip.eligibility).toEqual({ ok: false, reasons: ['BELOW_MIN_VIEWS'] })

    const synced = (await gql(`mutation($c:String!){ scena_syncCampaign(campaignId:$c){ clips snapshots flagged user_errors{ code } } }`, { c: cid })).data.scena_syncCampaign
    expect(synced.user_errors).toEqual([])
    expect(synced.clips).toBeGreaterThanOrEqual(1)
    expect(synced.snapshots).toBe(synced.clips)

    // the reviewing call on an unflagged clip is refused, not thrown
    const refused = (await gql(`mutation($i:String!){ scena_reviewClip(clipId:$i, decision:"clear"){ clip{ id } user_errors{ code } } }`, { i: clip.clip.id })).data.scena_reviewClip
    expect(refused.user_errors[0].code).toBe('NOT_FLAGGED')
    const removed = (await gql(`mutation($i:String!){ scena_reviewClip(clipId:$i, decision:"remove", by:"jurist:x"){ clip{ moderation eligibility{ reasons } } user_errors{ code } } }`, { i: clip.clip.id })).data.scena_reviewClip
    expect(removed.clip.moderation).toBe('removed')
    expect(removed.clip.eligibility.reasons).toContain('REMOVED_BY_MODERATOR')

    const upd = (await gql(`mutation($c:String!){ scena_updateCampaignRules(campaignId:$c, input:{ min_views_per_clip: 20 }){ campaign{ rules{ min_views_per_clip hashtags } } user_errors{ code } } }`, { c: cid })).data.scena_updateCampaignRules
    expect(upd.campaign.rules).toEqual({ min_views_per_clip: 20, hashtags: ['Nibiru'] })
  })

  it('sub 18 ani și fără acceptare vin ca user_errors', async () => {
    const q = `mutation($b:Int!,$a:Boolean!){ scena_joinCampaign(campaignId:"${SEED_CAMPAIGN_ID}", email:"mic@example.test", display_name:"Mic", birth_year:$b, accepts_label_rule:$a){ participant{ fan_id } user_errors{ code } } }`
    expect((await gql(q, { b: 2015, a: true })).data.scena_joinCampaign.user_errors.map((e: { code: string }) => e.code)).toEqual(['UNDERAGE'])
    expect((await gql(q, { b: 1999, a: false })).data.scena_joinCampaign.user_errors.map((e: { code: string }) => e.code)).toEqual(['LABEL_RULE_REQUIRED'])
  })

  it('id-uri necunoscute dau null, listă goală sau user_errors, niciodată excepții', async () => {
    const queries = [
      `{ scena_campaign(id:"nu-exista"){ id } }`,
      `{ scena_leaderboard(campaignId:"nu-exista"){ rank } }`,
      `{ scena_participant(campaignId:"nu-exista", fanId:"nu-exista"){ rank } }`,
      `{ scena_participant(campaignId:"${SEED_CAMPAIGN_ID}", fanId:"nu-exista"){ rank } }`,
    ]
    for (const q of queries) {
      const r = await gql(q)
      expect(r.errors).toBeUndefined()
    }
    expect((await gql(queries[1])).data.scena_leaderboard).toEqual([])
    expect((await gql(queries[0])).data.scena_campaign).toBeNull()
    expect((await gql(queries[3])).data.scena_participant).toBeNull()
    for (const m of [
      `mutation { scena_joinCampaign(campaignId:"x", email:"a@example.test", display_name:"A", birth_year:1990, accepts_label_rule:true){ user_errors{ code } } }`,
      `mutation { scena_connectAccount(campaignId:"x", fanId:"y", platform:"tiktok", handle:"@a"){ user_errors{ code } } }`,
      `mutation { scena_connectAccount(campaignId:"${SEED_CAMPAIGN_ID}", fanId:"y", platform:"myspace", handle:"@a"){ user_errors{ code } } }`,
      `mutation { scena_registerClip(campaignId:"x", accountId:"y", url:"z"){ user_errors{ code } } }`,
      `mutation { scena_syncCampaign(campaignId:"x"){ user_errors{ code } } }`,
      `mutation { scena_reviewClip(clipId:"x", decision:"clear"){ user_errors{ code } } }`,
      `mutation { scena_reviewClip(clipId:"x", decision:"nimic"){ user_errors{ code } } }`,
      `mutation { scena_updateCampaignRules(campaignId:"x", input:{ min_views_per_clip: 1 }){ user_errors{ code } } }`,
      `mutation { scena_createCampaign(input:{ event_name:"", organizer:"", title:"", platforms:[], hashtags:[], starts_at:"gresit", ends_at:"gresit", min_views_per_clip:-5 }){ user_errors{ code } } }`,
    ]) {
      const r = await gql(m)
      expect(r.errors).toBeUndefined()
      const payload = Object.values(r.data)[0] as { user_errors: { code: string }[] }
      expect(payload.user_errors.length).toBeGreaterThan(0)
    }
  })
})

describe('cron Clipuri', () => {
  it('citește o dată fiecare campanie live și adaugă câte o citire pe clip', async () => {
    const before = store.snapshots.size
    const r = await syncLiveCampaigns(store, pickProviders({}), new Date('2026-11-27T12:00:00Z'))
    expect(r).toHaveLength(1)
    expect(r[0]).toMatchObject({ campaign_id: SEED_CAMPAIGN_ID, ok: true, error: null })
    expect(r[0].snapshots).toBeGreaterThan(30)
    expect(store.snapshots.size).toBe(before + r[0].snapshots)
  })
  it('sare peste campaniile care nu sunt live', async () => {
    const c = store.campaigns.get(SEED_CAMPAIGN_ID)!
    store.campaigns.set(c.id, { ...c, status: 'ended' })
    expect(await syncLiveCampaigns(store, pickProviders({}), new Date('2026-11-27T12:00:00Z'))).toEqual([])
  })
  it('ruta GET /api/cron/clipuri cere secretul când e setat', async () => {
    vi.stubEnv('CRON_SECRET', 's3cret')
    expect((await cronGet(new Request('http://x.test/api/cron/clipuri'))).status).toBe(401)
    const ok = await cronGet(new Request('http://x.test/api/cron/clipuri', { headers: { authorization: 'Bearer s3cret' } }))
    expect(ok.status).toBe(200)
    expect(await ok.json()).toMatchObject({ campaigns: expect.any(Number) })
  })
})
