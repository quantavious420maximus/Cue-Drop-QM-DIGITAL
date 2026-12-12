import { describe, expect, it } from 'vitest'
import { seedClipuri } from '../../src/domain/clipuri/seed'
import { detectConflicts } from '../../src/domain/juridic/conflicts'
import { previewMove } from '../../src/domain/logistica/move'
import { seedLogistica, CONTRACT_NAME, DAY_PRODUCT_SKU, MOVABLE_SLOT, PROGRAMME_STORE, SLOTS } from '../../src/domain/logistica/seed'
import { createSeededStore } from '../../src/twin/context'
import { NOW } from './helpers'

function seeded() {
  const s = createSeededStore()
  seedClipuri(s)
  seedLogistica(s, NOW)
  return s
}

describe('Program de test', () => {
  it('trei zile, patru scene, patru furnizori, șase transporturi', () => {
    const s = seeded()
    expect(s.slots.size).toBe(SLOTS.length)
    expect(new Set([...s.slots.values()].map((x) => x.day))).toEqual(new Set(['2027-07-07', '2027-07-08', '2027-07-09']))
    expect(new Set([...s.slots.values()].map((x) => x.stage))).toEqual(new Set(['Scenă 1', 'Scenă 2', 'Scenă 3', 'Scenă 4']))
    expect(s.suppliers.size).toBe(4)
    expect(s.transports.size).toBe(6)
    expect([...s.slots.values()].every((x) => x.event === 'Program de test')).toBe(true)
  })

  it('contractul inventat trece prin Juridic și dă cel puțin cinci sarcini', () => {
    const s = seeded()
    const doc = [...s.documents.values()].find((d) => d.name === CONTRACT_NAME)!
    expect(doc.name.startsWith('Contract')).toBe(true)
    expect(doc.dataset).toBe('inventat')
    const rules = [...s.rules.values()].filter((r) => r.document === CONTRACT_NAME)
    expect(rules.length).toBeGreaterThan(5)
    expect(rules.every((r) => r.confirmed_by === 'seed')).toBe(true)
    const fromContract = [...s.tasks.values()].filter((t) => t.source.rule_id)
    expect(fromContract.length).toBeGreaterThanOrEqual(5)
  })

  it('biletul de o zi e sintetic, în stoc, și are cinci cumpărători', () => {
    const s = seeded()
    const p = s.products.get(DAY_PRODUCT_SKU)!
    expect(p).toMatchObject({ name: 'Bilet de o zi · 8 iulie · demo', nr_of_days: 1, stock_synthetic: true, store_code: PROGRAMME_STORE })
    expect(p.stock).toBeGreaterThan(0)
    const tickets = [...s.tickets.values()].filter((t) => t.mapping_name === DAY_PRODUCT_SKU)
    expect(tickets).toHaveLength(5)
    expect(tickets.every((t) => t.synthetic && t.customer_email.endsWith('@example.test'))).toBe(true)
  })

  it('mutarea capului de afiș din 8 iulie atinge 2 transporturi, 3 sarcini și 5 bilete', () => {
    const s = seeded()
    const r = previewMove(s, MOVABLE_SLOT, '2027-07-08T22:00')
    if (!r.ok) throw new Error(r.errors[0].message)
    expect(r.value.transports).toHaveLength(2)
    expect(r.value.tasks).toHaveLength(3)
    expect(r.value.day_tickets).toBe(5)
    expect(r.value.materials).toHaveLength(1)
  })

  it('nu adaugă contradicții false în Juridic', () => {
    const s = seeded()
    expect(detectConflicts(s, { dataset: 'inventat' })).toHaveLength(4)
  })

  it('a doua rulare nu schimbă nimic', () => {
    const s = seeded()
    const counts = () => [s.slots.size, s.suppliers.size, s.transports.size, s.tasks.size, s.documents.size, s.rules.size, s.orders.size, s.tickets.size, s.products.size, s.journal.all().length, s.campaigns.get('campaign:beach-please-2027-clipuri')?.materials.length]
    const before = counts()
    seedLogistica(s, new Date('2026-12-01T12:00:00Z'))
    expect(counts()).toEqual(before)
  })
})
