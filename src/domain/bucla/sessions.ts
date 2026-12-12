import type { Store } from '../store'
import { ticketing } from '../platform'

/**
 * The rule of the funnel: each step counts sessions, not events. A session is one browser (the random id our own cookie keeps). So:
 *  - opens: sessions that opened the link and were counted (a second counted open of the same session, an hour later, is the same person);
 *  - carts: sessions whose cart took the attribution (a session that makes a second cart is one);
 *  - orders: sessions that placed an attributed order (the value still adds up every order).
 * A cart can only be attributed in a session that has a counted open behind it, and an order comes from an attributed cart, so each step is a
 * subset of the one before. Records made before the session was kept on the attribution count once each, and the `min` below keeps the
 * steps in order for them too: a step is never larger than the one before it.
 */
export interface SessionSets {
  opens: Set<string>
  carts: Set<string>
  orders: Set<string>
}

export interface SessionCounts {
  opens: number
  carts: number
  orders: number
}

const empty = (): SessionSets => ({ opens: new Set(), carts: new Set(), orders: new Set() })

/** The session sets per clip, optionally only for the links of one fan (`fanId` set) or only for the clip's own link (`null`). `undefined` means every link. */
export function sessionSets(store: Store, fanId?: string | null): Map<string, SessionSets> {
  const by = new Map<string, SessionSets>()
  const of = (clipId: string): SessionSets => {
    let hit = by.get(clipId)
    if (!hit) by.set(clipId, (hit = empty()))
    return hit
  }
  const wanted = (f: string | null): boolean => fanId === undefined || f === fanId
  for (const o of store.buclaOpens.values()) if (wanted(o.fan_id)) of(o.clip_id).opens.add(o.session)
  for (const cart of ticketing(store).carts()) {
    const a = cart.attribution
    if (a && wanted(a.fan_id)) of(a.clip_id).carts.add(a.session ?? `cart:${cart.id}`)
  }
  for (const order of ticketing(store).orders()) {
    const a = order.attribution
    if (a && wanted(a.fan_id)) of(a.clip_id).orders.add(a.session ?? `order:${order.order_number}`)
  }
  return by
}

/** The counts of one clip's sets, each step held at or below the one before. */
export function countsOf(sets: SessionSets | undefined): SessionCounts {
  const opens = sets?.opens.size ?? 0
  const carts = Math.min(sets?.carts.size ?? 0, opens)
  const orders = Math.min(sets?.orders.size ?? 0, carts)
  return { opens, carts, orders }
}
