import { describe, expect, it } from 'vitest'
import { reviewClip } from '../../src/domain/clipuri/review'
import { computeEligibility, suspiciousGrowth } from '../../src/domain/clipuri/rules'
import { youtubeProvider, simulatedProvider, type RemoteClip, type SocialProvider } from '../../src/domain/clipuri/providers'
import { syncCampaign } from '../../src/domain/clipuri/sync'
import type { Campaign, Clip, ConnectedAccount, Platform, ViewSnapshot } from '../../src/domain/clipuri/types'
import { connectAccount, updateCampaignRules } from '../../src/domain/clipuri/campaign'
import { list } from '../../src/domain/journal'
import { connect, join, NOW, registerUrl, setup } from './helpers'

const snap = (view_count: number, like_count = 0, comment_count = 0, at = '2026-11-20T00:00:00.000Z'): ViewSnapshot => ({ clip_id: 'c', at, view_count, like_count, comment_count })

const TAGS = '#BeachPlease2027 #ScenaDemo'
const remote = (id: string, views: number, over: Partial<RemoteClip> = {}): RemoteClip => ({
  external_id: id,
  url: `https://example.test/${id}`,
  caption: `Clip ${TAGS}`,
  published_at: '2026-11-20T10:00:00.000Z',
  view_count: views,
  like_count: Math.round(views * 0.05),
  comment_count: Math.round(views * 0.005),
  owner_external_id: '',
  ...over,
})

/** A provider that answers from a function; the owner defaults to the account asked about. */
function scripted(platform: Platform, fn: (account: ConnectedAccount, now: Date) => RemoteClip[]): SocialProvider {
  return { platform, kind: 'simulated', fetchClips: async (a, _c, now) => fn(a, now).map((r) => ({ ...r, owner_external_id: r.owner_external_id || a.external_id })) }
}

const clipOf = (store: ReturnType<typeof setup>['store']) => [...store.clips.values()]
const snapsOf = (store: ReturnType<typeof setup>['store'], clipId: string) => [...store.snapshots.values()].filter((s) => s.clip_id === clipId)
const T = (h: number) => new Date(Date.UTC(2026, 10, 26, h))

describe('regulile de eligibilitate', () => {
  const { campaign } = setup()
  const account: ConnectedAccount = { id: 'tiktok:@a', fan_id: 'f', platform: 'tiktok', handle: '@a', external_id: '@a', provider: 'simulated', verified: true, connected_at: '' }
  const clip = (over: Partial<Clip> = {}): Clip => ({
    id: 'c', campaign_id: campaign.id, account_id: account.id, platform: 'tiktok', external_id: 'x', url: 'u',
    caption: TAGS, published_at: '2026-11-20T10:00:00.000Z', owner_ok: true, eligibility: { ok: false, reasons: [] }, moderation: 'none', ...over,
  })
  const check = (c: Clip, views = 6000, camp: Campaign = campaign, acc: ConnectedAccount | null = account) => computeEligibility(camp, c, acc ?? undefined, [snap(views)])

  it('un clip în regulă este eligibil', () => {
    expect(check(clip())).toEqual({ ok: true, reasons: [] })
  })
  it('hashtagul nu ține cont de litere mari și poate lipsi diezul', () => {
    expect(check(clip({ caption: '#beachplease2027 #SCENADEMO' })).ok).toBe(true)
    expect(check(clip({ caption: 'beachplease2027 scenademo super' })).ok).toBe(true)
    expect(check(clip({ caption: 'Salut! #BeachPlease2027, #ScenaDemo.' })).ok).toBe(true)
  })
  it('lipsa oricărui hashtag obligatoriu sau un hashtag doar asemănător nu trece', () => {
    expect(check(clip({ caption: '#BeachPlease2027' })).reasons).toEqual(['MISSING_HASHTAG'])
    expect(check(clip({ caption: '#BeachPlease20271 #ScenaDemo' })).reasons).toEqual(['MISSING_HASHTAG'])
    expect(check(clip({ caption: '' })).reasons).toEqual(['MISSING_HASHTAG'])
  })
  it('fereastra se măsoară după data postării', () => {
    expect(check(clip({ published_at: '2026-11-14T23:59:00.000Z' })).reasons).toEqual(['OUTSIDE_WINDOW'])
    expect(check(clip({ published_at: '2027-07-07T00:00:00.000Z' })).reasons).toEqual(['OUTSIDE_WINDOW'])
    expect(check(clip({ published_at: '2027-07-06T20:00:00.000Z' })).ok).toBe(true)
    expect(check(clip({ published_at: null })).reasons).toEqual(['OUTSIDE_WINDOW'])
  })
  it('platformă nepermisă, cont neverificat, clip al altui cont', () => {
    expect(check(clip(), 6000, { ...campaign, rules: { ...campaign.rules, platforms: ['youtube'] } }).reasons).toEqual(['PLATFORM_NOT_ALLOWED'])
    expect(check(clip(), 6000, campaign, { ...account, verified: false }).reasons).toEqual(['ACCOUNT_NOT_VERIFIED'])
    expect(check(clip(), 6000, campaign, null).reasons).toEqual(['ACCOUNT_NOT_VERIFIED'])
    expect(check(clip({ owner_ok: false })).reasons).toEqual(['ACCOUNT_NOT_VERIFIED'])
  })
  it('pragul de views: sub prag nu, exact pragul da', () => {
    expect(check(clip(), 4999).reasons).toEqual(['BELOW_MIN_VIEWS'])
    expect(check(clip(), 5000).ok).toBe(true)
  })
  it('moderarea: semnalat și scos nu trec, clarificat trece', () => {
    expect(check(clip({ moderation: 'flagged' })).reasons).toEqual(['FLAGGED'])
    expect(check(clip({ moderation: 'removed' })).reasons).toEqual(['REMOVED_BY_MODERATOR'])
    expect(check(clip({ moderation: 'cleared' })).ok).toBe(true)
  })
  it('un clip încă necitit nu e eligibil și spune doar că n-are views', () => {
    expect(computeEligibility(campaign, clip({ caption: '', published_at: null }), account, []).reasons).toEqual(['BELOW_MIN_VIEWS'])
  })
})

describe('suspiciousGrowth', () => {
  it('adevărat: views de peste trei ori, +3000, aproape fără aprecieri', () => {
    expect(suspiciousGrowth([snap(1000, 50, 5, '2026-11-20T00:00:00Z'), snap(90000, 52, 5, '2026-11-21T00:00:00Z')])).toBe(true)
  })
  it('fals: creștere firească, cu aprecieri și comentarii', () => {
    expect(suspiciousGrowth([snap(1000, 50, 5, '2026-11-20T00:00:00Z'), snap(9000, 600, 60, '2026-11-21T00:00:00Z')])).toBe(false)
  })
  it('fals: triplare, dar câștig sub 3000', () => {
    expect(suspiciousGrowth([snap(500, 0, 0, '2026-11-20T00:00:00Z'), snap(2400, 0, 0, '2026-11-21T00:00:00Z')])).toBe(false)
  })
  it('fals: câștig mare, dar nu de trei ori', () => {
    expect(suspiciousGrowth([snap(20000, 0, 0, '2026-11-20T00:00:00Z'), snap(55000, 0, 0, '2026-11-21T00:00:00Z')])).toBe(false)
  })
  it('limita: exact trei ori nu este „mai mult de trei ori”', () => {
    expect(suspiciousGrowth([snap(2000, 0, 0, '2026-11-20T00:00:00Z'), snap(6000, 0, 0, '2026-11-21T00:00:00Z')])).toBe(false)
    expect(suspiciousGrowth([snap(2000, 0, 0, '2026-11-20T00:00:00Z'), snap(6001, 0, 0, '2026-11-21T00:00:00Z')])).toBe(true)
  })
  it('fals: aprecieri la 0,2% din câștig sau mai multe', () => {
    expect(suspiciousGrowth([snap(1000, 0, 0, '2026-11-20T00:00:00Z'), snap(11000, 20, 0, '2026-11-21T00:00:00Z')])).toBe(false)
    expect(suspiciousGrowth([snap(1000, 0, 0, '2026-11-20T00:00:00Z'), snap(11000, 19, 0, '2026-11-21T00:00:00Z')])).toBe(true)
  })
  it('compară doar citiri consecutive și are nevoie de două', () => {
    expect(suspiciousGrowth([])).toBe(false)
    expect(suspiciousGrowth([snap(100)])).toBe(false)
    expect(suspiciousGrowth([snap(100, 0, 0, '2026-11-20T00:00:00Z'), snap(5000, 400, 40, '2026-11-21T00:00:00Z'), snap(5100, 410, 41, '2026-11-22T00:00:00Z')])).toBe(false)
  })
})

describe('syncCampaign', () => {
  function oneClip(views: (now: Date) => number, over: Partial<RemoteClip> = {}) {
    const { store, campaign } = setup()
    const p = join(store, campaign.id, 'Ana')
    const acc = connect(store, campaign.id, p.fan_id, 'tiktok', '@ana')
    const provider = scripted('tiktok', (_a, now) => [remote('clip-1', views(now), over)])
    return { store, campaign, p, acc, providers: [provider] }
  }

  it('o campanie necunoscută dă eroare', async () => {
    const { store } = setup()
    const r = await syncCampaign(store, 'nu-exista', [], NOW)
    expect(!r.ok && r.errors[0].code).toBe('CAMPAIGN_NOT_FOUND')
  })

  it('descoperă clipurile, scrie un snapshot pe clip și raportează numerele', async () => {
    const { store, campaign, providers } = oneClip(() => 8000)
    const r = await syncCampaign(store, campaign.id, providers, T(10))
    expect(r).toEqual({ ok: true, value: { clips: 1, snapshots: 1, flagged: 0 } })
    const [c] = clipOf(store)
    expect(c).toMatchObject({ external_id: 'clip-1', platform: 'tiktok', published_at: '2026-11-20T10:00:00.000Z', owner_ok: true })
    expect(c.eligibility).toEqual({ ok: true, reasons: [] })
    expect(list(store, { type: 'clip.snapshot' })).toHaveLength(1)
  })

  it('snapshoturile se doar adaugă: unul pe citire, cele vechi rămân neschimbate', async () => {
    let views = 1000
    const { store, campaign, providers } = oneClip(() => (views += 500))
    await syncCampaign(store, campaign.id, providers, T(10))
    const [c] = clipOf(store)
    const first = { ...snapsOf(store, c.id)[0] }
    await syncCampaign(store, campaign.id, providers, T(11))
    await syncCampaign(store, campaign.id, providers, T(11)) // același moment: tot o citire nouă
    const all = snapsOf(store, c.id)
    expect(all).toHaveLength(3)
    expect(all[0]).toEqual(first)
    expect(all.map((s) => s.view_count)).toEqual([1500, 2000, 2500])
    expect(clipOf(store)).toHaveLength(1)
  })

  it('un clip sub prag nu e eligibil, apoi intră după ce crește', async () => {
    let views = 4000
    const { store, campaign, providers } = oneClip(() => views)
    await syncCampaign(store, campaign.id, providers, T(10))
    expect(clipOf(store)[0].eligibility).toEqual({ ok: false, reasons: ['BELOW_MIN_VIEWS'] })
    views = 6200
    await syncCampaign(store, campaign.id, providers, T(11))
    expect(clipOf(store)[0].eligibility).toEqual({ ok: true, reasons: [] })
  })

  it('o schimbare a regulilor se aplică și clipurilor deja citite', async () => {
    const { store, campaign, providers } = oneClip(() => 6000)
    await syncCampaign(store, campaign.id, providers, T(10))
    expect(clipOf(store)[0].eligibility.ok).toBe(true)
    updateCampaignRules(store, campaign.id, { min_views_per_clip: 10000 }, T(11))
    expect(clipOf(store)[0].eligibility.reasons).toEqual(['BELOW_MIN_VIEWS'])
    updateCampaignRules(store, campaign.id, { hashtags: ['AltTag'] }, T(12))
    expect(clipOf(store)[0].eligibility.reasons).toEqual(['MISSING_HASHTAG', 'BELOW_MIN_VIEWS'])
  })

  it('un salt brusc fără aprecieri semnalează clipul, care iese până decide un om', async () => {
    const { store, campaign } = oneClip(() => 0)
    let views = 1000
    let likes = 50
    const providers = [scripted('tiktok', () => [remote('clip-1', views, { like_count: likes, comment_count: 5 })])]
    await syncCampaign(store, campaign.id, providers, T(10))
    views = 90000
    likes = 52
    const r = await syncCampaign(store, campaign.id, providers, T(11))
    expect(r.ok && r.value.flagged).toBe(1)
    const [c] = clipOf(store)
    expect(c.moderation).toBe('flagged')
    expect(c.eligibility).toEqual({ ok: false, reasons: ['FLAGGED'] })
    expect(list(store, { type: 'clip.flagged' })).toHaveLength(1)
    // a third reading does not flag it again
    const again = await syncCampaign(store, campaign.id, providers, T(12))
    expect(again.ok && again.value.flagged).toBe(0)
    expect(list(store, { type: 'clip.flagged' })).toHaveLength(1)
  })

  it('după „clear” clipul revine și nu mai e semnalat pe aceleași date; „remove” îl scoate definitiv', async () => {
    const { store, campaign } = oneClip(() => 0)
    let views = 1000
    const providers = [scripted('tiktok', () => [remote('clip-1', views, { like_count: 50, comment_count: 5 })])]
    await syncCampaign(store, campaign.id, providers, T(10))
    views = 90000
    await syncCampaign(store, campaign.id, providers, T(11))
    const id = clipOf(store)[0].id

    const cleared = reviewClip(store, id, 'clear', 'organizator:demo', T(12))
    expect(cleared.ok && cleared.value.moderation).toBe('cleared')
    expect(cleared.ok && cleared.value.eligibility).toEqual({ ok: true, reasons: [] })
    await syncCampaign(store, campaign.id, providers, T(13))
    expect(clipOf(store)[0].moderation).toBe('cleared')
    expect(clipOf(store)[0].eligibility.ok).toBe(true)

    const removed = reviewClip(store, id, 'remove', 'organizator:demo', T(14))
    expect(removed.ok && removed.value.eligibility.reasons).toEqual(['REMOVED_BY_MODERATOR'])
    await syncCampaign(store, campaign.id, providers, T(15))
    expect(clipOf(store)[0].eligibility.reasons).toEqual(['REMOVED_BY_MODERATOR'])
    const events = list(store, { type: 'clip.reviewed' })
    expect(events.map((e) => e.data.decision)).toEqual(['clear', 'remove'])
    expect(events[0].actor).toBe('organizator:demo')
  })

  it('reviewClip: clip necunoscut, decizie greșită, „clear” pe clip nesemnalat', () => {
    const { store, campaign } = setup()
    expect(reviewClip(store, 'nu-exista', 'clear', 'x', NOW)).toMatchObject({ ok: false })
    const p = join(store, campaign.id, 'Ana')
    const acc = connect(store, campaign.id, p.fan_id, 'tiktok', '@ana')
    const c = registerUrl(store, campaign.id, acc.id, 'https://www.tiktok.com/@ana/video/7312345678901234567')
    const notFlagged = reviewClip(store, c.id, 'clear', 'x', NOW)
    expect(!notFlagged.ok && notFlagged.errors[0].code).toBe('NOT_FLAGGED')
    // @ts-expect-error a decision outside the two allowed values
    const bad = reviewClip(store, c.id, 'altceva', 'x', NOW)
    expect(!bad.ok && bad.errors[0].code).toBe('BAD_DECISION')
  })

  it('o citire ratată a unui cont nu oprește celelalte conturi și se scrie în jurnal', async () => {
    const { store, campaign } = setup()
    const a = join(store, campaign.id, 'Ana')
    const b = join(store, campaign.id, 'Bogdan')
    connect(store, campaign.id, a.fan_id, 'tiktok', '@ana')
    connect(store, campaign.id, b.fan_id, 'instagram', '@bogdan')
    const broken: SocialProvider = { platform: 'tiktok', kind: 'simulated', fetchClips: async () => { throw new Error('HTTP 500') } }
    const r = await syncCampaign(store, campaign.id, [broken, scripted('instagram', () => [remote('ig-1', 7000)])], NOW)
    expect(r).toEqual({ ok: true, value: { clips: 1, snapshots: 1, flagged: 0 } })
    const failed = list(store, { type: 'campaign.sync_failed' })
    expect(failed).toHaveLength(1)
    expect(String(failed[0].data.error)).toContain('HTTP 500')
  })

  it('un cont fără furnizor potrivit e raportat, nu ignorat în tăcere', async () => {
    const { store, campaign } = setup()
    const a = join(store, campaign.id, 'Ana')
    connect(store, campaign.id, a.fan_id, 'tiktok', '@ana')
    const r = await syncCampaign(store, campaign.id, [], NOW)
    expect(r).toEqual({ ok: true, value: { clips: 0, snapshots: 0, flagged: 0 } })
    expect(list(store, { type: 'campaign.sync_failed' })).toHaveLength(1)
  })

  it('furnizorul simulat descoperă singur clipuri pentru un cont și se leagă de contul lui', async () => {
    const { store, campaign } = setup()
    const a = join(store, campaign.id, 'Ana')
    const acc = connect(store, campaign.id, a.fan_id, 'tiktok', '@ana')
    const r = await syncCampaign(store, campaign.id, [simulatedProvider('tiktok')], new Date('2026-11-26T12:00:00Z'))
    expect(r.ok && r.value.clips).toBeGreaterThanOrEqual(2)
    expect(clipOf(store).every((c) => c.account_id === acc.id && c.campaign_id === campaign.id)).toBe(true)
  })

  it('un clip înregistrat prin link primește cifre după prima citire', async () => {
    const { store, campaign } = setup()
    const a = join(store, campaign.id, 'Ana')
    const acc = connect(store, campaign.id, a.fan_id, 'tiktok', '@ana')
    const c = registerUrl(store, campaign.id, acc.id, 'https://www.tiktok.com/@ana/video/7312345678901234567')
    expect(c.published_at).toBeNull()
    await syncCampaign(store, campaign.id, [simulatedProvider('tiktok')], new Date('2026-11-26T12:00:00Z'))
    const after = store.clips.get(c.id)!
    expect(after.published_at).not.toBeNull()
    expect(snapsOf(store, c.id)).toHaveLength(1)
  })
})

describe('YouTube real, prin sync', () => {
  const CHANNEL = 'UCabcdefghijklmnopqrstuv'
  const body = (channel: string, description: string) => ({
    items: [{ id: 'dQw4w9WgXcQ', snippet: { title: 'T', description, channelId: channel, publishedAt: '2026-11-20T10:00:00Z' }, statistics: { viewCount: '9000', likeCount: '400', commentCount: '30' } }],
  })
  async function run(channel: string, description: (code: string) => string) {
    const { store, campaign } = setup()
    const p = join(store, campaign.id, 'Ana')
    const acc = connectAccount(store, campaign.id, { fan_id: p.fan_id, platform: 'youtube', handle: `https://www.youtube.com/channel/${CHANNEL}`, youtubeLive: true }, NOW)
    if (!acc.ok) throw new Error('connect')
    registerUrl(store, campaign.id, acc.value.id, 'https://youtu.be/dQw4w9WgXcQ')
    const provider = youtubeProvider('K', async () => ({ ok: true, status: 200, json: async () => body(channel, description(p.code)) }))
    await syncCampaign(store, campaign.id, [provider], NOW)
    return { store, p, acc: store.accounts.get(acc.value.id)!, clip: clipOf(store)[0] }
  }
  it('verificat și eligibil cu canalul potrivit și codul în descriere', async () => {
    const { acc, clip } = await run(CHANNEL, (code) => `#BeachPlease2027 #ScenaDemo ${code}`)
    expect(acc.verified).toBe(true)
    expect(clip.eligibility).toEqual({ ok: true, reasons: [] })
  })
  it('fără codul în descriere contul rămâne neverificat', async () => {
    const { acc, clip } = await run(CHANNEL, () => '#BeachPlease2027 #ScenaDemo')
    expect(acc.verified).toBe(false)
    expect(clip.eligibility.reasons).toEqual(['ACCOUNT_NOT_VERIFIED'])
  })
  it('un video al altui canal nu se pune pe contul participantului, chiar cu codul în text', async () => {
    const { acc, clip } = await run('UCaltcanal0000000000000x', (code) => `#BeachPlease2027 #ScenaDemo ${code}`)
    expect(acc.verified).toBe(false)
    expect(clip.owner_ok).toBe(false)
    expect(clip.eligibility.reasons).toContain('ACCOUNT_NOT_VERIFIED')
  })
})
