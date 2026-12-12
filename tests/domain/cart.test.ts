import { beforeEach, describe, expect, it } from 'vitest'
import seed from '../../seed/bp-catalog.json'
import { loadSeed } from '../../src/domain/catalog'
import {
  addProducts,
  applyCoupon,
  cartTotals,
  createCart,
  registerCoupon,
  removeItem,
  setGuestEmail,
  updateItem,
} from '../../src/domain/cart'
import { list } from '../../src/domain/journal'
import { createMemoryStore, type Store } from '../../src/domain/store'
import type { Cart, Result } from '../../src/domain/types'

const gaSku = 'BEACHPLEASE_2027_GA'
const partySku = 'BEACHPLEASE_BP_PARTY_1911_GA' // stock 0
const unpricedSku = 'BG_ADRIANNOROCEL_1908_CATA' // price null
const now = new Date('2026-12-01T10:00:00Z')

function value(r: Result<Cart>): Cart {
  if (!r.ok) throw new Error(JSON.stringify(r.errors))
  return r.value
}

describe('cart', () => {
  let s: Store
  beforeEach(() => {
    s = createMemoryStore()
    loadSeed(s, seed)
  })

  it('adds products and totals in bani', () => {
    const c = createCart(s, now)
    const r = addProducts(s, c.id, [{ sku: gaSku, quantity: 3 }], now)
    expect(r.ok).toBe(true)
    expect(cartTotals(s, value(r))).toMatchObject({ subtotal: 262665, booking_fee: 30000, grand_total: 292665, total_quantity: 3 })
    expect(list(s, { type: 'cart.created' })).toHaveLength(1)
    expect(list(s, { type: 'cart.item_added' })).toHaveLength(1)
  })

  it('rejects bad quantities and leaves the cart unchanged (Review Focus 2)', () => {
    const c = createCart(s, now)
    addProducts(s, c.id, [{ sku: gaSku, quantity: 3 }], now)
    const before = JSON.stringify(s.carts.get(c.id))
    const events = list(s).length
    for (const q of [0, -1, 1.5, 501, Number.NaN]) {
      expect(addProducts(s, c.id, [{ sku: gaSku, quantity: q }], now).ok).toBe(false)
    }
    // a good line next to a bad line must not be half-applied
    const mixed = addProducts(s, c.id, [{ sku: gaSku, quantity: 1 }, { sku: gaSku, quantity: 0 }], now)
    expect(mixed.ok).toBe(false)
    expect(JSON.stringify(s.carts.get(c.id))).toBe(before)
    expect(list(s)).toHaveLength(events)
    const uid = s.carts.get(c.id)!.items[0].uid
    for (const q of [0, -2, 0.5, 501]) expect(updateItem(s, c.id, uid, q, now).ok).toBe(false)
    expect(JSON.stringify(s.carts.get(c.id))).toBe(before)
  })

  it('returns error codes instead of throwing (Review Focus 3)', () => {
    const c = createCart(s, now)
    expect(addProducts(s, 'nope', [{ sku: gaSku, quantity: 1 }], now)).toMatchObject({ ok: false, errors: [{ code: 'CART_NOT_FOUND' }] })
    expect(addProducts(s, c.id, [{ sku: 'NOPE', quantity: 1 }], now)).toMatchObject({ ok: false, errors: [{ code: 'PRODUCT_NOT_FOUND' }] })
    expect(addProducts(s, c.id, [{ sku: unpricedSku, quantity: 1 }], now)).toMatchObject({ ok: false, errors: [{ code: 'NOT_PURCHASABLE' }] })
    expect(updateItem(s, c.id, 'ghost', 1, now)).toMatchObject({ ok: false })
    expect(removeItem(s, 'nope', 'x', now)).toMatchObject({ ok: false, errors: [{ code: 'CART_NOT_FOUND' }] })
    expect(applyCoupon(s, c.id, 'GHOST', now)).toMatchObject({ ok: false, errors: [{ code: 'COUPON_NOT_FOUND' }] })
    expect(applyCoupon(s, 'nope', 'GHOST', now)).toMatchObject({ ok: false, errors: [{ code: 'CART_NOT_FOUND' }] })
  })

  it('refuses a product whose stock is 0 (Review Focus 5)', () => {
    const c = createCart(s, now)
    expect(addProducts(s, c.id, [{ sku: partySku, quantity: 1 }], now)).toMatchObject({ ok: false, errors: [{ code: 'OUT_OF_STOCK' }] })
    expect(s.products.get(partySku)).toBeDefined() // still visible
  })

  it('applies coupons case-insensitively, once', () => {
    const c = createCart(s, now)
    registerCoupon(s, 'ANDRU27', 'fan:1')
    expect(applyCoupon(s, c.id, 'andru27', now).ok).toBe(true)
    expect(list(s, { type: 'cart.coupon_applied' })).toHaveLength(1)
    expect(applyCoupon(s, c.id, 'ANDRU27', now).ok).toBe(true)
    expect(s.carts.get(c.id)!.applied_coupons).toEqual(['ANDRU27'])
    expect(list(s, { type: 'cart.coupon_applied' })).toHaveLength(1)
  })

  it('validates the guest e-mail', () => {
    const c = createCart(s, now)
    expect(setGuestEmail(s, c.id, 'not-an-email', now)).toMatchObject({ ok: false, errors: [{ code: 'BAD_EMAIL' }] })
    expect(setGuestEmail(s, c.id, 'ana@example.test', now).ok).toBe(true)
  })

  it('updates and removes lines', () => {
    const c = createCart(s, now)
    const cart = value(addProducts(s, c.id, [{ sku: gaSku, quantity: 2 }], now))
    const uid = cart.items[0].uid
    expect(value(updateItem(s, c.id, uid, 5, now)).items[0].quantity).toBe(5)
    expect(value(removeItem(s, c.id, uid, now)).items).toHaveLength(0)
  })

  it('keeps money exact: 875.55 + 100, three times (Review Focus 4)', () => {
    const c = createCart(s, now)
    const cart = value(addProducts(s, c.id, [{ sku: gaSku, quantity: 1 }], now))
    value(addProducts(s, c.id, [{ sku: gaSku, quantity: 1 }], now))
    const full = value(addProducts(s, c.id, [{ sku: gaSku, quantity: 1 }], now))
    expect(full.items).toHaveLength(1) // same sku merges into one line
    expect(cart.id).toBe(full.id)
    expect(cartTotals(s, full).grand_total).toBe(292665)
    expect(Number.isInteger(cartTotals(s, full).grand_total)).toBe(true)
  })
})
