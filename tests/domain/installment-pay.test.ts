import { beforeEach, describe, expect, it } from 'vitest'
import seed from '../../seed/bp-catalog.json'
import { OWNER, type Access } from '../../src/domain/acces/access'
import { clientSub } from '../../src/domain/acces/token'
import { addProducts, createCart, setGuestEmail } from '../../src/domain/cart'
import { loadSeed } from '../../src/domain/catalog'
import { nextInstallment, payInstallmentForTicket, planAmounts } from '../../src/domain/installment-pay'
import { planForOrder } from '../../src/domain/installment-plans'
import { setInstallmentsOnCart } from '../../src/domain/installments'
import { list } from '../../src/domain/journal'
import { placeOrder } from '../../src/domain/orders'
import { createMemoryStore, type Store } from '../../src/domain/store'

const now = new Date('2026-11-10T10:00:00Z')
const client = (email: string): Access => ({ kind: 'role', claim: { role: 'client', sub: clientSub(email) } })
const organiser: Access = { kind: 'role', claim: { role: 'organizator', sub: '-' } }

describe('„Plătește rata” pe biletul cumpărătorului', () => {
  let s: Store
  let barcode: string
  let order: string
  beforeEach(() => {
    s = createMemoryStore()
    loadSeed(s, seed)
    const cart = createCart(s, now)
    addProducts(s, cart.id, [{ sku: 'BEACHPLEASE_2027_GA', quantity: 1 }], now)
    setGuestEmail(s, cart.id, 'Rata@example.test', now)
    setInstallmentsOnCart(s, cart.id, 3, now)
    const placed = placeOrder(s, cart.id, now)
    if (!placed.ok) throw new Error('not placed')
    order = placed.value.order.order_number
    barcode = [...s.tickets.values()].find((t) => t.order_increment_id === order)!.barcode
  })

  it('the buyer pays the next instalment; what is paid and what is left add up to the total', () => {
    const before = planAmounts(planForOrder(s, order, now)!)
    const r = payInstallmentForTicket(s, client('rata@example.test'), barcode, now)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.value.paid_count).toBe(2)
    const after = planAmounts(r.value)
    expect(after.paid).toBeGreaterThan(before.paid)
    expect(after.paid + after.left).toBe(r.value.total_amount)
    expect(nextInstallment(r.value)?.installment_number).toBe(3)
    expect(list(s, { type: 'installment.paid' })).toHaveLength(1)
  })

  it('the owner may pay too', () => {
    expect(payInstallmentForTicket(s, OWNER, barcode, now).ok).toBe(true)
  })

  it('anyone else is refused and nothing changes: another buyer, an organiser session, no session', () => {
    const plan = JSON.stringify(s.installmentPlans.get(`PLAN-${order}`))
    for (const who of [client('altcineva@example.test'), organiser, { kind: 'role', claim: { role: 'client', sub: '-' } } as Access, null]) {
      expect(payInstallmentForTicket(s, who, barcode, now)).toMatchObject({ ok: false, errors: [{ code: 'NEAUTORIZAT' }] })
    }
    expect(JSON.stringify(s.installmentPlans.get(`PLAN-${order}`))).toBe(plan)
    expect(list(s, { type: 'installment.paid' })).toHaveLength(0)
  })

  it('the last instalment completes the plan, and then a further payment is refused', () => {
    const buyer = client('rata@example.test')
    expect(payInstallmentForTicket(s, buyer, barcode, now).ok).toBe(true)
    const last = payInstallmentForTicket(s, buyer, barcode, now)
    expect(last.ok).toBe(true)
    if (!last.ok) return
    expect(last.value.status).toBe('completed')
    expect(nextInstallment(last.value)).toBeNull()
    expect(planAmounts(last.value).left).toBe(0)
    expect(payInstallmentForTicket(s, buyer, barcode, now)).toMatchObject({ ok: false, errors: [{ code: 'PLAN_NOT_ACTIVE' }] })
    expect(s.installmentPlans.get(`PLAN-${order}`)!.paid_count).toBe(3)
  })

  it('a late instalment shows as overdue and is paid like any other', () => {
    const late = new Date('2027-03-01T10:00:00Z')
    const plan = planForOrder(s, order, late)!
    expect(nextInstallment(plan)?.status).toBe('overdue')
    const r = payInstallmentForTicket(s, client('rata@example.test'), barcode, late)
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.value.paid_count).toBe(2)
  })

  it('a ticket of an order paid in full, or a barcode that does not exist, has no plan to pay', () => {
    const cart = createCart(s, now)
    addProducts(s, cart.id, [{ sku: 'BEACHPLEASE_2027_GA', quantity: 1 }], now)
    setGuestEmail(s, cart.id, 'integral@example.test', now)
    const placed = placeOrder(s, cart.id, now)
    if (!placed.ok) throw new Error('not placed')
    const full = [...s.tickets.values()].find((t) => t.order_increment_id === placed.value.order.order_number)!.barcode
    expect(payInstallmentForTicket(s, client('integral@example.test'), full, now)).toMatchObject({ ok: false, errors: [{ code: 'PLAN_NOT_FOUND' }] })
    expect(payInstallmentForTicket(s, OWNER, 'NUEXISTA', now)).toMatchObject({ ok: false, errors: [{ code: 'PLAN_NOT_FOUND' }] })
  })
})
