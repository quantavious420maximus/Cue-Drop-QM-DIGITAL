import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { POST } from '../../src/app/api/ingest/events/route'
import { EVENT_SCHEMA_VERSION, TICKETING_KINDS } from '../../src/domain/ingest/events'
import { ingestBatch } from '../../src/domain/ingest/ingest'
import { referenceOf } from '../../src/domain/ingest/reference'
import { producerById } from '../../src/domain/ingest/producers'
import { MemorySink } from '../../src/domain/ingest/sink'
import { mirrorOrder, mirrorOrders, mirrorTicket, mirrorTickets } from '../../src/domain/platform/mirror'
import { changesOf, type Store } from '../../src/domain/store'
import { getTwinStore } from '../../src/twin/context'
import { setEventSink } from '../../src/twin/ingest-context'
import { HASH, KEYS, iso, setupIngestEnv } from './helpers'
import { controlStore } from '../control/helpers'

const NOW = new Date('2026-11-26T12:00:00Z')
const ts = iso(NOW.getTime() - 60_000)
const ticketingProducer = producerById('ticketing')!

let n = 0
const uid = (): string => `tk-${(n++).toString(36).padStart(6, '0')}`
const placed = (o: Record<string, unknown> = {}) => ({ id: uid(), source: 'ticketing', kind: 'order_placed', ts, order_ref: 'ORD-1001', customer_ref: HASH, total: 64900, coupon: 'EARLY10', lines: [{ sku: 'bilet-3-zile', qty: 2 }], ...o })
const issued = (o: Record<string, unknown> = {}) => ({ id: uid(), source: 'ticketing', kind: 'ticket_issued', ts, ticket_ref: 'TKT-1', order_ref: 'ORD-1001', sku: 'bilet-3-zile', customer_ref: HASH, ...o })
const updated = (o: Record<string, unknown> = {}) => ({ id: uid(), source: 'ticketing', kind: 'ticket_updated', ts, ticket_ref: 'TKT-1', change: 'checked_in', ...o })
const refunded = (o: Record<string, unknown> = {}) => ({ id: uid(), source: 'ticketing', kind: 'order_refunded', ts, order_ref: 'ORD-1001', amount: 64900, ...o })

let store: Store
let sink: MemorySink
beforeEach(() => {
  store = controlStore()
  sink = new MemorySink()
})
const send = (events: unknown[], producer = ticketingProducer) => ingestBatch({ store, sink, producer, body: { events }, now: NOW })
async function result(events: unknown[]) {
  const out = await send(events)
  if (!out.ok) throw new Error(out.message)
  return out.result
}

describe('evenimentele de bilete: validare', () => {
  it('fiecare tip bun intră și schimbă oglinda, nu magazia de evenimente', async () => {
    const r = await result([placed(), issued(), updated(), refunded({ amount: 1000 })])
    expect(r).toEqual({ accepted: 4, duplicates: 0, rejected: 0, errors: [] })
    expect(sink.size).toBe(0)
    expect(mirrorOrder(store, 'ORD-1001')).toMatchObject({ total: 64900, coupon: 'EARLY10', refunded: 1000, status: 'placed', source: 'ticketing', lines: [{ sku: 'bilet-3-zile', qty: 2 }] })
    expect(mirrorTicket(store, 'TKT-1')).toMatchObject({ checked_in: true, status: 'valid', order_ref: 'ORD-1001' })
    expect(store.platformJournal.size).toBe(4)
  })

  it('transferul cere customer_ref și îl schimbă; celelalte schimbări nu îl primesc', async () => {
    const other = 'b'.repeat(40)
    expect((await result([placed(), issued()])).accepted).toBe(2)
    expect((await result([updated({ change: 'transferred', customer_ref: other })])).accepted).toBe(1)
    expect(mirrorTicket(store, 'TKT-1')).toMatchObject({ customer_ref: other, transferred: true })
    const r = await result([updated({ change: 'transferred' }), updated({ change: 'personalized', customer_ref: other })])
    expect(r.errors).toEqual([{ index: 0, reason: 'schema', field: 'customer_ref' }, { index: 1, reason: 'schema', field: 'customer_ref' }])
  })

  const cases: [string, () => Record<string, unknown>, string][] = [
    ['order_placed fără customer_ref', () => { const e: Record<string, unknown> = placed(); delete e.customer_ref; return e }, 'customer_ref'],
    ['order_placed cu total text', () => placed({ total: '64900' }), 'total'],
    ['order_placed cu total negativ', () => placed({ total: -1 }), 'total'],
    ['order_placed fără linii', () => placed({ lines: [] }), 'lines'],
    ['order_placed cu cantitate zero', () => placed({ lines: [{ sku: 'x', qty: 0 }] }), 'lines.0.qty'],
    ['order_placed cu e-mail în loc de hash', () => placed({ customer_ref: 'ana@example.com' }), 'customer_ref'],
    ['ticket_issued fără ticket_ref', () => { const e: Record<string, unknown> = issued(); delete e.ticket_ref; return e }, 'ticket_ref'],
    ['ticket_issued cu sku număr', () => issued({ sku: 7 }), 'sku'],
    ['ticket_updated cu schimbare necunoscută', () => updated({ change: 'cancelled' }), 'change'],
    ['ticket_updated fără change', () => { const e: Record<string, unknown> = updated(); delete e.change; return e }, 'change'],
    ['order_refunded fără amount', () => { const e: Record<string, unknown> = refunded(); delete e.amount; return e }, 'amount'],
    ['order_refunded cu amount zecimal', () => refunded({ amount: 10.5 }), 'amount'],
    ['order_refunded cu amount zero', () => refunded({ amount: 0 }), 'amount'],
  ]
  it.each(cases)('%s este respins cu schema', async (_name, make, field) => {
    const r = await result([make()])
    expect(r.accepted).toBe(0)
    expect(r.errors).toEqual([{ index: 0, reason: 'schema', field }])
    expect(store.platform.size).toBe(0)
  })

  it.each([...TICKETING_KINDS])('%s: un câmp care nu e în contract (e-mail, nume, telefon, n, epoch) este refuzat, nu ignorat', async (kind) => {
    const base = { order_placed: placed, ticket_issued: issued, ticket_updated: updated, order_refunded: refunded }[kind]
    for (const extra of [{ email: 'ana@example.com' }, { name: 'Ana Pop' }, { phone: '0700000000' }, { n: 2 }, { epoch: 3 }]) {
      const r = await result([base(extra)])
      expect(r.errors[0]?.reason).toBe('schema')
    }
    expect(store.platform.size).toBe(0)
  })

  it('versiune necunoscută: motiv propriu, pe fiecare tip; v 1 și lipsa lui trec', async () => {
    for (const make of [placed, issued, updated, refunded]) {
      for (const v of [2, 0, '1', null]) {
        const r = await result([make({ v })])
        expect(r.errors).toEqual([{ index: 0, reason: 'unsupported_version', field: 'v' }])
      }
    }
    expect(EVENT_SCHEMA_VERSION).toBe(1)
    expect((await result([placed({ v: 1 })])).accepted).toBe(1)
    expect((await result([issued()])).accepted).toBe(1)
  })

  it('versiune necunoscută și la evenimentele de teren (nu mai e „schema”)', async () => {
    const r = await ingestBatch({ store, sink, producer: producerById('porti')!, body: { events: [{ id: 'porti-000001', source: 'porti', kind: 'gate_scan', v: 2, ts, gate: 'poarta-1', dir: 'in', lane: 1, wristband: HASH }] }, now: NOW })
    expect(r.ok && r.result.errors[0]).toMatchObject({ reason: 'unsupported_version' })
  })

  it('cine are voie: doar producătorul ticketing (și emițătorul demo) trimit bilete; ticketing nu trimite telemetrie', async () => {
    const asPorti = await ingestBatch({ store, sink, producer: producerById('porti')!, body: { events: [placed({ source: 'porti' })] }, now: NOW })
    expect(asPorti.ok && asPorti.result.errors[0].reason).toBe('kind_not_allowed')
    const gate = { id: 'tk-gate-001', source: 'ticketing', kind: 'gate_scan', ts, gate: 'poarta-1', dir: 'in', lane: 1, wristband: HASH }
    expect((await result([gate])).errors[0].reason).toBe('kind_not_allowed')
    expect((await result([placed({ source: 'porti' })])).errors[0].reason).toBe('source_mismatch')
    expect(producerById('demo-emitter')!.kinds).toEqual(expect.arrayContaining([...TICKETING_KINDS]))
    expect(store.platform.size).toBe(0)
  })

  it('ora: peste 24 de ore în urmă sau peste 10 minute în viitor este refuzată ca la restul', async () => {
    const r = await result([placed({ ts: iso(NOW.getTime() - 25 * 3_600_000) }), placed({ id: uid(), order_ref: 'ORD-2', ts: iso(NOW.getTime() + 11 * 60_000) })])
    expect(r.errors.map((e) => e.reason)).toEqual(['ts_past', 'ts_future'])
  })
})

describe('evenimentele de bilete: ce poate prelua oglinda', () => {
  it('ticket_updated pe un bilet necunoscut și order_refunded pe o comandă necunoscută sunt refuzate fără urmă, și pot fi retrimise', async () => {
    const u = updated()
    const f = refunded()
    expect((await result([u, f])).errors).toEqual([{ index: 0, reason: 'unknown_ticket' }, { index: 1, reason: 'unknown_order' }])
    expect(store.platformJournal.size).toBe(0)
    await result([placed(), issued()])
    expect(await result([u, f])).toMatchObject({ accepted: 2, duplicates: 0, rejected: 0 })
  })

  it('ordinea nu e garantată între bilet și comandă: un bilet poate sosi înaintea comenzii lui', async () => {
    expect((await result([issued(), placed()])).accepted).toBe(2)
    expect(mirrorTickets(store)).toHaveLength(1)
    expect(mirrorOrders(store)).toHaveLength(1)
  })

  it('rambursarea totală anulează biletele comenzii; una parțială nu; peste total este refuzată', async () => {
    await result([placed(), issued(), issued({ ticket_ref: 'TKT-2' })])
    await result([refunded({ amount: 10000 })])
    expect(mirrorOrder(store, 'ORD-1001')).toMatchObject({ status: 'placed', refunded: 10000 })
    expect(mirrorTickets(store).every((t) => t.status === 'valid')).toBe(true)
    expect((await result([refunded({ amount: 54901 })])).errors[0].reason).toBe('refund_exceeds_total')
    await result([refunded({ amount: 54900 })])
    expect(mirrorOrder(store, 'ORD-1001')).toMatchObject({ status: 'refunded', refunded: 64900 })
    expect(mirrorTickets(store).every((t) => t.status === 'cancelled')).toBe(true)
    // a ticket that arrives after the refund of its order is born cancelled
    await result([issued({ ticket_ref: 'TKT-3' })])
    expect(mirrorTicket(store, 'TKT-3')?.status).toBe('cancelled')
  })

  it('același ref cu alt id de eveniment este refuzat, nu suprascrie', async () => {
    await result([placed(), issued()])
    const r = await result([placed({ total: 1 }), issued({ sku: 'altul' })])
    expect(r.errors.map((e) => e.reason)).toEqual(['ref_exists', 'ref_exists'])
    expect(mirrorOrder(store, 'ORD-1001')?.total).toBe(64900)
    expect(mirrorTicket(store, 'TKT-1')?.sku).toBe('bilet-3-zile')
  })

  it('idurile sunt ale platformei: un sku necunoscut al Scenei nu este refuzat', async () => {
    expect((await result([placed({ lines: [{ sku: 'nu-exista-la-noi', qty: 1 }] })])).accepted).toBe(1)
  })
})

describe('evenimentele de bilete: idempotență', () => {
  it('același eveniment trimis a doua oară (alt lot) schimbă starea o singură dată', async () => {
    const events = [placed(), issued(), updated(), refunded({ amount: 5000 })]
    expect((await result(events)).accepted).toBe(4)
    const before = JSON.stringify([[...store.platform.entries()], [...store.platformJournal.entries()]])
    const changes = changesOf(store)
    const again = await result(events)
    expect(again).toEqual({ accepted: 0, duplicates: 4, rejected: 0, errors: [] })
    expect(changesOf(store)).toBe(changes)
    expect(JSON.stringify([[...store.platform.entries()], [...store.platformJournal.entries()]])).toBe(before)
    expect(mirrorOrder(store, 'ORD-1001')?.refunded).toBe(5000)
  })

  it('același id de două ori în același lot: al doilea este respins, o singură aplicare', async () => {
    const e = refunded({ amount: 100 })
    await result([placed()])
    const r = await result([e, e])
    expect(r).toMatchObject({ accepted: 1, rejected: 1, errors: [{ index: 1, reason: 'duplicate_in_batch' }] })
    expect(mirrorOrder(store, 'ORD-1001')?.refunded).toBe(100)
  })

  it('reluarea unui lot mixt (telemetrie și bilete) nu mută nimic a doua oară', async () => {
    const gate = { id: 'porti-mix-0001', source: 'demo-emitter', kind: 'gate_scan', ts, gate: referenceOf(store).gates[0], dir: 'in', lane: 1, wristband: HASH }
    const demo = producerById('demo-emitter')!
    const batch = [gate, placed({ source: 'demo-emitter' })]
    const first = await ingestBatch({ store, sink, producer: demo, body: { events: batch }, now: NOW })
    const second = await ingestBatch({ store, sink, producer: demo, body: { events: batch }, now: NOW })
    expect(first.ok && first.result).toMatchObject({ accepted: 2, duplicates: 0 })
    expect(second.ok && second.result).toMatchObject({ accepted: 0, duplicates: 2 })
    expect(sink.size).toBe(1)
    expect(mirrorOrders(store)).toHaveLength(1)
  })
})

describe('evenimentele de bilete: prin rută', () => {
  let routeSink: MemorySink
  beforeEach(() => {
    routeSink = setupIngestEnv()
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    setEventSink(null)
  })
  const call = (events: unknown[], producer = 'ticketing') =>
    POST(new Request('https://scena.test/api/ingest/events', { method: 'POST', headers: { 'content-type': 'application/json', 'x-scena-producer': producer, authorization: `Bearer ${KEYS[producer as keyof typeof KEYS]}` }, body: JSON.stringify({ events }) }))

  it('scrie în oglinda magaziei serverului, spune versiunea în antet și nu atinge magazia de evenimente', async () => {
    const live = getTwinStore()
    const e = placed({ ts: new Date().toISOString(), order_ref: 'ORD-ROUTE-1' })
    const res = await call([e])
    expect(res.status).toBe(200)
    expect(res.headers.get('x-scena-schema')).toBe('1')
    expect(await res.json()).toEqual({ accepted: 1, duplicates: 0, rejected: 0, errors: [] })
    expect(mirrorOrder(live, 'ORD-ROUTE-1')).toMatchObject({ source: 'ticketing' })
    expect(routeSink.size).toBe(0)
    const again = await (await call([e])).json()
    expect(again).toMatchObject({ accepted: 0, duplicates: 1 })
    expect(mirrorOrders(live).filter((o) => o.order_ref === 'ORD-ROUTE-1')).toHaveLength(1)
  })

  it('un lot de scanări la poartă nu cere magazia pentru scriere', async () => {
    const live = getTwinStore()
    const changes = changesOf(live)
    const gate = { id: 'porti-route-001', source: 'porti', kind: 'gate_scan', ts: new Date().toISOString(), gate: 'poarta-1', dir: 'in', lane: 1, wristband: HASH }
    const res = await call([gate], 'porti')
    expect(res.status).toBe(200)
    expect(changesOf(live)).toBe(changes)
  })

  it('o cheie a altui producător nu poate trimite bilete', async () => {
    const res = await POST(new Request('https://scena.test/api/ingest/events', { method: 'POST', headers: { 'content-type': 'application/json', 'x-scena-producer': 'ticketing', authorization: `Bearer ${KEYS.porti}` }, body: JSON.stringify({ events: [placed()] }) }))
    expect(res.status).toBe(401)
  })
})
