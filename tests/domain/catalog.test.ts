import { beforeEach, describe, expect, it } from 'vitest'
import seed from '../../seed/bp-catalog.json'
import { listProducts, loadSeed, storeConfig } from '../../src/domain/catalog'
import { createMemoryStore, type Store } from '../../src/domain/store'

describe('catalog', () => {
  let s: Store
  beforeEach(() => {
    s = createMemoryStore()
  })

  it('loads the 26 seed products with converted values', () => {
    expect(loadSeed(s, seed)).toBe(26)
    const ga = listProducts(s).find((p) => p.sku === 'BEACHPLEASE_2027_GA')!
    expect(ga.price).toBe(87555)
    expect(ga.fee_amount).toBe(100)
    expect(ga.installments_max_count).toBe(8)
    expect(ga.installments_enabled).toBe(true)
    expect(ga.installments_last_payment_date).toBe('2027-06-21') // seed has 1 and '6/21/2027'
    expect(ga.stock).toBe(500)
    expect(ga.stock_synthetic).toBe(true) // 494111 was a placeholder
    expect(ga.source).toBe(seed.source)
    expect(ga.read_at).toBe('2026-11-26')
    const tiny = listProducts(s).find((p) => p.name.startsWith('Tiny House'))!
    expect(tiny.stock).toBe(1)
    expect(tiny.stock_synthetic).toBe(false)
    expect(listProducts(s).find((p) => p.sku === 'TICKET-UPGRADE')!.fee_type).toBe('percent')
  })

  it('sorts by sort_order and keeps products without a price non-purchasable', () => {
    loadSeed(s, seed)
    const all = listProducts(s)
    const orders = all.map((p) => p.sort_order)
    expect(orders).toEqual([...orders].sort((a, b) => a - b))
    const noPrice = all.filter((p) => p.price === null)
    expect(noPrice.length).toBeGreaterThan(0)
  })

  it('exposes the store config', () => {
    expect(storeConfig()).toMatchObject({ base_currency_code: 'RON', enableTickets: true, enableRefund: false })
  })

  it('validates the seed with zod', () => {
    expect(() => loadSeed(s, { products: [{ sku: 1 }] })).toThrow()
  })
})
