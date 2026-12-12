import { beforeEach, describe, expect, it } from 'vitest'
import seed from '../../seed/bp-catalog.json'
import { addProducts, createCart, setGuestEmail } from '../../src/domain/cart'
import { loadSeed } from '../../src/domain/catalog'
import { placeOrder } from '../../src/domain/orders'
import { addBenefit, listBenefits } from '../../src/domain/spine/benefits'
import { getFan, upsertFan } from '../../src/domain/spine/fans'
import { activeRulesAt, addRule, listRules } from '../../src/domain/spine/rules'
import { createMemoryStore, type Store } from '../../src/domain/store'

const now = new Date('2026-12-01T10:00:00Z')
const base = {
  key: 'checkin.fee',
  statement: 'Taxa de check-in este 75 RON.',
  value: '75',
  valid_from: '2026-01-01',
  valid_to: null,
  document: 'Regulament demo',
  source_sentence: 'Procesarea check-in-ului costă 75 RON.',
  confirmed_by: 'jurist:demo',
}

describe('spine', () => {
  let s: Store
  beforeEach(() => {
    s = createMemoryStore()
    loadSeed(s, seed)
  })

  it('rules need a source sentence and respect validity dates', () => {
    expect(addRule(s, { ...base, source_sentence: '' })).toMatchObject({ ok: false, errors: [{ code: 'SOURCE_REQUIRED' }] })
    expect(addRule(s, { ...base, source_sentence: '   ' })).toMatchObject({ ok: false, errors: [{ code: 'SOURCE_REQUIRED' }] })
    expect(listRules(s)).toHaveLength(0)
    expect(addRule(s, base).ok).toBe(true)
    expect(activeRulesAt(s, 'checkin.fee', new Date('2026-06-01'))).toHaveLength(1)
    expect(activeRulesAt(s, 'checkin.fee', new Date('2025-06-01'))).toHaveLength(0)
    expect(activeRulesAt(s, 'other.key', new Date('2026-06-01'))).toHaveLength(0)
  })

  it('treats valid_to as the last valid day', () => {
    addRule(s, { ...base, key: 'k', valid_to: '2026-06-30' })
    expect(activeRulesAt(s, 'k', new Date('2026-06-30T23:00:00Z'))).toHaveLength(1)
    expect(activeRulesAt(s, 'k', new Date('2026-07-01T00:00:00Z'))).toHaveLength(0)
  })

  it('stores unconfirmed rules but never returns them as active', () => {
    addRule(s, { ...base, key: 'draft.rule', confirmed_by: null })
    expect(listRules(s)).toHaveLength(1)
    expect(activeRulesAt(s, 'draft.rule', new Date('2026-06-01'))).toHaveLength(0)
  })

  it('upserts fans by e-mail, case-insensitively', () => {
    const f = upsertFan(s, { email: 'Ana@Example.test', display_name: 'Ana' })
    const again = upsertFan(s, { email: 'ana@example.test', city: 'Cluj' })
    expect(again.id).toBe(f.id)
    expect(again).toMatchObject({ display_name: 'Ana', city: 'Cluj', email: 'ana@example.test' })
    expect(getFan(s, f.id)!.id).toBe(f.id)
    expect(getFan(s, 'ANA@example.test')!.id).toBe(f.id)
    expect(getFan(s, 'nobody@example.test')).toBeNull()
  })

  it('placing an order links the barcodes to the buyer profile', () => {
    const cart = createCart(s, now)
    addProducts(s, cart.id, [{ sku: 'BEACHPLEASE_2027_GA', quantity: 3 }], now)
    setGuestEmail(s, cart.id, 'ana@example.test', now)
    placeOrder(s, cart.id, now)
    placeOrder(s, cart.id, now) // retry must not duplicate barcodes
    const fan = getFan(s, 'ana@example.test')!
    expect(fan.ticket_barcodes).toHaveLength(3)
    expect(new Set(fan.ticket_barcodes).size).toBe(3)
    expect(fan.synthetic).toBe(true)
  })

  it('benefits can be filtered by kind and stock', () => {
    addBenefit(s, { name: 'Acces backstage', kind: 'backstage', stock: 0, value: null, conditions: null, example: true })
    expect(listBenefits(s, { inStockOnly: true })).toHaveLength(0)
    addBenefit(s, { name: 'Loc de camping', kind: 'camping', stock: 4, value: 40875, conditions: null, example: true })
    expect(listBenefits(s)).toHaveLength(2)
    expect(listBenefits(s, { inStockOnly: true })).toHaveLength(1)
    expect(listBenefits(s, { kind: 'backstage' })).toHaveLength(1)
    expect(listBenefits(s, { kind: 'backstage', inStockOnly: true })).toHaveLength(0)
  })
})
