import { beforeEach, describe, expect, it } from 'vitest'
import seed from '../../seed/bp-catalog.json'
import { addProducts, applyCoupon, createCart, registerCoupon, setGuestEmail } from '../../src/domain/cart'
import { loadSeed } from '../../src/domain/catalog'
import { list } from '../../src/domain/journal'
import { placeOrder, ticketsForCustomer } from '../../src/domain/orders'
import { createMemoryStore, type Store } from '../../src/domain/store'

const gaSku = 'BEACHPLEASE_2027_GA'
const campSku = 'BEACHPLEASE_2027_CMP_CAMPING_PLACE'
const now = new Date('2026-12-01T10:00:00Z')

function readyCart(s: Store, email = 'ana@example.test') {
  const cart = createCart(s, now)
  addProducts(s, cart.id, [{ sku: gaSku, quantity: 3 }], now)
  setGuestEmail(s, cart.id, email, now)
  applyCoupon(s, cart.id, 'ANDRU27', now)
  return cart
}

describe('orders', () => {
  let s: Store
  beforeEach(() => {
    s = createMemoryStore()
    loadSeed(s, seed)
    registerCoupon(s, 'ANDRU27', 'fan:1')
  })

  it('places an order, issues one ticket per unit and records the coupon owner', () => {
    const cart = readyCart(s)
    const placed = placeOrder(s, cart.id, now)
    expect(placed.ok).toBe(true)
    if (!placed.ok) return
    expect(placed.value.order.coupon_owner).toBe('fan:1')
    // 3 × 875,55 lei = 2.626,65 lei, 10% off (ANDRU27) = 262,67 lei, and the booking fee of 300 lei stays
    expect(placed.value.order.totals.discount).toBe(26267)
    expect(placed.value.order.totals.grand_total).toBe(266398)
    expect(placed.value.order.coupon_code).toBe('ANDRU27')
    expect(placed.value.redirect_url).toBe(`/plata-simulata?order=${placed.value.order.order_number}`)
    const tickets = ticketsForCustomer(s, 'ana@example.test')
    expect(tickets).toHaveLength(3)
    expect(new Set(tickets.map((t) => t.barcode)).size).toBe(3)
    expect(list(s, { type: 'order.placed' })).toHaveLength(1)
    expect(list(s, { type: 'ticket.issued' })).toHaveLength(3)
    const t = tickets[0]
    expect(t.available_upgrades.some((u) => u.to_product_name.includes('VIP'))).toBe(true)
    expect(t.checkin_deadline).toBe('2027-06-07') // 30 days before 2027-07-07
    expect(t.checkin_fee_amount).toBe(7500)
    expect(t.order_increment_id).toBe(placed.value.order.order_number)
    // upgrade to VIP: price difference 1529.55 - 875.55 = 654.00, plus 30 percent = 196.20
    const vip = t.available_upgrades.find((u) => u.to_mapping === 'BEACHPLEASE_2027_VIP')!
    expect(vip.upgrade_price).toBe(65400 + 19620)
    expect(t.available_upgrades.every((u) => u.upgrade_price > 0)).toBe(true)
  })

  it('placing the same cart twice returns the first order (Review Focus 1)', () => {
    const cart = readyCart(s)
    const first = placeOrder(s, cart.id, now)
    const again = placeOrder(s, cart.id, new Date('2026-12-01T10:00:05Z'))
    expect(again.ok && first.ok && again.value.order.order_number).toBe(first.ok && first.value.order.order_number)
    expect(ticketsForCustomer(s, 'ana@example.test')).toHaveLength(3)
    expect(s.products.get(gaSku)!.stock).toBe(497)
    expect(list(s, { type: 'order.placed' })).toHaveLength(1)
    expect(list(s, { type: 'ticket.issued' })).toHaveLength(3)
    expect(s.orders.size).toBe(1)
  })

  it('rejects empty carts, missing e-mail and unknown carts without throwing (Review Focus 3)', () => {
    expect(placeOrder(s, createCart(s, now).id, now)).toMatchObject({ ok: false, errors: [{ code: 'EMPTY_CART' }] })
    const noEmail = createCart(s, now)
    addProducts(s, noEmail.id, [{ sku: gaSku, quantity: 1 }], now)
    expect(placeOrder(s, noEmail.id, now)).toMatchObject({ ok: false, errors: [{ code: 'EMAIL_REQUIRED' }] })
    expect(placeOrder(s, 'nope', now)).toMatchObject({ ok: false, errors: [{ code: 'CART_NOT_FOUND' }] })
    expect(s.orders.size).toBe(0)
  })

  it('re-checks stock at placement and changes nothing on failure (Review Focus 5)', () => {
    const a = readyCart(s, 'a@example.test')
    const b = createCart(s, now)
    addProducts(s, b.id, [{ sku: gaSku, quantity: 500 }], now)
    setGuestEmail(s, b.id, 'b@example.test', now)
    expect(placeOrder(s, a.id, now).ok).toBe(true) // stock 497 left
    const r = placeOrder(s, b.id, now)
    expect(r).toMatchObject({ ok: false, errors: [{ code: 'OUT_OF_STOCK' }] })
    expect(s.products.get(gaSku)!.stock).toBe(497)
    expect(s.carts.get(b.id)!.locked).toBe(false)
  })

  it('issues no tickets for accommodation products', () => {
    const cart = createCart(s, now)
    addProducts(s, cart.id, [{ sku: campSku, quantity: 2 }], now)
    setGuestEmail(s, cart.id, 'cam@example.test', now)
    expect(placeOrder(s, cart.id, now).ok).toBe(true)
    expect(ticketsForCustomer(s, 'cam@example.test')).toHaveLength(0)
    expect(s.products.get(campSku)!.stock).toBe(477)
  })

  it('matches customer e-mail case-insensitively and locks the cart', () => {
    const cart = readyCart(s)
    placeOrder(s, cart.id, now)
    expect(ticketsForCustomer(s, 'ANA@example.test')).toHaveLength(3)
    expect(ticketsForCustomer(s, 'other@example.test')).toEqual([])
    expect(addProducts(s, cart.id, [{ sku: gaSku, quantity: 1 }], now)).toMatchObject({ ok: false, errors: [{ code: 'CART_LOCKED' }] })
  })
})
