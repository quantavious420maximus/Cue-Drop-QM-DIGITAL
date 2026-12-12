import { ticketsForCustomer } from '../orders'
import { getFan } from '../spine/fans'
import type { Store } from '../store'
import type { FanProfile, Order, Ticket } from '../types'
import { GAPS, type Gap } from './types'
import { ticketing } from '../platform'

export function ordersOf(store: Store, fan: FanProfile): Order[] {
  return ticketing(store).orders().filter((o) => o.email.toLowerCase() === fan.email.toLowerCase())
}

export function ticketsOf(store: Store, fan: FanProfile): Ticket[] {
  return ticketsForCustomer(store, fan.email)
}

/** The gaps a fan has already filled: accommodation bought in an order, or any offer accepted. */
function filled(store: Store, fan: FanProfile): Set<Gap> {
  const out = new Set<Gap>()
  for (const o of ordersOf(store, fan)) {
    for (const item of o.items) if (ticketing(store).product(item.sku)?.ticket_group === 'accommodation') out.add('cazare')
  }
  for (const offer of store.offers.values()) if (offer.fan_id === fan.id && offer.status === 'accepted') out.add(offer.gap)
  return out
}

/**
 * What is missing from the fan's plan. A fan without a ticket has no plan to complete, so gets nothing.
 * `upgrade` is a gap only when a ticket of theirs can be upgraded.
 */
export function planGaps(store: Store, fanId: string): Gap[] {
  const fan = getFan(store, fanId)
  if (!fan) return []
  const tickets = ticketsOf(store, fan)
  if (tickets.length === 0) return []
  const done = filled(store, fan)
  const canUpgrade = tickets.some((t) => t.available_upgrades.length > 0)
  return GAPS.filter((g) => !done.has(g) && (g !== 'upgrade' || canUpgrade))
}
