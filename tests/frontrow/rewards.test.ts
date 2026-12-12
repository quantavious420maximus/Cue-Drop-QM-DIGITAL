import { describe, expect, it } from 'vitest'
import { enterFan } from '../../src/domain/frontrow/fans'
import { appendPoints, balanceOf, journalIsConsistent } from '../../src/domain/frontrow/journal'
import { availableOf, decideRequest, heldOf, requestQueue, requestReward, requestsOf, shopRows, stockLeft } from '../../src/domain/frontrow/rewards'
import type { FrontrowState } from '../../src/domain/frontrow/state'
import { artistActor, codes, countingBytes, fanActor, later, must, NOW, ORG, seed } from './helpers'

const give = (s: FrontrowState, fanId: string, delta: number, ref: string): FrontrowState => ({ ...s, journal: must(appendPoints(s.journal, { fanId, delta, reason: 'adjustment', ref }, NOW)).journal })

describe('the shop', () => {
  it('has the four rewards of the seed: merch is automatic, ticket, meet and greet and backstage are requests', () => {
    const rows = shopRows(seed(), null)
    expect(rows.map((r) => [r.reward.kind, r.reward.mode, r.reward.accreditation])).toEqual([['merch', 'auto', false], ['bilet', 'cerere', true], ['meet', 'cerere', true], ['backstage', 'cerere', true]])
    expect(rows.every((r) => r.reward.demo && r.left === r.reward.stock && r.blocker === null)).toBe(true)
  })

  it('gives merch at once when stock and balance allow, and takes the points at once', () => {
    const out = must(requestReward(seed(), 'w-1', fanActor('f-1'), NOW)) // f-1 has 160, merch costs 100
    expect(out.request).toMatchObject({ status: 'aprobata', auto: true, cost: 100, decidedAt: NOW.toISOString() })
    expect(balanceOf(out.state.journal, 'f-1')).toBe(60)
    expect(out.state.journal.at(-1)).toMatchObject({ fanId: 'f-1', delta: -100, reason: 'reward_spent', ref: out.request.id })
    expect(stockLeft(out.state, 'w-1')).toBe(7)
    expect(journalIsConsistent(out.state.journal)).toBe(true)
  })

  it('never goes below zero points: a fan without enough cannot take merch or ask for anything', () => {
    expect(codes(requestReward(seed(), 'w-1', fanActor('f-2'), NOW))).toEqual(['not_enough_points']) // f-2 has 10
    expect(codes(requestReward(seed(), 'w-4', fanActor('f-1'), NOW))).toEqual(['not_enough_points'])
    const spent = must(requestReward(seed(), 'w-1', fanActor('f-1'), NOW)).state
    expect(codes(requestReward(spent, 'w-1', fanActor('f-1'), NOW))).toEqual(['not_enough_points'])
    expect(balanceOf(spent.journal, 'f-1')).toBe(60)
  })

  it('holds the points of a request: the balance stays, the available part drops, and what is held cannot be spent twice', () => {
    const asked = must(requestReward(seed(), 'w-2', fanActor('f-5'), NOW)) // ticket 720, f-5 has 1210 and is superfan by lifetime
    expect(asked.request).toMatchObject({ status: 'in_asteptare', auto: false, cost: 720, decidedAt: null })
    expect(balanceOf(asked.state.journal, 'f-5')).toBe(1210)
    expect(heldOf(asked.state, 'f-5')).toBe(720)
    expect(availableOf(asked.state, 'f-5')).toBe(490)
    // 490 are free: backstage (540) no longer fits, meet (450) and merch (90) fit separately
    expect(codes(requestReward(asked.state, 'w-4', fanActor('f-5'), NOW))).toEqual(['not_enough_points'])
    expect(must(requestReward(asked.state, 'w-3', fanActor('f-5'), NOW)).request.cost).toBe(450)
    const merch = must(requestReward(asked.state, 'w-1', fanActor('f-5'), NOW))
    expect(availableOf(merch.state, 'f-5')).toBe(400)
    expect(balanceOf(merch.state.journal, 'f-5')).toBe(1120)
  })

  it('takes the held points out on approval, once, and writes the spending to the journal', () => {
    const asked = must(requestReward(seed(), 'w-2', fanActor('f-5'), NOW))
    const done = must(decideRequest(asked.state, asked.request.id, { kind: 'approve' }, ORG, later(1)))
    expect(done.request.status).toBe('aprobata')
    expect(balanceOf(done.state.journal, 'f-5')).toBe(490)
    expect(heldOf(done.state, 'f-5')).toBe(0)
    expect(done.state.journal.at(-1)).toMatchObject({ fanId: 'f-5', delta: -720, reason: 'reward_spent', ref: asked.request.id })
    const again = must(decideRequest(done.state, asked.request.id, { kind: 'approve' }, ORG, later(2)))
    expect(again.alreadyApproved).toBe(true)
    expect(again.state).toBe(done.state)
    expect(balanceOf(again.state.journal, 'f-5')).toBe(490)
    expect(codes(decideRequest(done.state, asked.request.id, { kind: 'refuse', reason: 'prea târziu' }, ORG, later(2)))).toEqual(['already_decided'])
  })

  it('returns the points on refusal, with a reason, and gives the unit back', () => {
    const asked = must(requestReward(seed(), 'w-3', fanActor('f-5'), NOW))
    expect(stockLeft(asked.state, 'w-3')).toBe(1)
    const refused = must(decideRequest(asked.state, asked.request.id, { kind: 'refuse', reason: 'Locurile s-au dat deja pe alt criteriu.' }, ORG, later(1)))
    expect(refused.request).toMatchObject({ status: 'refuzata', reason: 'Locurile s-au dat deja pe alt criteriu.' })
    expect(balanceOf(refused.state.journal, 'f-5')).toBe(1210)
    expect(heldOf(refused.state, 'f-5')).toBe(0)
    expect(availableOf(refused.state, 'f-5')).toBe(1210)
    expect(stockLeft(refused.state, 'w-3')).toBe(2)
    expect(refused.state.journal).toHaveLength(asked.state.journal.length) // refusing writes nothing
    expect(codes(decideRequest(refused.state, asked.request.id, { kind: 'approve' }, ORG, later(2)))).toEqual(['already_decided'])
    expect(requestsOf(refused.state, 'f-5')[0].request.status).toBe('refuzata')
  })

  it('needs a reason of 3 to 280 characters for a refusal', () => {
    const asked = must(requestReward(seed(), 'w-3', fanActor('f-5'), NOW))
    expect(codes(decideRequest(asked.state, asked.request.id, { kind: 'refuse', reason: ' no ' }, ORG, NOW))).toEqual(['reject_reason'])
    expect(codes(decideRequest(asked.state, asked.request.id, { kind: 'refuse', reason: 'x'.repeat(281) }, ORG, NOW))).toEqual(['reject_reason_long'])
  })

  it('does not oversell: the last unit goes to the first request and the second finds none', () => {
    let s = seed()
    s = give(s, 'f-2', 2000, 'a')
    s = give(s, 'f-3', 2000, 'b')
    s = give(s, 'f-4', 2000, 'c')
    expect(s.rewards.find((r) => r.id === 'w-3')?.stock).toBe(2)
    const one = must(requestReward(s, 'w-3', fanActor('f-2'), NOW)).state
    const two = must(requestReward(one, 'w-3', fanActor('f-3'), NOW)).state
    expect(stockLeft(two, 'w-3')).toBe(0)
    expect(codes(requestReward(two, 'w-3', fanActor('f-4'), NOW))).toEqual(['out_of_stock'])
    expect(two.requests.filter((r) => r.rewardId === 'w-3')).toHaveLength(2)
  })

  it('does not oversell merch either, and stock never reads below zero', () => {
    let s: FrontrowState = { ...seed(), rewards: seed().rewards.map((r) => (r.id === 'w-1' ? { ...r, stock: 1 } : r)) }
    s = give(s, 'f-2', 500, 'a')
    const first = must(requestReward(s, 'w-1', fanActor('f-1'), NOW)).state
    expect(codes(requestReward(first, 'w-1', fanActor('f-2'), NOW))).toEqual(['out_of_stock'])
    expect(stockLeft(first, 'w-1')).toBe(0)
    expect(stockLeft(first, 'w-404')).toBe(0)
  })

  it('asks for the level before the points', () => {
    // f-3: no points of its own + 800 = 800, enough for a ticket, but still a Fan (under 1000 lifetime)
    const s = give(seed(), 'f-3', 800, 'x')
    expect(balanceOf(s.journal, 'f-3')).toBe(800)
    expect(codes(requestReward(s, 'w-2', fanActor('f-3'), NOW))).toEqual(['level_too_low'])
    expect(codes(requestReward(s, 'w-3', fanActor('f-3'), NOW))).toEqual(['level_too_low'])
    expect(shopRows(s, 'f-3').find((r) => r.reward.id === 'w-2')?.blocker).toBe('level_too_low')
    // backstage has no minimum level
    expect(requestReward(s, 'w-4', fanActor('f-3'), NOW).ok).toBe(true)
    // a purchase does not lower the level: spending keeps the lifetime
    const rich = must(requestReward(give(seed(), 'f-5', 0 + 1, 'y'), 'w-1', fanActor('f-5'), NOW)).state
    expect(requestReward(rich, 'w-2', fanActor('f-5'), NOW).ok).toBe(true)
  })

  it('refuses a second waiting request for the same reward, and an unknown reward', () => {
    const asked = must(requestReward(seed(), 'w-3', fanActor('f-5'), NOW)).state
    expect(codes(requestReward(asked, 'w-3', fanActor('f-5'), NOW))).toEqual(['already_pending'])
    expect(codes(requestReward(seed(), 'w-9', fanActor('f-5'), NOW))).toEqual(['reward_missing'])
  })

  it('is for fans to request and organisers to decide', () => {
    const asked = must(requestReward(seed(), 'w-3', fanActor('f-5'), NOW))
    for (const actor of [null, ORG, artistActor('a-1')]) expect(codes(requestReward(seed(), 'w-3', actor, NOW))).toEqual(['not_allowed'])
    for (const actor of [null, fanActor('f-5'), artistActor('a-1')]) expect(codes(decideRequest(asked.state, asked.request.id, { kind: 'approve' }, actor, NOW))).toEqual(['not_allowed'])
    expect(codes(requestReward(seed(), 'w-3', fanActor('f-404'), NOW))).toEqual(['fan_missing'])
    expect(codes(decideRequest(asked.state, 'q-99', { kind: 'approve' }, ORG, NOW))).toEqual(['request_missing'])
  })

  it('shows an approved ticket, meet and greet or access as a demo accreditation, and merch as none', () => {
    const t = must(requestReward(seed(), 'w-2', fanActor('f-5'), NOW))
    expect(requestsOf(t.state, 'f-5')[0].demoAccreditation).toBe(false) // waiting
    const approved = must(decideRequest(t.state, t.request.id, { kind: 'approve' }, ORG, NOW)).state
    expect(requestsOf(approved, 'f-5')[0].demoAccreditation).toBe(true)
    const m = must(requestReward(give(approved, 'f-5', 500, 'more'), 'w-3', fanActor('f-5'), NOW))
    const meet = must(decideRequest(m.state, m.request.id, { kind: 'approve' }, ORG, NOW)).state
    expect(requestsOf(meet, 'f-5')[0].request.rewardId).toBe('w-3')
    expect(requestsOf(meet, 'f-5')[0].demoAccreditation).toBe(true)
    const merch = must(requestReward(give(meet, 'f-5', 500, 'more2'), 'w-1', fanActor('f-5'), NOW))
    expect(requestsOf(merch.state, 'f-5').find((r) => r.request.id === merch.request.id)?.demoAccreditation).toBe(false) // merch is given at once and opens nothing
  })

  it('queues waiting requests, oldest first', () => {
    const a = must(requestReward(seed(), 'w-3', fanActor('f-5'), NOW)).state
    const b = must(requestReward(a, 'w-4', fanActor('f-5'), later(1))).state
    expect(requestQueue(b).map((r) => r.request.rewardId)).toEqual(['w-3', 'w-4'])
  })

  it('works for a fan who entered through the app, from nothing', async () => {
    const e = must(await enterFan(seed(), 'Fan nou', countingBytes(9), NOW))
    expect(codes(requestReward(e.state, 'w-1', fanActor(e.fan.id), NOW))).toEqual(['not_enough_points'])
    expect(availableOf(e.state, e.fan.id)).toBe(0)
  })
})
