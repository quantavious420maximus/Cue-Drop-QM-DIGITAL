import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { addProducts, createCart, setGuestEmail } from '../../src/domain/cart'
import { controlState, writeControl } from '../../src/domain/control/state'
import { festivalMinute } from '../../src/domain/control/programme'
import { anyEventSchema, TICKETING_KINDS } from '../../src/domain/ingest/events'
import { placeOrder } from '../../src/domain/orders'
import { resetDemoData } from '../../src/domain/reset'
import { mirrorOrder, mirrorOrders, mirrorTicket, mirrorTickets, STAND_IN_SOURCE } from '../../src/domain/platform/mirror'
import { standInCustomerRef, standInTicketingEvents, standInTicketRef, STAND_IN_CAP } from '../../src/domain/platform/stand-in-events'
import { ticketing } from '../../src/domain/platform'
import type { Store } from '../../src/domain/store'
import { getTwinStore } from '../../src/twin/context'
import { handleEmitter } from '../../src/twin/emitter-http'
import { handleIngest } from '../../src/twin/ingest-http'
import { setEventSink } from '../../src/twin/ingest-context'
import { KEYS, setupIngestEnv } from '../ingest/helpers'

const NOW = new Date()
// the server's store is one per process: every test starts from the starting data
beforeEach(() => resetDemoData(getTwinStore(), NOW))

function buy(store: Store, email: string, qty = 2, at: Date = NOW) {
  const cart = createCart(store, at)
  addProducts(store, cart.id, [{ sku: 'BEACHPLEASE_2027_GA', quantity: qty }], at)
  setGuestEmail(store, cart.id, email, at)
  const r = placeOrder(store, cart.id, at)
  if (!r.ok) throw new Error('order failed')
  return r.value.order
}

describe('magazinul stand-in anunță comenzile lui prin contract', () => {
  it('face comandă, bilete și (după citirea la poartă) bifa de intrare, toate valide pe schema contractului', () => {
    const store = getTwinStore()
    const seeded = ticketing(store).orderCount()
    const order = buy(store, 'cumparator@example.test')
    const events = standInTicketingEvents(store, NOW)
    expect(events.map((e) => e.kind)).toEqual(['order_placed', 'ticket_issued', 'ticket_issued'])
    for (const e of events) expect(anyEventSchema.safeParse(e).success).toBe(true)
    expect(events.every((e) => e.source === STAND_IN_SOURCE && (TICKETING_KINDS as readonly string[]).includes(e.kind))).toBe(true)
    // the history seeded months ago is never announced
    expect(events.filter((e) => e.kind === 'order_placed')).toHaveLength(1)
    expect(ticketing(store).orderCount()).toBe(seeded + 1)
    const placed = events[0]
    expect(placed).toMatchObject({ order_ref: order.order_number, total: order.totals.grand_total, customer_ref: standInCustomerRef('cumparator@example.test'), lines: [{ sku: 'BEACHPLEASE_2027_GA', qty: 2 }] })
    // no address and no barcode leave the shop
    const text = JSON.stringify(events)
    expect(text).not.toContain('cumparator')
    for (const t of ticketing(store).tickets()) expect(text).not.toContain(t.barcode)
    expect(events[1]).toMatchObject({ ticket_ref: standInTicketRef(ticketing(store).ticketsOfOrder(order.order_number)[0]) })
  })

  it('un bilet intrat la poartă este anunțat după ce a fost anunțat ca emis, o singură dată', async () => {
    const store = getTwinStore()
    const order = buy(store, 'poarta@example.test', 1)
    const t = ticketing(store).ticketsOfOrder(order.order_number)[0]
    store.tickets.set(t.barcode, { ...t, inside_since: NOW.toISOString(), last_gate: 'poarta-1' })
    const events = standInTicketingEvents(store, NOW)
    expect(events.map((e) => e.kind)).toEqual(['order_placed', 'ticket_issued', 'ticket_updated'])
    expect(events[2]).toMatchObject({ change: 'checked_in', ticket_ref: standInTicketRef(t) })
  })

  it('trimiși prin endpoint, ajung în oglindă cu source demo-emitter; a doua oară nu mai e nimic de trimis', async () => {
    const sink = setupIngestEnv()
    const store = getTwinStore()
    const order = buy(store, 'oglinda@example.test')
    const events = standInTicketingEvents(store, NOW)
    const res = await handleIngest(new Request('http://scena.invalid/api/ingest/events', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${KEYS['demo-emitter']}`, 'x-scena-producer': 'demo-emitter' }, body: JSON.stringify({ events }) }))
    expect(await res.json()).toMatchObject({ accepted: 3, rejected: 0 })
    expect(mirrorOrder(store, order.order_number)).toMatchObject({ source: STAND_IN_SOURCE, total: order.totals.grand_total })
    expect(mirrorTickets(store).filter((t) => t.order_ref === order.order_number)).toHaveLength(2)
    expect(mirrorTicket(store, standInTicketRef(ticketing(store).ticketsOfOrder(order.order_number)[0]))?.source).toBe(STAND_IN_SOURCE)
    expect(standInTicketingEvents(store, NOW)).toEqual([])
    expect(sink.size).toBe(0)
    setEventSink(null)
  })

  it('o comandă mai veche de 23 de ore nu se trimite, iar un tick are un plafon', () => {
    const store = getTwinStore()
    buy(store, 'veche@example.test', 1, new Date(NOW.getTime() - 24 * 3_600_000))
    expect(standInTicketingEvents(store, NOW)).toEqual([])
    for (let i = 0; i < 8; i++) buy(store, `masa${i}@example.test`, 40)
    expect(standInTicketingEvents(store, NOW).length).toBeLessThanOrEqual(STAND_IN_CAP)
    expect(standInTicketingEvents(store, NOW, 5)).toHaveLength(5)
  })
})

describe('ruta emițătorului trimite și comenzile stand-in', () => {
  beforeEach(() => {
    setupIngestEnv()
    vi.stubEnv('SCENA_EMITTER_KEY', KEYS['demo-emitter'])
    const store = getTwinStore()
    writeControl(store, { ...controlState(store), clock_offset_min: 21 * 60 - festivalMinute(new Date()) })
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    setEventSink(null)
  })
  const post = (action: string) => handleEmitter(new Request('https://scena.test/api/regie/emitator', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action }) }))

  it('un tick pune comanda în oglindă, nu o numără în sent_total, iar al doilea tick nu o mai trimite', async () => {
    const store = getTwinStore()
    const order = buy(store, 'regie@example.test')
    await post('start')
    let shop = 0
    let sent = 0
    let accepted = 0
    for (let i = 0; i < 60; i++) {
      const body = (await (await post('tick')).json()) as { more: boolean; shop_accepted: number; accepted: number; emitter: { sent_total: number; last_error: string | null } }
      shop += body.shop_accepted
      accepted += body.accepted
      sent = body.emitter.sent_total
      expect(body.emitter.last_error).toBeNull()
      if (!body.more) break
    }
    expect(shop).toBe(3)
    expect(sent).toBe(accepted)
    expect(mirrorOrder(store, order.order_number)?.source).toBe(STAND_IN_SOURCE)
    const again = (await (await post('tick')).json()) as { shop_accepted: number }
    expect(again.shop_accepted).toBe(0)
    expect(mirrorOrders(store).filter((o) => o.order_ref === order.order_number)).toHaveLength(1)
    await post('stop')
  })
})
