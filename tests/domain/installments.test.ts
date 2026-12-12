import { beforeEach, describe, expect, it } from 'vitest'
import seed from '../../seed/bp-catalog.json'
import { addProducts, createCart } from '../../src/domain/cart'
import { loadSeed } from '../../src/domain/catalog'
import { installmentOptions } from '../../src/domain/installments'
import { createMemoryStore, type Store } from '../../src/domain/store'
import { wristbandTransactions } from '../../src/domain/wristband'
import type { Cart } from '../../src/domain/types'

const now = new Date('2026-11-01T00:00:00Z')

describe('installments and wristband', () => {
  let s: Store
  let gaCart: Cart
  let campingCart: Cart
  beforeEach(() => {
    s = createMemoryStore()
    loadSeed(s, seed)
    gaCart = createCart(s, now)
    addProducts(s, gaCart.id, [{ sku: 'BEACHPLEASE_2027_GA', quantity: 1 }], now)
    campingCart = createCart(s, now)
    addProducts(s, campingCart.id, [{ sku: 'BEACHPLEASE_2027_CMP_CAMPING_PLACE', quantity: 1 }], now)
    gaCart = s.carts.get(gaCart.id)!
    campingCart = s.carts.get(campingCart.id)!
  })

  it('offers monthly instalments that end before the last payment date', () => {
    const o = installmentOptions(s, gaCart, now) // 975.55 total; 8th instalment due 2027-06-01, before 2027-06-21
    expect(o.available).toBe(true)
    expect(o.max_installments).toBe(8)
    const eight = o.options.find((x) => x.count === 8)!
    expect(eight.schedule.reduce((a, x) => a + x.amount, 0)).toBe(97555) // nothing lost to rounding
    expect(eight.schedule[0].due_date).toBe('2026-11-01')
    expect(eight.schedule[7].due_date).toBe('2027-06-01')
    expect(eight.schedule[0].amount).toBe(12197) // 97555 = 8 x 12194 + 3
    expect(eight.schedule[1].amount).toBe(12194)
    expect(eight.installment_amount).toBe(12194)
    expect(eight.schedule.map((x) => x.installment_number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    expect(o.options.map((x) => x.count)).toEqual([2, 3, 4, 5, 6, 7, 8])
  })

  it('drops options that would end after the last payment date', () => {
    const o = installmentOptions(s, gaCart, new Date('2026-12-01T00:00:00Z')) // 8th would be 2027-07-01
    expect(o.options.some((x) => x.count === 8)).toBe(false)
    expect(o.options.some((x) => x.count === 7)).toBe(true)
  })

  it('clamps month ends instead of overflowing', () => {
    const o = installmentOptions(s, gaCart, new Date('2026-12-31T00:00:00Z'))
    const three = o.options.find((x) => x.count === 3)!
    expect(three.schedule.map((x) => x.due_date)).toEqual(['2026-12-31', '2027-01-31', '2027-02-28'])
  })

  it('is unavailable when any item has no instalments, or the cart is empty', () => {
    expect(installmentOptions(s, campingCart, now).available).toBe(false)
    expect(installmentOptions(s, campingCart, now).options).toEqual([])
    const mixed = createCart(s, now)
    addProducts(s, mixed.id, [{ sku: 'BEACHPLEASE_2027_GA', quantity: 1 }, { sku: 'BEACHPLEASE_2027_CMP_CAMPING_PLACE', quantity: 1 }], now)
    expect(installmentOptions(s, s.carts.get(mixed.id)!, now).available).toBe(false)
    expect(installmentOptions(s, createCart(s, now), now).available).toBe(false)
  })

  it('serves the wristband fixture for DEMO-0001 only', () => {
    expect(wristbandTransactions(s, 'DEMO-0001').length).toBeGreaterThan(3)
    expect(wristbandTransactions(s, 'UNKNOWN')).toEqual([])
    const actions = new Set(wristbandTransactions(s, 'DEMO-0001').map((t) => t.action))
    expect(actions).toEqual(new Set(['topup', 'purchase', 'refund']))
  })
})
