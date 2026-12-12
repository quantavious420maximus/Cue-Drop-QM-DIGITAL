import { describe, expect, it } from 'vitest'
import { DEMO_BUYERS, seedDemoBuyers } from '../../src/domain/demo-seed'
import { plansForCustomer } from '../../src/domain/installment-plans'
import { list } from '../../src/domain/journal'
import type { Store } from '../../src/domain/store'
import { createSeededStore } from '../../src/twin/context'

const snapshot = (s: Store) => JSON.stringify({ o: [...s.orders.entries()], t: [...s.tickets.entries()], p: [...s.installmentPlans.entries()], j: s.journal.all().length })

describe('date demo', () => {
  it('trei cumpărători sintetici, șase bilete, un plan pe 8 rate', () => {
    const s = createSeededStore()
    expect(seedDemoBuyers(s)).toBe(3)
    const orders = [...s.orders.values()]
    expect(orders).toHaveLength(3)
    expect(orders.every((o) => o.email.endsWith('@example.test') && o.synthetic === true)).toBe(true)
    const [one, group, rates] = DEMO_BUYERS.map((b) => orders.find((o) => o.email === b.email)!)
    expect(one.items[0].quantity).toBe(1)
    expect(group.items[0].quantity).toBe(4)
    expect(group.coupon_owner).toBe('fan:demo')
    expect(rates.items[0].quantity).toBe(1)
    expect(s.tickets.size).toBe(6)
    expect([...s.tickets.values()].every((t) => t.synthetic === true)).toBe(true)
    expect(plansForCustomer(s, one.email, new Date('2026-11-26T00:00:00Z'))).toHaveLength(0)
    const [plan] = plansForCustomer(s, rates.email, new Date('2026-11-26T00:00:00Z'))
    expect(plan.installments_count).toBe(8)
    expect(plan.paid_count).toBe(1)
    expect(plan.total_amount).toBe(rates.totals.grand_total)
    expect([...s.tickets.values()].filter((t) => t.wristband_serial === 'DEMO-0001')).toHaveLength(1)
    expect(list(s, { type: 'order.placed' })).toHaveLength(3)
  })

  it('a doua rulare nu schimbă nimic', () => {
    const s = createSeededStore()
    seedDemoBuyers(s)
    const before = snapshot(s)
    expect(seedDemoBuyers(s)).toBe(0)
    expect(snapshot(s)).toBe(before)
  })

  it('fără catalog nu se întâmplă nimic', () => {
    const s = createSeededStore()
    for (const k of [...s.products.entries()].map(([key]) => key)) s.products.delete(k)
    expect(seedDemoBuyers(s)).toBe(0)
    expect(s.orders.size).toBe(0)
  })
})
