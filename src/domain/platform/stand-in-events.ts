import { MAX_ORDER_LINES, type TicketingEvent } from '../ingest/events'
import type { Store } from '../store'
import type { Ticket } from '../types'
import { standInCustomerRef } from './customer-ref'
import { ticketing } from './index'
import { mirrorOrder, mirrorTicket, STAND_IN_SOURCE } from './mirror'

/**
 * The stand-in shop, telling Scena what happens in it the way the real platform would: `order_placed`, `ticket_issued` and `ticket_updated` (checked in),
 * through the same endpoint, as the demo emitter (`source: demo-emitter`, so the mirror shows they came from the stand-in). It reads the shop through the
 * port and the mirror through `mirror.ts`; it never writes either. A record is sent once: what the mirror already holds is skipped, so a second tick sends nothing new.
 *
 * Only orders of the last 23 hours are sent (the endpoint takes nothing older than a day), so the seeded history of past months is never announced.
 * The stand-in shop does not refund, so no `order_refunded` is ever made here.
 */
export const STAND_IN_WINDOW_MS = 23 * 3_600_000
/** The most events one tick adds (the rest comes on the next tick). */
export const STAND_IN_CAP = 300

export { standInCustomerRef }
/** The stand-in ticket's id on the contract: never its barcode (that is what a gate reads). */
export const standInTicketRef = (t: Pick<Ticket, 'entity_id'>): string => `SCN-T-${String(t.entity_id).padStart(6, '0')}`
const idOf = (kind: string, ref: string, extra = ''): string => `standin.${kind}.${ref}${extra}`

export function standInTicketingEvents(store: Store, now: Date, cap = STAND_IN_CAP): TicketingEvent[] {
  const port = ticketing(store)
  const out: TicketingEvent[] = []
  const stamp = (iso: string): string => new Date(Math.min(Date.parse(iso), now.getTime())).toISOString()
  const recent = port.orders().filter((o) => Date.parse(o.placed_at) >= now.getTime() - STAND_IN_WINDOW_MS)
  for (const order of recent) {
    if (out.length >= cap) break
    const customer = standInCustomerRef(order.email)
    if (!mirrorOrder(store, order.order_number)) {
      out.push({ id: idOf('order_placed', order.order_number), source: STAND_IN_SOURCE, kind: 'order_placed', ts: stamp(order.placed_at), order_ref: order.order_number, customer_ref: customer, total: order.totals.grand_total, ...(order.coupon_code ? { coupon: order.coupon_code } : {}), lines: order.items.slice(0, MAX_ORDER_LINES).map((i) => ({ sku: i.sku, qty: i.quantity })) })
    }
    for (const t of port.ticketsOfOrder(order.order_number)) {
      const ref = standInTicketRef(t)
      const have = mirrorTicket(store, ref)
      if (!have) out.push({ id: idOf('ticket_issued', ref), source: STAND_IN_SOURCE, kind: 'ticket_issued', ts: stamp(order.placed_at), ticket_ref: ref, order_ref: order.order_number, sku: t.mapping_name, customer_ref: customer })
      // a ticket that came in at a gate of the stand-in (or was marked checked in) is announced as checked in, after it was announced as issued
      const checkedIn = t.checkin_done || t.last_gate != null || t.inside_since != null
      if (checkedIn && !have?.checked_in) out.push({ id: idOf('ticket_updated', ref, '.checked_in'), source: STAND_IN_SOURCE, kind: 'ticket_updated', ts: now.toISOString(), ticket_ref: ref, change: 'checked_in' })
    }
  }
  return out.slice(0, cap)
}
