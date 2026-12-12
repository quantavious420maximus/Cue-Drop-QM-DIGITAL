import { DAY_PRODUCT_SKU } from '../logistica/seed'
import { ticketing } from '../platform'
import type { Store } from '../store'

export interface EventInfo {
  /** The name the programme of that day carries in the store; the ticket's own name when the day has no programme. */
  name: string
  /** `YYYY-MM-DD`. */
  day: string
}

/** The name the programme gives the event on one day, read from the slots of the store. */
const programmeName = (store: Store, day: string): string | null => {
  for (const s of store.slots.values()) if (s.day === day && s.event.trim() !== '') return s.event.trim()
  return null
}

/** What „the event” and „the date” mean for one ticket: the day the ticket is valid on and the name of the programme of that day. Null when the ticket or its day is unknown. */
export function eventOfTicket(store: Store, barcode: string): EventInfo | null {
  const ticket = ticketing(store).ticket(barcode)
  if (!ticket) return null
  const day = ticket.valid_day ?? ticketing(store).product(ticket.mapping_name)?.access_right_date_start ?? null
  if (!day) return null
  return { day, name: programmeName(store, day) ?? ticket.name }
}

/** The same for the one-day ticket of the demo, before anybody bought it: what a sample and a clip prepared ahead speak about. */
export function eventOfDemoTicket(store: Store): EventInfo | null {
  const product = ticketing(store).product(DAY_PRODUCT_SKU)
  const day = product?.access_right_date_start ?? null
  if (!product || !day) return null
  return { day, name: programmeName(store, day) ?? product.name }
}
