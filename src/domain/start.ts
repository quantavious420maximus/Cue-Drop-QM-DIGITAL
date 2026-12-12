import type { Store } from './store'
import { ticketing } from './platform'

/** The e-mail of the demo buyer whose ticket the tour and the start page show: a made-up person of the seed (an `example.test` address). */
export const DEMO_TICKET_EMAIL = 'ioana.vasilescu@example.test'

/**
 * The page of „a ticket” of the demo: the first demo buyer's, read from the data so it still works after a reset, or the list of test tickets when
 * there is none. Reads only.
 */
export function demoTicketPath(store: Store): string {
  const ticket = ticketing(store).tickets().find((t) => t.customer_email === DEMO_TICKET_EMAIL) ?? ticketing(store).tickets()[0]
  return ticket ? `/bilet/${encodeURIComponent(ticket.barcode)}` : '/bilete'
}
