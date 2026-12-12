import { addProducts, createCart, setGuestEmail } from '../cart'
import { DAY_PRODUCT_SKU } from '../logistica/seed'
import { placeOrder } from '../orders'
import { upsertFan } from '../spine/fans'
import type { Store } from '../store'
import type { Result } from '../types'
import { ticketing } from '../platform'

const FIRST = ['Andrei', 'Maria', 'Ioan', 'Elena', 'Mihai', 'Ana', 'Vlad', 'Sorina', 'Radu', 'Teodora', 'Cezar', 'Irina', 'Bogdan', 'Laura', 'Sergiu', 'Daria', 'Tudor', 'Raisa', 'Matei', 'Ilinca']
const LAST = ['Popa', 'Ionescu', 'Georgescu', 'Stan', 'Dumitru', 'Rusu', 'Munteanu', 'Matei', 'Serban', 'Lungu', 'Preda', 'Avram', 'Pavel', 'Toma']
const COUNTER = 'demo_clients'

const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export interface DemoBuyer {
  name: string
  email: string
}

const buyerAt = (n: number): DemoBuyer => {
  const first = FIRST[(n - 1) % FIRST.length]
  const last = LAST[(Math.floor((n - 1) / FIRST.length) + n - 1) % LAST.length]
  return { name: `${first} ${last}`, email: `${plain(first)}.${plain(last)}.${n}@example.test` }
}

/** Who the next invented buyer will be, without making them: the name follows from the counter of the store, so it is known before the purchase. Reads only. */
export const peekDemoBuyer = (store: Store): DemoBuyer => buyerAt((store.counters.get(COUNTER) ?? 0) + 1)

/**
 * The next invented buyer: a name from the lists and an address on example.test that no other visitor has.
 * The counter lives in the store, so visitors at the same moment (which the store serves one after another) each get their own.
 */
export function nextDemoBuyer(store: Store): DemoBuyer {
  const n = (store.counters.get(COUNTER) ?? 0) + 1
  store.counters.set(COUNTER, n)
  return buyerAt(n)
}

export interface DemoPurchase {
  buyer: DemoBuyer
  barcode: string
  order_number: string
}

/** The ticket of the one-day product that a buyer holds, if any. */
export const demoTicketOf = (store: Store, email: string): string | null => ticketing(store).tickets().find((t) => t.customer_email === email && t.mapping_name === DAY_PRODUCT_SKU)?.barcode ?? null

/** A fresh invented buyer buys one ticket of `sku` through the same cart and order functions as the shop. Nothing is charged. */
export function buySyntheticTicket(store: Store, input: { sku: string; city?: string }, now: Date): Result<DemoPurchase> {
  const product = ticketing(store).product(input.sku)
  if (!product) return { ok: false, errors: [{ code: 'NO_TICKET_PRODUCT', message: `Produsul ${input.sku} nu există.` }] }
  const buyer = nextDemoBuyer(store)
  const cart = createCart(store, now)
  const steps = [addProducts(store, cart.id, [{ sku: input.sku, quantity: 1 }], now), setGuestEmail(store, cart.id, buyer.email, now)]
  for (const s of steps) if (!s.ok) return s
  const placed = placeOrder(store, cart.id, now)
  if (!placed.ok) return placed
  upsertFan(store, { email: buyer.email, display_name: buyer.name, ...(input.city ? { city: input.city } : {}) })
  const barcode = ticketing(store).tickets().find((t) => t.customer_email === buyer.email && t.mapping_name === input.sku)?.barcode
  if (!barcode) return { ok: false, errors: [{ code: 'NO_TICKET', message: 'Comanda a fost plasată, dar biletul nu a apărut.' }] }
  return { ok: true, value: { buyer, barcode, order_number: placed.value.order.order_number } }
}

/**
 * A fresh synthetic buyer buys the one-day ticket for 8 July. Nothing is charged: the payment is simulated.
 */
export function buyDemoTicket(store: Store, now: Date): Result<DemoPurchase> {
  if (!ticketing(store).hasProduct(DAY_PRODUCT_SKU)) return { ok: false, errors: [{ code: 'NO_DAY_TICKET', message: 'Biletul de o zi nu există. Cere să se pornească de la zero.' }] }
  return buySyntheticTicket(store, { sku: DAY_PRODUCT_SKU }, now)
}
