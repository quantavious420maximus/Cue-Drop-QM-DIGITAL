import { describe, expect, it } from 'vitest'
import { buyDemoTicket, demoTicketOf } from '../../src/domain/acces/demo-client'
import { DAY_PRODUCT_SKU } from '../../src/domain/logistica/seed'
import { getFan } from '../../src/domain/spine/fans'
import { createMemoryStore } from '../../src/domain/store'
import { fullStore, NOW } from '../integration/helpers'

describe('/demo/client: un cumpărător nou pentru fiecare vizitator', () => {
  it('cumpărătorul e sintetic, pe example.test, și are biletul de o zi din 8 iulie', () => {
    const s = fullStore()
    const r = buyDemoTicket(s, NOW)
    if (!r.ok) throw new Error(r.errors[0].message)
    expect(r.value.buyer.email).toMatch(/^[a-z]+\.[a-z]+\.\d+@example\.test$/)
    const ticket = s.tickets.get(r.value.barcode)
    expect(ticket).toMatchObject({ customer_email: r.value.buyer.email, mapping_name: DAY_PRODUCT_SKU, synthetic: true })
    expect(s.products.get(DAY_PRODUCT_SKU)?.access_right_date_start).toBe('2027-07-08')
    expect(getFan(s, r.value.buyer.email)).toMatchObject({ display_name: r.value.buyer.name, synthetic: true })
    expect(s.orders.get(r.value.order_number)?.synthetic).toBe(true)
    expect(demoTicketOf(s, r.value.buyer.email)).toBe(r.value.barcode)
  })

  it('mulți vizitatori deodată primesc fiecare altul: nume, adrese, bilete și profiluri diferite', () => {
    const s = fullStore()
    const stock = s.products.get(DAY_PRODUCT_SKU)?.stock as number
    const results = Array.from({ length: 40 }, () => buyDemoTicket(s, NOW))
    const ok = results.flatMap((r) => (r.ok ? [r.value] : []))
    expect(ok).toHaveLength(40)
    expect(new Set(ok.map((o) => o.buyer.email)).size).toBe(40)
    expect(new Set(ok.map((o) => o.barcode)).size).toBe(40)
    expect(new Set(ok.map((o) => o.buyer.name)).size).toBeGreaterThan(20) // numele pot semăna, adresele nu
    expect(s.products.get(DAY_PRODUCT_SKU)?.stock).toBe(stock - 40)
    for (const o of ok) expect([...s.tickets.values()].filter((t) => t.customer_email === o.buyer.email)).toHaveLength(1)
  })

  it('fără produsul de o zi sau cu stocul epuizat dă o eroare în română, nu o excepție', () => {
    const empty = createMemoryStore()
    expect(buyDemoTicket(empty, NOW)).toMatchObject({ ok: false, errors: [{ code: 'NO_DAY_TICKET' }] })
    const s = fullStore()
    const p = s.products.get(DAY_PRODUCT_SKU)
    if (!p) throw new Error('seed')
    s.products.set(p.sku, { ...p, stock: 0 })
    const r = buyDemoTicket(s, NOW)
    expect(r.ok).toBe(false)
  })
})
