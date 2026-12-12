import type { Store } from '../store'
import type { Attribution, Cart } from '../types'
import { clipIsLive, resolveLink } from './links'
import { hasCountedOpen } from './track'
import { ticketing } from '../platform'

/**
 * Puts the attribution of a tracked link on an open cart, once: the first thing added to the cart after the link was opened. A cart that already
 * has one keeps it (the first clip that brought the shopper), a paid cart is closed, and a link that does not count attributes nothing. The
 * session is the one that opened the link: without a counted open of that link behind it in that session, nothing is attributed, so a code
 * that was typed or copied from somewhere never makes a cart count for a clip.
 */
export function attributeCart(store: Store, cartId: string, code: string | null | undefined, now: Date, session: string | null | undefined): boolean {
  if (!code || !hasCountedOpen(store, code, session)) return false
  const cart = ticketing(store).cart(cartId)
  if (!cart || cart.locked || cart.attribution) return false
  const hit = resolveLink(store, code)
  if (!hit) return false
  const attribution: Attribution = { code: hit.link.code, clip_id: hit.clip.id, fan_id: hit.link.fan_id, at: now.toISOString(), session: session as string }
  store.carts.set(cartId, { ...cart, attribution })
  return true
}

/** What a cart hands to its order: its attribution, while the clip still counts. A clip stopped in between brings no order. */
export function carriedAttribution(store: Store, cart: Cart): Attribution | undefined {
  const a = cart.attribution
  return a && clipIsLive(store, store.studioClips.get(a.clip_id)) ? a : undefined
}
