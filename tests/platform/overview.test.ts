import { beforeEach, describe, expect, it } from 'vitest'
import { ingestBatch } from '../../src/domain/ingest/ingest'
import { producerById } from '../../src/domain/ingest/producers'
import { MemorySink } from '../../src/domain/ingest/sink'
import { ticketing } from '../../src/domain/platform'
import { journalNewestFirst, lastMirrorEventAt, STAND_IN_SOURCE } from '../../src/domain/platform/mirror'
import { recordIntent } from '../../src/domain/platform/outbox'
import { integrationOverview, RECENT_LIMIT } from '../../src/domain/platform/overview'
import type { Store } from '../../src/domain/store'
import { HASH, iso } from '../ingest/helpers'
import { controlStore } from '../control/helpers'

const NOW = new Date('2026-11-26T12:00:00Z')
const ts = iso(NOW.getTime() - 60_000)
let n = 0
const uid = (): string => `ov-${(n++).toString(36).padStart(6, '0')}`
const placed = (ref: string, source: string, o: Record<string, unknown> = {}) => ({ id: uid(), source, kind: 'order_placed', ts, order_ref: ref, customer_ref: HASH, total: 10000, lines: [{ sku: 'bilet', qty: 1 }], ...o })
const issued = (ref: string, order: string, source: string) => ({ id: uid(), source, kind: 'ticket_issued', ts, ticket_ref: ref, order_ref: order, sku: 'bilet', customer_ref: HASH })
const checkedIn = (ref: string, source: string) => ({ id: uid(), source, kind: 'ticket_updated', ts, ticket_ref: ref, change: 'checked_in' })
const refunded = (order: string, source: string, amount = 4000) => ({ id: uid(), source, kind: 'order_refunded', ts, order_ref: order, amount })

let store: Store
let sink: MemorySink
beforeEach(() => {
  store = controlStore()
  sink = new MemorySink()
})
// the stand-in emitter is allowed to send every kind; `ticketing` only the four of the contract
const send = async (producer: string, events: unknown[], now = NOW) => {
  const out = await ingestBatch({ store, sink, producer: producerById(producer)!, body: { events }, now })
  if (!out.ok) throw new Error(out.message)
  return out.result
}

describe('Integrare: numerele paginii', () => {
  it('pe o magazie fără evenimente de bilete: oglinda e goală, nu există „ultim eveniment”, nimic nu a venit de la o platformă', () => {
    const o = integrationOverview(store)
    expect(o.mirror).toMatchObject({ orders: { total: 0, standIn: 0, platform: 0 }, tickets: { total: 0, standIn: 0, platform: 0 }, journal: 0, lastAt: null, lastPlatformAt: null, heardFromPlatform: false, refundedOrders: 0, checkedInTickets: 0, recent: [] })
    expect(o.mirror.byKind).toEqual({ order_placed: 0, ticket_issued: 0, ticket_updated: 0, order_refunded: 0 })
    expect(o.outbox).toEqual({ total: 0, byType: { grant_ticket: 0, issue_coupon: 0, open_refund_case: 0 }, recent: [] })
  })

  it('ce servește portul e ce are magazia stand-in, număr cu număr', () => {
    const port = ticketing(store)
    const o = integrationOverview(store)
    expect(o.port).toEqual({ products: port.productCount(), orders: port.orderCount(), tickets: port.ticketCount() })
    expect(o.port.products).toBeGreaterThan(0)
  })

  it('împarte oglinda după cine a trimis: stand-in (demo-emitter) față de o platformă', async () => {
    await send('demo-emitter', [placed('S-1', STAND_IN_SOURCE), issued('ST-1', 'S-1', STAND_IN_SOURCE), issued('ST-2', 'S-1', STAND_IN_SOURCE), checkedIn('ST-1', STAND_IN_SOURCE)])
    await send('ticketing', [placed('P-1', 'ticketing'), placed('P-2', 'ticketing'), issued('PT-1', 'P-1', 'ticketing'), checkedIn('PT-1', 'ticketing'), refunded('P-2', 'ticketing')])
    const o = integrationOverview(store)
    expect(o.mirror.orders).toEqual({ total: 3, standIn: 1, platform: 2 })
    expect(o.mirror.tickets).toEqual({ total: 3, standIn: 2, platform: 1 })
    expect(o.mirror.checkedInTickets).toBe(2)
    expect(o.mirror.refundedOrders).toBe(1)
    expect(o.mirror.journal).toBe(9)
    expect(o.mirror.byKind).toEqual({ order_placed: 3, ticket_issued: 3, ticket_updated: 2, order_refunded: 1 })
    expect(o.mirror.heardFromPlatform).toBe(true)
  })

  it('o repetare nu se numără de două ori', async () => {
    const e = placed('P-1', 'ticketing')
    await send('ticketing', [e])
    const again = await send('ticketing', [e])
    expect(again.duplicates).toBe(1)
    expect(integrationOverview(store).mirror.journal).toBe(1)
  })

  it('doar stand-in: „a auzit de la o platformă” rămâne fals, iar ultimul eveniment e al stand-in-ului', async () => {
    await send('demo-emitter', [placed('S-1', STAND_IN_SOURCE)])
    const o = integrationOverview(store)
    expect(o.mirror.heardFromPlatform).toBe(false)
    expect(o.mirror.lastPlatformAt).toBeNull()
    expect(o.mirror.lastAt).toBe(NOW.toISOString())
  })

  it('ultimul eveniment citește jurnalul oglinzii, pe producător, cu ceasul primitorului', async () => {
    expect(lastMirrorEventAt(store)).toBeNull()
    expect(lastMirrorEventAt(store, 'ticketing')).toBeNull()
    await send('ticketing', [placed('P-1', 'ticketing')], new Date(NOW.getTime() - 5000))
    await send('demo-emitter', [placed('S-1', STAND_IN_SOURCE)], NOW)
    expect(lastMirrorEventAt(store, 'ticketing')).toBe(NOW.getTime() - 5000)
    expect(lastMirrorEventAt(store, STAND_IN_SOURCE)).toBe(NOW.getTime())
    expect(lastMirrorEventAt(store)).toBe(NOW.getTime())
    expect(lastMirrorEventAt(store, 'porti')).toBeNull()
    const o = integrationOverview(store)
    expect(o.mirror.lastAt).toBe(NOW.toISOString())
    expect(o.mirror.lastPlatformAt).toBe(new Date(NOW.getTime() - 5000).toISOString())
  })

  it('lista recentă are cel mult opt rânduri, cele mai noi primele, și nu poartă persoane', async () => {
    const events = Array.from({ length: 12 }, (_, i) => placed(`P-${i}`, 'ticketing'))
    for (let i = 0; i < events.length; i++) await send('ticketing', [events[i]], new Date(NOW.getTime() + i * 1000))
    const o = integrationOverview(store)
    expect(RECENT_LIMIT).toBe(8)
    expect(o.mirror.recent).toHaveLength(8)
    expect(o.mirror.recent.map((r) => r.ref)).toEqual(['P-11', 'P-10', 'P-9', 'P-8', 'P-7', 'P-6', 'P-5', 'P-4'])
    expect(o.mirror.recent).toEqual(journalNewestFirst(store).slice(0, 8))
    expect(JSON.stringify(o.mirror.recent)).not.toContain(HASH)
    expect(o.mirror.journal).toBe(12)
  })

  it('outbox: numărătoarea pe tip și lista recentă vin din colecție', () => {
    recordIntent(store, { type: 'grant_ticket', ref: 'q-1', detail: 'w-2' }, NOW)
    recordIntent(store, { type: 'grant_ticket', ref: 'q-2', detail: 'w-2' }, new Date(NOW.getTime() + 1000))
    const o = integrationOverview(store)
    expect(o.outbox.total).toBe(2)
    expect(o.outbox.byType).toEqual({ grant_ticket: 2, issue_coupon: 0, open_refund_case: 0 })
    expect(o.outbox.recent.map((i) => i.ref)).toEqual(['q-2', 'q-1'])
  })

  it('ce adaugă Scena: numere ale înregistrărilor care există, nu inventate', () => {
    const o = integrationOverview(store)
    expect(o.scena.posts).toBe(store.posts.size)
    expect(o.scena.decisions).toBe(store.decisions.size)
    expect(o.scena.journalEvents).toBe(store.journal.all().length)
    expect(o.scena.trackedLinks).toBe(store.buclaLinks.size)
    for (const v of Object.values(o.scena)) expect(Number.isInteger(v) && v >= 0).toBe(true)
  })

  it('nu scrie nimic: o citire nu schimbă magazia', async () => {
    await send('ticketing', [placed('P-1', 'ticketing')])
    const before = JSON.stringify([...store.platform.entries(), ...store.platformJournal.entries(), ...store.outbox.entries()])
    integrationOverview(store)
    expect(JSON.stringify([...store.platform.entries(), ...store.platformJournal.entries(), ...store.outbox.entries()])).toBe(before)
  })
})
