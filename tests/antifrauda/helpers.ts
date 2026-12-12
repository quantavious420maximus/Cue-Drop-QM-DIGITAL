import { addProducts, createCart, setGuestEmail } from '../../src/domain/cart'
import { placeOrder } from '../../src/domain/orders'
import { createSeededStore } from '../../src/twin/context'
import type { Store } from '../../src/domain/store'
import type { Attempt, AttemptRecord } from '../../src/domain/antifrauda/types'

export const NOW = new Date('2026-11-26T12:00:00Z')

export function setup(): Store {
  return createSeededStore()
}

let n = 0

/** A calm attempt that triggers no rule; override what a test needs. */
export function attempt(over: Partial<Attempt> = {}): Attempt {
  n++
  return {
    session_id: `s${n}`,
    device_id: `dev${n}`,
    card_fingerprint: null,
    email: `persoana${n}.nume@example.test`,
    name: `Persoana ${n}`,
    cart_id: `cart${n}`,
    started_at: new Date(NOW.getTime() - 60_000).toISOString(),
    submitted_at: NOW.toISOString(),
    quantity: 1,
    coupon_code: null,
    ...over,
  }
}

/** Puts an earlier attempt in the store, as if it had been scored. */
export function remember(store: Store, a: Attempt, over: Partial<AttemptRecord> = {}): Attempt {
  store.attempts.set(a.cart_id, {
    attempt: a,
    score: 0,
    reasons: [],
    decision: 'trece',
    scored_at: a.submitted_at,
    verification_code: null,
    verified: false,
    cleared: false,
    synthetic: true,
    simulated: false,
    ...over,
  })
  return a
}

export const ms = (n: number) => new Date(NOW.getTime() + n).toISOString()

export const GA = 'BEACHPLEASE_2027_GA'

/** Places an order of `quantity` general tickets through the cart functions. */
export function buy(store: Store, email: string, quantity = 1, at = NOW) {
  const cart = createCart(store, at)
  const steps = [addProducts(store, cart.id, [{ sku: GA, quantity }], at), setGuestEmail(store, cart.id, email, at)]
  for (const s of steps) if (!s.ok) throw new Error(s.errors[0].message)
  const r = placeOrder(store, cart.id, at)
  if (!r.ok) throw new Error(r.errors[0].message)
  return r.value.order
}
