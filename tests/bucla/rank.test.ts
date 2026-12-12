import { describe, expect, it } from 'vitest'
import { decidePerk, fanRanking, PROPOSE_TOP, proposals } from '../../src/domain/bucla/rank'
import { listCampaigns } from '../../src/domain/clipuri/campaign'
import { newStore, whoCreator, whoHead, whoOrganizer, whoOwner, whoArtist } from '../studio/helpers'
import { buyThrough, clipOf, codeOf, modelOf, at } from './helpers'

function world() {
  const s = newStore()
  const campaign = listCampaigns(s)[0]
  const clip = clipOf(s, modelOf(s, 0), 'Piesa X', { campaign: campaign.id })
  const fans = [...s.participants.values()].filter((p) => p.campaign_id === campaign.id).slice(0, 5)
  const own = codeOf(s, clip)
  const mine = fans.map((f) => codeOf(s, clip, f.fan_id))
  return { s, clip, fans, own, mine }
}

describe('clasamentul fanilor după comenzile aduse', () => {
  it('numără doar comenzile care au venit prin linkul personal al fanului, în ordinea comenzilor, apoi a valorii', () => {
    const { s, fans, mine, own } = world()
    buyThrough(s, mine[0], 'a1@example.test')
    buyThrough(s, mine[0], 'a2@example.test')
    buyThrough(s, mine[0], 'a3@example.test')
    buyThrough(s, mine[2], 'c1@example.test')
    buyThrough(s, mine[2], 'c2@example.test')
    buyThrough(s, mine[1], 'b1@example.test')
    buyThrough(s, own, 'clip@example.test') // through the clip's own link: no fan
    buyThrough(s, null, 'nimeni@example.test')
    const r = fanRanking(s)
    expect(r.map((x) => [x.fan_id, x.orders])).toEqual([[fans[0].fan_id, 3], [fans[2].fan_id, 2], [fans[1].fan_id, 1]])
    expect(r[0].rank).toBe(1)
    expect(r[0].value).toBe([...s.orders.values()].filter((o) => o.attribution?.fan_id === fans[0].fan_id).reduce((n, o) => n + o.totals.grand_total, 0))
    expect(r[0].name).toBe(fans[0].display_name)
  })

  it('un fan fără nicio comandă adusă nu e în clasament', () => {
    const { s } = world()
    expect(fanRanking(s)).toEqual([])
    expect(proposals(s)).toEqual([])
  })

  it('primii PROPUNE_TOP sunt propuși; ceilalți nu; nimic nu e acordat singur', () => {
    const { s, fans, mine } = world()
    for (let i = 0; i < 4; i++) buyThrough(s, mine[i], `p${i}@example.test`)
    buyThrough(s, mine[0], 'p0b@example.test')
    expect(PROPOSE_TOP).toBe(3)
    const p = proposals(s)
    expect(p).toHaveLength(3)
    expect(p[0].fan_id).toBe(fans[0].fan_id)
    expect(fanRanking(s)).toHaveLength(4)
    expect(fanRanking(s)[3].proposed).toBe(false)
    expect(s.buclaPerks.size).toBe(0)
    expect(s.journal.all().some((e) => e.type === 'bucla.perk_decided')).toBe(false)
  })
})

describe('avantajul de demo îl aprobă un om, cu jurnal', () => {
  it('șeful Social îl acordă: înregistrare cu cine, când și cifrele de atunci, plus o linie de jurnal; propunerea dispare din listă', () => {
    const { s, fans, mine } = world()
    buyThrough(s, mine[0], 'x1@example.test')
    buyThrough(s, mine[0], 'x2@example.test')
    const r = decidePerk(s, whoHead(s), { fan_id: fans[0].fan_id, approve: true }, at(900))
    if (!r.ok) throw new Error(r.errors[0].message)
    expect(r.value).toMatchObject({ fan_id: fans[0].fan_id, perk: 'acces_prioritar', status: 'acordat', orders: 2, decided_at: at(900).toISOString() })
    expect(r.value.decided_by).toContain('Head of Social')
    expect(s.buclaPerks.get(fans[0].fan_id)).toEqual(r.value)
    const line = s.journal.all().filter((e) => e.type === 'bucla.perk_decided')
    expect(line).toHaveLength(1)
    expect(line[0].data).toMatchObject({ fan_id: fans[0].fan_id, approved: true, orders: 2 })
    expect(proposals(s)).toEqual([])
    expect(fanRanking(s)[0]).toMatchObject({ proposed: false, perk: { status: 'acordat' } })
  })

  it('organizatorul și proprietarul pot hotărî; refuzul își păstrează motivul', () => {
    const { s, fans, mine } = world()
    buyThrough(s, mine[0], 'o1@example.test')
    buyThrough(s, mine[1], 'o2@example.test')
    const a = decidePerk(s, whoOrganizer(s), { fan_id: fans[0].fan_id, approve: true }, at(900))
    expect(a).toMatchObject({ ok: true })
    const b = decidePerk(s, whoOwner(s), { fan_id: fans[1].fan_id, approve: false, reason: 'cont suspect' }, at(901))
    expect(b.ok && b.value).toMatchObject({ status: 'refuzat', reason: 'cont suspect' })
  })

  it('un creator, un artist sau cineva fără rol nu hotărăște; nici un fan din afara propunerii; nici a doua oară', () => {
    const { s, fans, mine } = world()
    for (let i = 0; i < 4; i++) buyThrough(s, mine[i], `q${i}@example.test`)
    buyThrough(s, mine[0], 'q0b@example.test')
    expect(decidePerk(s, whoCreator(s), { fan_id: fans[0].fan_id, approve: true }, at(900))).toMatchObject({ ok: false, errors: [{ code: 'NOT_ENTITLED' }] })
    expect(decidePerk(s, whoArtist(s), { fan_id: fans[0].fan_id, approve: true }, at(900))).toMatchObject({ ok: false, errors: [{ code: 'NOT_ENTITLED' }] })
    const last = fanRanking(s)[3].fan_id
    expect(decidePerk(s, whoHead(s), { fan_id: last, approve: true }, at(900))).toMatchObject({ ok: false, errors: [{ code: 'NOT_PROPOSED' }] })
    expect(decidePerk(s, whoHead(s), { fan_id: 'oricine', approve: true }, at(900))).toMatchObject({ ok: false, errors: [{ code: 'NOT_PROPOSED' }] })
    expect(decidePerk(s, whoHead(s), { fan_id: fans[0].fan_id, approve: true }, at(900)).ok).toBe(true)
    expect(decidePerk(s, whoHead(s), { fan_id: fans[0].fan_id, approve: false }, at(901))).toMatchObject({ ok: false, errors: [{ code: 'ALREADY_DECIDED' }] })
    expect(s.buclaPerks.size).toBe(1)
  })
})

describe('ce vede participantul din Buclă', () => {
  it('clipurile oficiale ale campaniei, cu linkul lui doar după ce și-l ia, cifrele linkului lui și locul în clasament', async () => {
    const { myLoop } = await import('../../src/domain/bucla/me')
    const { recordOpen } = await import('../../src/domain/bucla/track')
    const { ensureLink } = await import('../../src/domain/bucla/links')
    const s = newStore()
    const campaign = listCampaigns(s)[0]
    const clip = clipOf(s, modelOf(s, 0), 'Piesa Y', { campaign: campaign.id })
    const fans = [...s.participants.values()].filter((p) => p.campaign_id === campaign.id).slice(0, 2)
    const before = myLoop(s, campaign.id, fans[0].fan_id)
    expect(before.clips).toHaveLength(1)
    expect(before.clips[0]).toMatchObject({ clip_id: clip, link: null })
    expect(before.standing).toBeNull()
    const mine = ensureLink(s, clip, fans[0].fan_id, at(900))
    if (!mine.ok) throw new Error('link')
    recordOpen(s, { code: mine.value.code, session: 'a1b2c3d4-e5f6-4789-a012-3456789abcde' }, at(1000))
    buyThrough(s, mine.value.code, 'me@example.test', at(600), 'a1b2c3d4-e5f6-4789-a012-3456789abcde')
    const after = myLoop(s, campaign.id, fans[0].fan_id)
    expect(after.clips[0].link).toEqual({ code: mine.value.code, opens: 1, carts: 1, orders: 1 })
    expect(after.standing).toMatchObject({ rank: 1, orders: 1, proposed: true })
    // another participant's link is not counted for this one
    expect(myLoop(s, campaign.id, fans[1].fan_id).clips[0].link).toBeNull()
    expect(myLoop(s, campaign.id, fans[1].fan_id).standing).toBeNull()
    // a clip that is not tied to this campaign is not offered
    expect(myLoop(s, 'alta-campanie', fans[0].fan_id).clips).toEqual([])
  })
})
