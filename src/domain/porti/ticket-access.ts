import type { Store } from '../store'
import { zonesOf } from '../structura/zones'
import { zoneParamOf } from '../structura/zone-geometry'

/**
 * What a ticket type of the demo shop says about where it goes: `general` (General Access, General Access Plus) or `premium` (VIP, Ultra VIP, Golden Circle
 * and their combinations). It is read from the sku the shop gives the type, never from a new list of types. A type that does not say (camping and
 * accommodation passes, the categories of a seated show, upgrades, the app's own test day ticket) is `null`: it has no zone check, as before.
 */
export type TicketAccess = 'general' | 'premium' | null

export function accessOfSku(sku: string): TicketAccess {
  const s = sku.toUpperCase()
  if (/(^|_)CMP_/.test(s)) return null
  if (/(^|_)(U?VIP|GC)(_|\+|$)/.test(s)) return 'premium'
  if (/(^|_)GAP?(_|$)/.test(s)) return 'general'
  return null
}

/** The zones of the ground that only a premium ticket opens: the ones the ground itself calls VIP. */
export const premiumZones = (store: Store): Set<string> => new Set(zonesOf(store).filter((z) => z.type === 'Zonă VIP').map(zoneParamOf))

/** Whether a ticket type may go in at this zone: a general access ticket does not enter a VIP zone; every other case is open. */
export const ticketMayEnter = (store: Store, sku: string, zone: string): boolean => accessOfSku(sku) !== 'general' || !premiumZones(store).has(zone)
