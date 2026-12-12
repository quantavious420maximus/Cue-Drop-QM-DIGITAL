import { addProducts, createCart, setGuestEmail } from '../../src/domain/cart'
import { seedDemoBuyers } from '../../src/domain/demo-seed'
import { placeOrder } from '../../src/domain/orders'
import { getFan } from '../../src/domain/spine/fans'
import type { Store } from '../../src/domain/store'
import type { FanProfile } from '../../src/domain/types'
import { createSeededStore } from '../../src/twin/context'

export const NOW = new Date('2026-11-26T12:00:00Z')
export const GA = 'BEACHPLEASE_2027_GA'
export const CAMPING = 'BEACHPLEASE_2027_CMP_CAMPING_PLACE'

export const IOANA = 'ioana.vasilescu@example.test' // Cluj-Napoca, one ticket
export const MATEI = 'matei.dragan@example.test' // Iași, a group of four
export const SARA = 'sara.popescu@example.test' // Brașov, one ticket

/** The seeded store with the three demo buyers. */
export function setup(): Store {
  const store = createSeededStore()
  seedDemoBuyers(store)
  return store
}

export const fan = (store: Store, email: string): FanProfile => getFan(store, email) as FanProfile

/** Places an order through the cart functions. */
export function buy(store: Store, email: string, items: { sku: string; quantity: number }[], at = NOW) {
  const cart = createCart(store, at)
  const steps = [addProducts(store, cart.id, items, at), setGuestEmail(store, cart.id, email, at)]
  for (const s of steps) if (!s.ok) throw new Error(s.errors[0].message)
  const r = placeOrder(store, cart.id, at)
  if (!r.ok) throw new Error(r.errors[0].message)
  return r.value.order
}
