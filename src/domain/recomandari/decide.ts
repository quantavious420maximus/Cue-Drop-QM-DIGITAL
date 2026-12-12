import { addProducts, createCart, setGuestEmail } from '../cart'
import { append } from '../journal'
import type { Store } from '../store'
import type { Result } from '../types'
import type { Offer } from './types'

type Err = { code: string; message: string }
const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

/** The offer, if it is still waiting for an answer. */
function open(store: Store, offerId: string): { offer: Offer } | { error: Err } {
  const offer = store.offers.get(offerId)
  if (!offer) return { error: { code: 'OFFER_NOT_FOUND', message: 'Oferta nu există.' } }
  if (offer.status !== 'shown') return { error: { code: 'OFFER_DECIDED', message: 'Ai răspuns deja la această ofertă.' } }
  return { offer }
}

/**
 * Accepting an item from the catalogue starts a cart in the twin with the group's quantity and hands back its id, so the screen can send the fan to the cart.
 * A benefit without a SKU is simply booked: stock goes down by the quantity. An upgrade has nothing to book yet, so it is only marked accepted.
 */
export function acceptOffer(store: Store, offerId: string, now: Date): Result<{ offer: Offer; cart_id: string | null }> {
  const loaded = open(store, offerId)
  if ('error' in loaded) return { ok: false, errors: [loaded.error] }
  const { offer } = loaded
  let cartId: string | null = null

  if (offer.sku) {
    const cart = createCart(store, now)
    const added = addProducts(store, cart.id, [{ sku: offer.sku, quantity: offer.quantity }], now)
    if (!added.ok) {
      store.carts.delete(cart.id)
      return { ok: false, errors: added.errors }
    }
    const fan = store.fans.get(offer.fan_id)
    if (fan) setGuestEmail(store, cart.id, fan.email, now)
    cartId = cart.id
  } else if (offer.benefit_id) {
    const benefit = store.benefits.get(offer.benefit_id)
    if (!benefit) return fail('BENEFIT_NOT_FOUND', 'Articolul din ofertă nu mai există.')
    if (benefit.stock < offer.quantity) return fail('OUT_OF_STOCK', `Nu mai sunt destule locuri pentru ${benefit.name}.`)
    store.benefits.set(benefit.id, { ...benefit, stock: benefit.stock - offer.quantity })
  }

  const accepted: Offer = { ...offer, status: 'accepted', decided_at: now.toISOString() }
  store.offers.set(offer.id, accepted)
  append(store, { type: 'offer.accepted', actor: store.fans.get(offer.fan_id)?.email ?? null, subject: `offer:${offer.id}`, data: { gap: offer.gap, fan_id: offer.fan_id, quantity: offer.quantity, cart_id: cartId }, synthetic: true }, now)
  return { ok: true, value: { offer: accepted, cart_id: cartId } }
}

/** Remembered: `offersFor` never again shows the same gap and item to this fan. */
export function declineOffer(store: Store, offerId: string, now: Date): Result<Offer> {
  const loaded = open(store, offerId)
  if ('error' in loaded) return { ok: false, errors: [loaded.error] }
  const { offer } = loaded
  const declined: Offer = { ...offer, status: 'declined', decided_at: now.toISOString() }
  store.offers.set(offer.id, declined)
  append(store, { type: 'offer.declined', actor: store.fans.get(offer.fan_id)?.email ?? null, subject: `offer:${offer.id}`, data: { gap: offer.gap, fan_id: offer.fan_id }, synthetic: true }, now)
  return { ok: true, value: declined }
}
