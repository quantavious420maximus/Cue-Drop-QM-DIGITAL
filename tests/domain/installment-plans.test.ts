import { beforeEach, describe, expect, it } from 'vitest'
import seed from '../../seed/bp-catalog.json'
import { addProducts, createCart, setGuestEmail } from '../../src/domain/cart'
import { loadSeed } from '../../src/domain/catalog'
import { payInstallmentNow, plansForCustomer } from '../../src/domain/installment-plans'
import { setInstallmentsOnCart } from '../../src/domain/installments'
import { list } from '../../src/domain/journal'
import { placeOrder } from '../../src/domain/orders'
import { createMemoryStore, type Store } from '../../src/domain/store'

const now = new Date('2026-11-10T10:00:00Z')

describe('planuri de rate', () => {
  let s: Store
  let cartId: string
  beforeEach(() => {
    s = createMemoryStore()
    loadSeed(s, seed)
    const cart = createCart(s, now)
    cartId = cart.id
    addProducts(s, cartId, [{ sku: 'BEACHPLEASE_2027_GA', quantity: 1 }], now)
    setGuestEmail(s, cartId, 'rata@example.test', now)
  })

  it('setInstallmentsOnCart acceptă doar un număr oferit', () => {
    const bad = setInstallmentsOnCart(s, cartId, 9, now)
    expect(bad.ok).toBe(false)
    if (!bad.ok) expect(bad.errors[0].code).toBe('INSTALLMENTS_NOT_AVAILABLE')
    expect(setInstallmentsOnCart(s, cartId, 2.5, now).ok).toBe(false)
    expect(setInstallmentsOnCart(s, 'nu-exista', 4, now).ok).toBe(false)
    const ok = setInstallmentsOnCart(s, cartId, 4, now)
    expect(ok.ok).toBe(true)
    if (ok.ok) {
      expect(ok.value.schedule).toHaveLength(4)
      expect(ok.value.first_installment_amount).toBe(ok.value.schedule[0].amount)
    }
    expect(s.carts.get(cartId)?.installments_count).toBe(4)
  })

  it('comanda pe rate creează un plan cu prima rată plătită și suma egală cu totalul', () => {
    setInstallmentsOnCart(s, cartId, 8, now)
    const r = placeOrder(s, cartId, now)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    const [plan] = plansForCustomer(s, 'rata@example.test', now)
    expect(plan.order_increment_id).toBe(r.value.order.order_number)
    expect(plan.installments_count).toBe(8)
    expect(plan.paid_count).toBe(1)
    expect(plan.status).toBe('active')
    expect(plan.payments.map((p) => p.status)).toEqual(['paid', 'due', 'due', 'due', 'due', 'due', 'due', 'due'])
    expect(plan.payments[0].paid_at).toBe(now.toISOString())
    expect(plan.payments.reduce((n, p) => n + p.amount, 0)).toBe(r.value.order.totals.grand_total)
    expect(plan.total_amount).toBe(r.value.order.totals.grand_total)
  })

  it('o comandă fără rate nu are plan', () => {
    placeOrder(s, cartId, now)
    expect(plansForCustomer(s, 'rata@example.test', now)).toHaveLength(0)
  })

  it('o rată trecută de scadență apare restantă la citire', () => {
    setInstallmentsOnCart(s, cartId, 4, now)
    placeOrder(s, cartId, now)
    const later = new Date('2027-01-01T00:00:00Z')
    const statuses = plansForCustomer(s, 'rata@example.test', later)[0].payments.map((p) => p.status)
    expect(statuses).toEqual(['paid', 'overdue', 'due', 'due'])
  })

  it('payInstallmentNow avansează paid_count până la închiderea planului', () => {
    setInstallmentsOnCart(s, cartId, 2, now)
    placeOrder(s, cartId, now)
    const planId = plansForCustomer(s, 'rata@example.test', now)[0].plan_id
    const r = payInstallmentNow(s, planId, new Date('2026-11-20T10:00:00Z'))
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.value.paid_count).toBe(2)
      expect(r.value.status).toBe('completed')
    }
    expect(list(s, { type: 'installment.paid' })).toHaveLength(1)
    const again = payInstallmentNow(s, planId, now)
    expect(again.ok).toBe(false)
    if (!again.ok) expect(again.errors[0].code).toBe('PLAN_NOT_ACTIVE')
  })

  it('plan necunoscut dă eroare, nu excepție', () => {
    const r = payInstallmentNow(s, 'nu-exista', now)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.errors[0].code).toBe('PLAN_NOT_FOUND')
  })
})
