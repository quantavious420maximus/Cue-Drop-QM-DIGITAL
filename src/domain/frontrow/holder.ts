import type { Store } from '../store'
import type { Ticket } from '../types'
import { bindingOfFan, normaliseEmail } from './binding'
import type { FrontrowState } from './state'
import { ticketing } from '../platform'

/**
 * Whether a fan holds a ticket is worked out here from the orders in Scena's store, never typed by the fan: the profile must be tied to a client account,
 * and an order of that account (by its e-mail) must have produced a ticket. A fan with no account, or whose account bought nothing, holds none.
 */

/** The tickets of the orders placed with this e-mail, in the order of their barcodes. */
export function ticketsOfBuyer(store: Store, rawEmail: string): Ticket[] {
  const email = normaliseEmail(rawEmail)
  const orders = new Set<string>()
  for (const o of ticketing(store).orders()) if (normaliseEmail(o.email) === email) orders.add(o.order_number)
  if (orders.size === 0) return []
  return ticketing(store).tickets().filter((t) => orders.has(t.order_increment_id) && normaliseEmail(t.customer_email) === email).sort((a, b) => a.barcode.localeCompare(b.barcode))
}

export const holdsTicket = (store: Store, email: string): boolean => ticketsOfBuyer(store, email).length > 0

/** True when the fan's profile is tied to an account that holds a ticket. */
export function fanHoldsTicket(state: FrontrowState, store: Store, fanId: string): boolean {
  const b = bindingOfFan(state, fanId)
  return !!b && holdsTicket(store, b.email)
}

/** The answer for every fan at once, for the organiser's lists and the files (one pass over the orders). */
export function holderMap(state: FrontrowState, store: Store): ReadonlyMap<string, boolean> {
  const out = new Map<string, boolean>()
  for (const f of state.fans) out.set(f.id, fanHoldsTicket(state, store, f.id))
  return out
}

/**
 * The name to put in the box of the first step: the name on the buyer's order (kept on the shop's fan record), unless it is only the start of their e-mail address (which is what the
 * shop writes when it was given no name). Empty when there is none; the buyer types one.
 */
export function suggestedName(store: Store, rawEmail: string): string {
  const email = normaliseEmail(rawEmail)
  const known = [...store.fans.values()].find((f) => normaliseEmail(f.email) === email)?.display_name?.trim() ?? ''
  return known && known !== email.split('@')[0] ? known.slice(0, 40) : ''
}
