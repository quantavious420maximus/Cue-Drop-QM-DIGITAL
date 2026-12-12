import { addProducts, applyCoupon, createCart, registerCoupon, setGuestEmail } from './cart'
import { setInstallmentsOnCart } from './installments'
import { placeOrder } from './orders'
import { upsertFan } from './spine/fans'
import type { Store } from './store'

const GA_SKU = 'BEACHPLEASE_2027_GA'
const COUPON = 'ANDRU27'

/**
 * Three invented buyers. Their orders are placed through the same domain functions as a real checkout,
 * on fixed past dates: eight instalments are only offered until 21.11.2026 (the catalogue's last payment
 * date is 21.06.2027), so a seed run later than that would otherwise lose the 8-instalment buyer.
 */
export const DEMO_BUYERS = [
  { email: 'ioana.vasilescu@example.test', name: 'Ioana Vasilescu', city: 'Cluj-Napoca', quantity: 1, coupon: false, installments: null, placed: '2026-10-20T09:15:00Z', wristband: 'DEMO-0001' },
  { email: 'matei.dragan@example.test', name: 'Matei Drăgan', city: 'Iași', quantity: 4, coupon: true, installments: null, placed: '2026-11-03T18:40:00Z', wristband: null },
  { email: 'sara.popescu@example.test', name: 'Sara Popescu', city: 'Brașov', quantity: 1, coupon: false, installments: 8, placed: '2026-11-10T12:05:00Z', wristband: null },
] as const

/** Idempotent: a buyer who already has an order is left alone. Returns how many buyers were added. */
export function seedDemoBuyers(store: Store): number {
  if (!store.products.has(GA_SKU)) return 0
  if (!store.coupons.has(COUPON)) registerCoupon(store, COUPON, 'fan:demo')
  let added = 0
  for (const b of DEMO_BUYERS) {
    if ([...store.orders.values()].some((o) => o.email === b.email)) continue
    const now = new Date(b.placed)
    const cart = createCart(store, now)
    const steps = [
      addProducts(store, cart.id, [{ sku: GA_SKU, quantity: b.quantity }], now),
      setGuestEmail(store, cart.id, b.email, now),
      ...(b.coupon ? [applyCoupon(store, cart.id, COUPON, now)] : []),
      ...(b.installments ? [setInstallmentsOnCart(store, cart.id, b.installments, now)] : []),
    ]
    if (steps.some((s) => !s.ok)) continue
    const placed = placeOrder(store, cart.id, now)
    if (!placed.ok) continue
    upsertFan(store, { email: b.email, display_name: b.name, city: b.city })
    if (b.wristband) {
      const first = [...store.tickets.values()].find((t) => t.order_increment_id === placed.value.order.order_number)
      if (first) store.tickets.set(first.barcode, { ...first, wristband_serial: b.wristband })
    }
    added++
  }
  return added
}
