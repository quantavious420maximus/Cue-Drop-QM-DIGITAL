import { beforeEach, describe, expect, it } from 'vitest'
import seed from '../../seed/bp-catalog.json'
import { addProducts, applyCoupon, cartTotals, createCart, setGuestEmail } from '../../src/domain/cart'
import { loadSeed } from '../../src/domain/catalog'
import { DEMO_COUPONS, discountFor, type CouponDef } from '../../src/domain/coupons'
import { createSeededStore } from '../../src/domain/demo-data'
import { installmentOptions } from '../../src/domain/installments'
import { placeOrder } from '../../src/domain/orders'
import { createMemoryStore, type Store } from '../../src/domain/store'
import { ticketsOf } from '../../src/domain/bani/revenue'

const GA = 'BEACHPLEASE_2027_GA'
const now = new Date('2026-12-01T10:00:00Z')

function cartWith(s: Store, quantity = 2) {
  const c = createCart(s, now)
  addProducts(s, c.id, [{ sku: GA, quantity }], now)
  setGuestEmail(s, c.id, 'cumparator@example.test', now)
  return c
}

describe('coupons', () => {
  let s: Store
  beforeEach(() => {
    s = createSeededStore(createMemoryStore(), now)
  })

  it('a percent code takes its share off the subtotal and leaves the booking fee alone', () => {
    const c = cartWith(s)
    const before = cartTotals(s, s.carts.get(c.id)!)
    expect(before.discount).toBe(0)
    expect(applyCoupon(s, c.id, 'scena20', now).ok).toBe(true)
    const after = cartTotals(s, s.carts.get(c.id)!)
    expect(after.discount).toBe(Math.round(before.subtotal * 0.2))
    expect(after.booking_fee).toBe(before.booking_fee)
    expect(after.grand_total).toBe(before.grand_total - after.discount)
  })

  it('a fixed code takes a fixed amount off', () => {
    const c = cartWith(s)
    const before = cartTotals(s, s.carts.get(c.id)!)
    applyCoupon(s, c.id, 'BONUS50', now)
    const after = cartTotals(s, s.carts.get(c.id)!)
    expect(after.discount).toBe(5000)
    expect(after.grand_total).toBe(before.grand_total - 5000)
  })

  it('never takes the total below the fees: the discount stops at the subtotal', () => {
    const big: CouponDef = { code: 'BIG', kind: 'fixed', value: 99_999_999, expires: '2027-12-31', usage_limit: null, listed: false }
    expect(discountFor(big, 1234)).toBe(1234)
    expect(discountFor({ ...big, kind: 'percent', value: 150 }, 1000)).toBe(1000)
    expect(discountFor({ ...big, value: -5 }, 1000)).toBe(0)
  })

  it('an unknown code is refused and the cart does not change', () => {
    const c = cartWith(s)
    const before = JSON.stringify(s.carts.get(c.id))
    const r = applyCoupon(s, c.id, 'NUEXISTA', now)
    expect(r).toMatchObject({ ok: false, errors: [{ code: 'COUPON_NOT_FOUND', message: 'Codul NUEXISTA nu există.' }] })
    expect(JSON.stringify(s.carts.get(c.id))).toBe(before)
  })

  it('an expired code is refused with its own message and nothing changes', () => {
    const c = cartWith(s)
    const before = JSON.stringify(s.carts.get(c.id))
    const r = applyCoupon(s, c.id, 'VARA25', now)
    expect(r).toMatchObject({ ok: false, errors: [{ code: 'COUPON_EXPIRED', message: 'Codul VARA25 a expirat.' }] })
    expect(JSON.stringify(s.carts.get(c.id))).toBe(before)
  })

  it('a code works through its expiry day and not after it', () => {
    const lastDay = DEMO_COUPONS.find((d) => d.code === 'ANDRU27')!.expires
    const c = cartWith(s)
    expect(applyCoupon(s, c.id, 'ANDRU27', new Date(`${lastDay}T23:59:00Z`)).ok).toBe(true)
    const d = cartWith(s)
    expect(applyCoupon(s, d.id, 'ANDRU27', new Date(`${lastDay}T23:59:59Z`)).ok).toBe(true)
    const next = new Date(`${lastDay}T00:00:00Z`)
    next.setUTCDate(next.getUTCDate() + 1)
    expect(applyCoupon(s, cartWith(s).id, 'ANDRU27', next)).toMatchObject({ ok: false, errors: [{ code: 'COUPON_EXPIRED' }] })
  })

  it('one coupon per order: a second valid code replaces the first', () => {
    const c = cartWith(s)
    applyCoupon(s, c.id, 'ANDRU27', now)
    applyCoupon(s, c.id, 'BONUS50', now)
    expect(s.carts.get(c.id)!.applied_coupons).toEqual(['BONUS50'])
    expect(cartTotals(s, s.carts.get(c.id)!).discount).toBe(5000)
    // the same code twice is still one
    applyCoupon(s, c.id, 'bonus50', now)
    expect(s.carts.get(c.id)!.applied_coupons).toEqual(['BONUS50'])
  })

  it('a bad second code does not take the first one away', () => {
    const c = cartWith(s)
    applyCoupon(s, c.id, 'ANDRU27', now)
    expect(applyCoupon(s, c.id, 'VARA25', now).ok).toBe(false)
    expect(s.carts.get(c.id)!.applied_coupons).toEqual(['ANDRU27'])
  })

  it('a usage limit counts orders and refuses the next one', () => {
    const limit = DEMO_COUPONS.find((d) => d.code === 'SCENA20')!.usage_limit!
    for (let i = 0; i < limit; i++) {
      const c = cartWith(s, 1)
      expect(applyCoupon(s, c.id, 'SCENA20', now).ok).toBe(true)
      expect(placeOrder(s, c.id, now).ok).toBe(true)
    }
    const late = cartWith(s, 1)
    expect(applyCoupon(s, late.id, 'SCENA20', now)).toMatchObject({ ok: false, errors: [{ code: 'COUPON_EXHAUSTED' }] })
    expect(s.carts.get(late.id)!.applied_coupons).toEqual([])
  })

  it('an order carries the reduced total, the discount and the code; revenue reads the reduced total', () => {
    const c = cartWith(s)
    applyCoupon(s, c.id, 'SCENA20', now)
    const expected = cartTotals(s, s.carts.get(c.id)!)
    const placed = placeOrder(s, c.id, now)
    if (!placed.ok) throw new Error('not placed')
    const { order } = placed.value
    expect(order.totals).toEqual(expected)
    expect(order.totals.discount).toBeGreaterThan(0)
    expect(order.coupon_code).toBe('SCENA20')
    expect(ticketsOf(s).total).toBe([...s.orders.values()].reduce((n, o) => n + o.totals.grand_total, 0))
    expect(ticketsOf(s).total).toBe(expected.grand_total)
  })

  it('a coupon that expires between the cart and the payment is refused when the order is placed', () => {
    const c = cartWith(s)
    applyCoupon(s, c.id, 'ANDRU27', now)
    const later = new Date('2028-01-02T10:00:00Z')
    expect(placeOrder(s, c.id, later)).toMatchObject({ ok: false, errors: [{ code: 'COUPON_EXPIRED' }] })
    expect(s.orders.size).toBe(0)
    expect(s.carts.get(c.id)!.locked).toBe(false)
  })

  it('instalments are cut from the reduced total', () => {
    const c = cartWith(s)
    const plain = installmentOptions(s, s.carts.get(c.id)!, now).options[0]
    applyCoupon(s, c.id, 'SCENA20', now)
    const reduced = installmentOptions(s, s.carts.get(c.id)!, now).options[0]
    const total = cartTotals(s, s.carts.get(c.id)!).grand_total
    expect(reduced.schedule.reduce((n, x) => n + x.amount, 0)).toBe(total)
    expect(reduced.schedule.reduce((n, x) => n + x.amount, 0)).toBeLessThan(plain.schedule.reduce((n, x) => n + x.amount, 0))
  })

  it('a seeded store has every demo code registered', () => {
    for (const d of DEMO_COUPONS) expect(s.coupons.has(d.code)).toBe(true)
    const plain = createMemoryStore()
    loadSeed(plain, seed)
    // a store that never saw the seed still knows the demo codes by their definition
    const c = cartWith(plain)
    expect(applyCoupon(plain, c.id, 'BONUS50', now).ok).toBe(true)
  })
})
