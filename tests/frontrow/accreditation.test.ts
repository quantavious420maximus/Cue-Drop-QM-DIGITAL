import { describe, expect, it } from 'vitest'
import { accreditationsOf, accreditationState } from '../../src/domain/acreditari/lookup'
import { accreditationRows, FRONTROW_POST } from '../../src/domain/acreditari/view'
import { ACCREDITATION_HOURS } from '../../src/domain/acreditari/types'
import { acreditariCsv } from '../../src/domain/acreditari/export'
import { accreditationOfRequest, accreditationsOfFan, decideRequestInStore, frontrowAccreditationCount, issueForRequest, revokeFrontrowAccreditation } from '../../src/domain/frontrow/accreditation'
import { appendPoints } from '../../src/domain/frontrow/journal'
import { requestReward } from '../../src/domain/frontrow/rewards'
import { mutateState, readState } from '../../src/domain/frontrow/store'
import { list } from '../../src/domain/journal'
import { oameniState } from '../../src/domain/oameni/state'
import { applyScan, validateAtGate } from '../../src/domain/porti/validare'
import { eventFor, scanAtGate } from '../../src/domain/porti/scan'
import { staffStrip } from '../../src/domain/porti/staff'
import { MemorySink } from '../../src/domain/ingest/sink'
import { freshStore, previewReset, resetDemo } from '../../src/domain/reset'
import type { Store } from '../../src/domain/store'
import { stateOf } from '../../src/domain/reset'
import { gateOf, HOUR, NOW as STAFF_NOW, staffed, world } from '../acreditari/helpers'
import { fanActor, must, ORG } from './helpers'

const T = new Date('2026-12-01T10:00:00.000Z')
const at = (h: number) => new Date(T.getTime() + h * HOUR)

/** A seeded store (Frontrow included) in which fan f-5 (1201 points, level superfan) has asked for a reward. */
async function asked(rewardId: string, w = world()) {
  const store = w.store
  // f-5 has 1201 points: enough for one big reward; the test adds more so one fan can take several
  await mutateState(store, (s) => ({ ok: true as const, value: { state: { ...s, journal: must(appendPoints(s.journal, { fanId: 'f-5', delta: 3000, reason: 'adjustment', ref: `top-${rewardId}-${s.journal.length}` }, T)).journal } } }))
  const made = await mutateState(store, (s) => requestReward(s, rewardId, fanActor('f-5'), T))
  return { w, store, requestId: must(made).request.id }
}
const approve = (store: Store, requestId: string, now = T) => decideRequestInStore(store, requestId, { kind: 'approve' }, ORG, now)
const gate = (store: Store, code: string, zone: string, now = T, dir: 'in' | 'out' = 'in') => validateAtGate(store, { code, gate: gateOf({ store } as never), zone, dir }, now)
const badges = (store: Store) => accreditationsOf(oameniState(store))

describe('an approved reward becomes a demo accreditation in Scena', () => {
  it('ticket: the festival only, for three days; the badge is a fan badge made for that fan and request', async () => {
    const { store, requestId } = await asked('w-2')
    must(await approve(store, requestId))
    const a = accreditationOfRequest(store, requestId)!
    expect(a).toMatchObject({ type: 'fan', zones: ['perimetru'], frontrow: { fan_id: 'f-5', request_id: requestId, reward: 'bilet' } })
    expect(a.code).toMatch(/^ACR-[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/)
    expect(Date.parse(a.valid_until) - Date.parse(a.valid_from)).toBe(ACCREDITATION_HOURS * HOUR)
    expect(a.frontrow?.fan_name).toBe(readState(store).fans.find((f) => f.id === 'f-5')!.name)
  })

  it('backstage: the festival and the VIP west zone (the artist zone), for three days', async () => {
    const { store, requestId } = await asked('w-4')
    must(await approve(store, requestId))
    const a = accreditationOfRequest(store, requestId)!
    expect(a).toMatchObject({ type: 'fan', zones: ['perimetru', 'vip-vest'], frontrow: { reward: 'backstage' } })
    expect(Date.parse(a.valid_until) - Date.parse(a.valid_from)).toBe(ACCREDITATION_HOURS * HOUR)
  })

  it('meet and greet: the same two zones, but a window of six hours', async () => {
    const { store, requestId } = await asked('w-3')
    must(await approve(store, requestId))
    const a = accreditationOfRequest(store, requestId)!
    expect(a).toMatchObject({ zones: ['perimetru', 'vip-vest'], frontrow: { reward: 'meet' } })
    expect(Date.parse(a.valid_until) - Date.parse(a.valid_from)).toBe(6 * HOUR)
    expect(accreditationState(a, at(5))).toBe('activa')
    expect(accreditationState(a, at(7))).toBe('expirata')
  })

  it('merch makes nothing, a waiting request makes nothing, a refusal makes nothing', async () => {
    const merch = await asked('w-1')
    expect(badges(merch.store)).toHaveLength(0)
    const waiting = await asked('w-4')
    expect(badges(waiting.store)).toHaveLength(0)
    const refused = await decideRequestInStore(waiting.store, waiting.requestId, { kind: 'refuse', reason: 'Nu acum' }, ORG, T)
    expect(refused.ok).toBe(true)
    expect(badges(waiting.store)).toHaveLength(0)
    // and issuing for a request that is not approved, or merch, directly: nothing
    const s = readState(waiting.store)
    const req = s.requests.find((r) => r.id === waiting.requestId)!
    expect(issueForRequest(waiting.store, req, s.rewards.find((w) => w.id === 'w-4'), s.fans[0], T)).toBeNull()
    expect(badges(waiting.store)).toHaveLength(0)
  })

  it('a request made by someone else than the fan named makes nothing', async () => {
    const { store, requestId } = await asked('w-4')
    must(await approve(store, requestId))
    const s = readState(store)
    const req = s.requests.find((r) => r.id === requestId)!
    expect(issueForRequest(store, { ...req, id: 'q-x' }, s.rewards.find((w) => w.id === 'w-4'), s.fans.find((f) => f.id === 'f-1'), T)).toBeNull()
  })
})

describe('idempotent', () => {
  it('approving twice, or again after a retry, never makes a second badge, and writes nothing more', async () => {
    const { store, requestId } = await asked('w-4')
    must(await approve(store, requestId))
    const first = oameniState(store)
    const journalSize = list(store).length
    const again = must(await approve(store, requestId, at(1)))
    expect(again.alreadyApproved).toBe(true)
    expect(badges(store)).toHaveLength(1)
    expect(oameniState(store)).toBe(first)
    expect(list(store)).toHaveLength(journalSize)
  })

  it('a retry heals a badge that was never made, and a stopped badge is not made again', async () => {
    const { store, requestId } = await asked('w-4')
    must(await approve(store, requestId))
    const a = accreditationOfRequest(store, requestId)!
    // the badge goes missing (a failed write after the request was saved): the second approval makes it
    store.oameni.set('state', { ...oameniState(store), accreditations: [] })
    must(await approve(store, requestId, at(1)))
    expect(badges(store)).toHaveLength(1)
    const healed = badges(store)[0]
    expect(healed.id).not.toBe(a.id)
    // stopped: asking again does not bring it back
    expect(revokeFrontrowAccreditation(store, healed.id, 'organizator', at(2))).toBe(true)
    must(await approve(store, requestId, at(3)))
    expect(badges(store)).toHaveLength(1)
    expect(badges(store)[0].revoked_at).not.toBeNull()
  })

  it('two requests make two badges, one each', async () => {
    const one = await asked('w-4')
    must(await approve(one.store, one.requestId))
    const two = await mutateState(one.store, (s) => requestReward(s, 'w-2', fanActor('f-5'), T))
    must(await approve(one.store, must(two).request.id))
    expect(badges(one.store).map((b) => b.frontrow?.reward).sort()).toEqual(['backstage', 'bilet'])
    expect(accreditationsOfFan(one.store, 'f-5').size).toBe(2)
    expect(accreditationsOfFan(one.store, 'f-1').size).toBe(0)
  })
})

describe('the gate reads it like any other code', () => {
  it('backstage: accepted in the festival and in VIP west, refused (not allowed) in a sector; inside once, out, in again', async () => {
    const { store, requestId } = await asked('w-4')
    must(await approve(store, requestId))
    const code = accreditationOfRequest(store, requestId)!.code
    const sector = [...store.workPoints.values()].find((p) => p.kind === 'sector')!.id
    expect(gate(store, code, 'perimetru')).toMatchObject({ ok: true, kind: 'staff', type: 'fan' })
    expect(gate(store, code, 'vip-vest')).toMatchObject({ ok: true, type: 'fan' })
    expect(gate(store, code, sector)).toMatchObject({ ok: false, reason: 'ZONE_NOT_ALLOWED' })
    applyScan(store, gate(store, code, 'perimetru') as never, T)
    expect(gate(store, code, 'perimetru', T)).toMatchObject({ ok: false, reason: 'ALREADY_INSIDE' })
    expect(gate(store, code.toLowerCase(), 'perimetru', T, 'out')).toMatchObject({ ok: true })
  })

  it('ticket: accepted in the festival, refused in VIP west', async () => {
    const { store, requestId } = await asked('w-2')
    must(await approve(store, requestId))
    const code = accreditationOfRequest(store, requestId)!.code
    expect(gate(store, code, 'perimetru')).toMatchObject({ ok: true })
    expect(gate(store, code, 'vip-vest')).toMatchObject({ ok: false, reason: 'ZONE_NOT_ALLOWED' })
  })

  it('meet and greet: accepted inside its window, refused as run out after it', async () => {
    const { store, requestId } = await asked('w-3')
    must(await approve(store, requestId))
    const code = accreditationOfRequest(store, requestId)!.code
    expect(gate(store, code, 'vip-vest', at(2))).toMatchObject({ ok: true })
    expect(gate(store, code, 'vip-vest', at(7))).toMatchObject({ ok: false, reason: 'EXPIRED' })
  })

  it('stopped in the console: the gate refuses it and the state says so; stopping twice changes nothing', async () => {
    const { store, requestId } = await asked('w-4')
    must(await approve(store, requestId))
    const a = accreditationOfRequest(store, requestId)!
    expect(revokeFrontrowAccreditation(store, a.id, 'organizator', at(1))).toBe(true)
    expect(gate(store, a.code, 'perimetru', at(1))).toMatchObject({ ok: false, kind: 'staff', reason: 'REVOKED', accreditation_id: a.id })
    expect(accreditationState(accreditationOfRequest(store, requestId)!, at(1))).toBe('retrasa')
    const stopped = oameniState(store)
    expect(revokeFrontrowAccreditation(store, a.id, 'organizator', at(2))).toBe(true)
    expect(oameniState(store)).toBe(stopped)
    const revoked = list(store).filter((e) => e.type === 'acreditari.revoked')
    expect(revoked).toHaveLength(1)
    expect(revoked[0].data).toMatchObject({ accreditation_id: a.id, reason: 'frontrow', by: 'organizator' })
  })

  it('only a Frontrow badge can be stopped this way, and an unknown id says no', async () => {
    const w = world()
    const staff = staffed(w).accreditation
    expect(revokeFrontrowAccreditation(w.store, staff.id, 'organizator', T)).toBe(false)
    expect(revokeFrontrowAccreditation(w.store, 'acr-9999', 'organizator', T)).toBe(false)
    expect(oameniState(w.store).accreditations!.find((a) => a.id === staff.id)!.revoked_at).toBeNull()
  })

  it('a staff badge still follows its person: the Frontrow exception does not widen it', () => {
    const w = world()
    const { accreditation: a } = staffed(w)
    expect(validateAtGate(w.store, { code: a.code, gate: gateOf(w), zone: 'perimetru', dir: 'in' }, STAFF_NOW)).toMatchObject({ ok: true, type: 'staff' })
    expect(validateAtGate(w.store, { code: a.code, gate: gateOf(w), zone: 'vip-vest', dir: 'in' }, STAFF_NOW)).toMatchObject({ ok: false, reason: 'ZONE_NOT_ALLOWED' })
  })

  it('a good scan sends no event to ingestion: no staff figure moves', async () => {
    const { store, requestId } = await asked('w-4')
    must(await approve(store, requestId))
    const code = accreditationOfRequest(store, requestId)!.code
    const sink = new MemorySink()
    const out = await scanAtGate(store, sink, { code, gate: gateOf({ store } as never), zone: 'perimetru', dir: 'in' }, T)
    expect(out).toMatchObject({ verdict: { ok: true, type: 'fan' }, ingested: null })
    expect(eventFor(out.verdict, T)).toBeNull()
    const strip = await staffStrip(store, sink, T)
    expect(strip).toMatchObject({ entered: 0, left: 0, active: 0 })
  })
})

describe('listed as Frontrow and demo, for the organiser only', () => {
  it('names the fan, says Frontrow, and is left out of a department head\'s list', async () => {
    const w = world()
    const { requestId } = await asked('w-4', w)
    must(await approve(w.store, requestId))
    const all = accreditationRows(w.store, w.all, T)
    expect(all).toHaveLength(1)
    expect(all[0]).toMatchObject({ person: readState(w.store).fans.find((f) => f.id === 'f-5')!.name, type: 'fan', post: FRONTROW_POST, frontrow: { request_id: requestId }, state: 'activa' })
    expect(accreditationRows(w.store, w.mine, T)).toHaveLength(0)
    const csv = acreditariCsv(w.store, w.all, T).body
    expect(csv).toContain('fan Frontrow (demo)')
    expect(csv).not.toContain(accreditationOfRequest(w.store, requestId)!.code)
  })
})

describe('not an order, not revenue, not a ticket, not an anti-fraud figure', () => {
  it('approving changes no record outside the Frontrow rows, the people record, the id counter and the outbox (the one intention to ask the platform for a ticket)', async () => {
    const { store, requestId } = await asked('w-2')
    const before = stateOf(store).collections
    must(await approve(store, requestId))
    const after = stateOf(store).collections
    const changed = Object.keys(after).filter((k) => JSON.stringify(after[k]) !== JSON.stringify(before[k]))
    expect(changed.sort()).toEqual(['counters', 'frontrow', 'oameni', 'outbox'])
    for (const k of ['orders', 'carts', 'tickets', 'fans', 'attempts', 'riskConfig', 'riskRules', 'coupons', 'installmentPlans', 'invoices', 'budgets']) expect(after[k]).toEqual(before[k])
  })

  it('a code of a ticket is still read as a ticket: the Frontrow badge shares no code with it', async () => {
    const { store, requestId } = await asked('w-2')
    must(await approve(store, requestId))
    const code = accreditationOfRequest(store, requestId)!.code
    expect(store.tickets.has(code) || store.tickets.has(code.toUpperCase())).toBe(false)
  })

  it('the staff count of Event Control and the list figures leave it out', async () => {
    const w = world()
    staffed(w)
    const { requestId } = await asked('w-4', w)
    const sink = new MemorySink()
    const before = await staffStrip(w.store, sink, STAFF_NOW)
    must(await approve(w.store, requestId, STAFF_NOW))
    expect(await staffStrip(w.store, sink, STAFF_NOW)).toEqual(before)
    expect(before?.active).toBe(1)
  })
})

describe('the reset', () => {
  it('lists the Frontrow badges and erases them with the Frontrow data', async () => {
    const { store, requestId } = await asked('w-4')
    must(await approve(store, requestId))
    const two = await mutateState(store, (s) => requestReward(s, 'w-2', fanActor('f-5'), T))
    must(await approve(store, must(two).request.id))
    expect(frontrowAccreditationCount(store)).toBe(2)
    const preview = previewReset(store, T)
    expect(preview.frontrowAccreditations).toBe(2)
    expect(preview.rows.find((r) => r.group === 'frontrow')!.erased).toBeGreaterThan(0)
    expect(preview.rows.find((r) => r.group === 'people')!.erased).toBeGreaterThan(0)
    const out = resetDemo(store, 'organizator', preview.digest, T)
    expect(out.ok).toBe(true)
    expect(frontrowAccreditationCount(store)).toBe(0)
    expect(badges(store)).toHaveLength(0)
    expect(gate(store, accreditationOfRequest(store, requestId)?.code ?? 'ACR-0000-0000-0000', 'perimetru')).toMatchObject({ ok: false, reason: 'UNKNOWN_CODE' })
    expect(readState(store).requests.filter((r) => r.fanId === 'f-5')).toHaveLength(0)
  })

  it('a fresh store lists none, and the digest of the list moves when a badge is made', async () => {
    const { store, requestId } = await asked('w-4')
    expect(previewReset(freshStore(T), T).frontrowAccreditations).toBe(0)
    const d1 = previewReset(store, T).digest
    must(await approve(store, requestId))
    expect(previewReset(store, T).digest).not.toBe(d1)
  })
})

