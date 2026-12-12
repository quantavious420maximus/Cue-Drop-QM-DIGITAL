import type { RejectReason, TicketingEvent } from '../ingest/events'
import type { Store } from '../store'
import type { PlatformJournalEntry, PlatformOrder, PlatformRecord, PlatformTicket } from '../types'

/**
 * The mirror of the organiser's ticketing platform: what it told Scena through the ingest contract (`order_placed`, `ticket_issued`, `ticket_updated`,
 * `order_refunded`). The platform is the source of truth for orders and tickets; this is only what Scena has heard, kept in two collections:
 *  - `platformJournal`, keyed by event id and only ever added to: an event that is already there is a replay and changes nothing;
 *  - `platform`, the folded state (`order:<ref>`, `ticket:<ref>`), changed only by an event that is new.
 * A person is only ever `customer_ref`, an opaque hash. Nothing here reads or writes the stand-in shop's own orders and tickets.
 * No screen reads the mirror yet; the gate, Frontrow and the rest still read the stand-in through the port (see `docs/CTO-AUDIT.md`, item 6).
 */

/** The producer id of the stand-in shop's emitter: a record with this `source` did not come from a ticketing platform. */
export const STAND_IN_SOURCE = 'demo-emitter'
export const isStandIn = (r: Pick<PlatformRecord, 'source'>): boolean => r.source === STAND_IN_SOURCE

export interface TicketingInput {
  /** Where the event stood in the batch, so a refusal can say which one. */
  index: number
  event: TicketingEvent
}
export interface TicketingApplied {
  /** Events that were new and changed the mirror. */
  accepted: number
  /** Events whose id was already in the journal: nothing changed for them. */
  duplicates: number
  /** Events the mirror cannot take now (an order it has not heard of, a ref that already exists). Nothing was written for them, so they may be sent again. */
  errors: { index: number; reason: RejectReason }[]
}

const orderKey = (ref: string): string => `order:${ref}`
const ticketKey = (ref: string): string => `ticket:${ref}`

export const mirrorOrder = (store: Store, ref: string): PlatformOrder | undefined => {
  const r = store.platform.get(orderKey(ref))
  return r?.kind === 'order' ? r : undefined
}
export const mirrorTicket = (store: Store, ref: string): PlatformTicket | undefined => {
  const r = store.platform.get(ticketKey(ref))
  return r?.kind === 'ticket' ? r : undefined
}
export const mirrorOrders = (store: Store): PlatformOrder[] => [...store.platform.values()].filter((r): r is PlatformOrder => r.kind === 'order')
export const mirrorTickets = (store: Store): PlatformTicket[] => [...store.platform.values()].filter((r): r is PlatformTicket => r.kind === 'ticket')

/** The event's effect on the mirror, or the reason it cannot be taken. Writes nothing but the mirror. */
function applyOne(store: Store, e: TicketingEvent): RejectReason | null {
  switch (e.kind) {
    case 'order_placed': {
      if (mirrorOrder(store, e.order_ref)) return 'ref_exists'
      store.platform.set(orderKey(e.order_ref), { kind: 'order', order_ref: e.order_ref, customer_ref: e.customer_ref, total: e.total, coupon: e.coupon ?? null, lines: e.lines.map((l) => ({ sku: l.sku, qty: l.qty })), placed_at: new Date(e.ts).toISOString(), status: 'placed', refunded: 0, source: e.source })
      return null
    }
    case 'ticket_issued': {
      if (mirrorTicket(store, e.ticket_ref)) return 'ref_exists'
      // events are not ordered: a ticket may arrive after the refund of its order, and then it is born cancelled
      const cancelled = mirrorOrder(store, e.order_ref)?.status === 'refunded'
      store.platform.set(ticketKey(e.ticket_ref), { kind: 'ticket', ticket_ref: e.ticket_ref, order_ref: e.order_ref, sku: e.sku, customer_ref: e.customer_ref, issued_at: new Date(e.ts).toISOString(), status: cancelled ? 'cancelled' : 'valid', personalized: false, checked_in: false, transferred: false, source: e.source })
      return null
    }
    case 'ticket_updated': {
      const t = mirrorTicket(store, e.ticket_ref)
      if (!t) return 'unknown_ticket'
      store.platform.set(ticketKey(t.ticket_ref), {
        ...t,
        ...(e.change === 'personalized' ? { personalized: true } : e.change === 'checked_in' ? { checked_in: true } : { transferred: true, customer_ref: e.customer_ref ?? t.customer_ref }),
      })
      return null
    }
    case 'order_refunded': {
      const o = mirrorOrder(store, e.order_ref)
      if (!o) return 'unknown_order'
      const refunded = o.refunded + e.amount
      if (refunded > o.total) return 'refund_exceeds_total'
      const full = refunded >= o.total
      store.platform.set(orderKey(o.order_ref), { ...o, refunded, status: full ? 'refunded' : o.status })
      if (full) for (const t of mirrorTickets(store)) if (t.order_ref === o.order_ref && t.status !== 'cancelled') store.platform.set(ticketKey(t.ticket_ref), { ...t, status: 'cancelled' })
      return null
    }
  }
}

/**
 * Takes the events of one batch into the mirror, in the order they came. An event whose id the journal already holds is a replay: it is counted as a duplicate and
 * changes nothing. A new one is applied and journalled; one the mirror cannot take is listed with its reason and leaves no trace, so the producer may send it again.
 * Order across events is not promised (a ticket may come before its order); `ticket_updated` and `order_refunded` need what they change to be there already.
 */
export function applyTicketing(store: Store, items: readonly TicketingInput[], now: Date): TicketingApplied {
  const out: TicketingApplied = { accepted: 0, duplicates: 0, errors: [] }
  for (const { index, event } of items) {
    if (store.platformJournal.has(event.id)) {
      out.duplicates++
      continue
    }
    const refused = applyOne(store, event)
    if (refused) {
      out.errors.push({ index, reason: refused })
      continue
    }
    store.platformJournal.set(event.id, { id: event.id, source: event.source, kind: event.kind, ts: new Date(event.ts).toISOString(), ref: 'ticket_ref' in event ? event.ticket_ref : event.order_ref, received_at: now.toISOString() })
    out.accepted++
  }
  return out
}

/** The journal, newest taken in first (ties by id, so the order never depends on insertion). */
export const journalNewestFirst = (store: Store): PlatformJournalEntry[] => [...store.platformJournal.values()].sort((a, b) => b.received_at.localeCompare(a.received_at) || a.id.localeCompare(b.id))

/**
 * When Scena last took in an event of the ticketing contract, in ms of its own clock (`received_at`), or null when none was. With `source`, only the events that
 * producer sent. The counters of `/consola/surse` come from the field-event store, which never sees these events, so the page reads this for the platform.
 */
export function lastMirrorEventAt(store: Store, source?: string): number | null {
  let last: number | null = null
  for (const e of store.platformJournal.values()) {
    if (source !== undefined && e.source !== source) continue
    const at = Date.parse(e.received_at)
    if (Number.isFinite(at) && (last === null || at > last)) last = at
  }
  return last
}
