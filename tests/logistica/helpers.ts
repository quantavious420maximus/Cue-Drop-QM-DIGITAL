import { confirmRule, ingestDocument } from '../../src/domain/juridic/ingest'
import { patternExtractor } from '../../src/domain/juridic/pattern-extractor'
import { addSlot, addSupplier, addTransport } from '../../src/domain/logistica/program'
import type { Store } from '../../src/domain/store'
import { createSeededStore } from '../../src/twin/context'
import { buy } from '../recomandari/helpers'

export const NOW = new Date('2026-11-26T12:00:00Z')
export const DAY_SKU = 'TEST_DAY_8'
export const DAY = '2027-07-08'

export const CONTRACT_NAME = 'Contract furnizor sunet (invenție de test)'
export const CONTRACT_TEXT = [
  'Furnizorul livrează sistemul de sunet cu 10 zile înainte de începutul festivalului.',
  'Avansul se plătește în termen de 5 zile de la semnare.',
  'Raportul de montaj se predă până la 1 iulie 2027.',
  'Taxa de anulare este de 500 lei.',
].join('\n')

/** A seeded store with a small programme: two stages, three days, one clash-free layout. */
export function setup(): Store {
  const s = createSeededStore()
  addSupplier(s, { id: 'sup:sunet', name: 'Sonor Fictiv SRL', kind: 'tehnic' })
  addSupplier(s, { id: 'sup:bus', name: 'Autocare Fictive SRL', kind: 'transport' })
  const slots = [
    ['slot:a1', '2027-07-07T20:00', '2027-07-07T21:30', 'Scenă 1', 'Formația Ceasul Verde'],
    ['slot:a2', '2027-07-08T20:00', '2027-07-08T21:30', 'Scenă 1', 'Trupa Nisipul Cântă'],
    ['slot:a3', '2027-07-08T22:00', '2027-07-08T23:30', 'Scenă 1', 'Duo Fictiv Valurile'],
    ['slot:b1', '2027-07-08T21:00', '2027-07-08T22:30', 'Scenă 2', 'Colectivul Umbrela Roșie'],
    ['slot:a4', '2027-07-09T20:00', '2027-07-09T21:30', 'Scenă 1', 'Orchestra Pietrelor Vii'],
  ]
  for (const [id, starts_at, ends_at, stage, act] of slots) {
    const r = addSlot(s, { id, event: 'Program de test', day: starts_at.slice(0, 10), stage, act, starts_at, ends_at })
    if (!r.ok) throw new Error(r.errors[0].message)
  }
  addTransport(s, { id: 'tr:1', label: 'Autocar spre Scena Mare, seara 8 iulie', from: 'Gara de test', departs_at: '2027-07-08T18:30', serves_slot_id: 'slot:a2', supplier_id: 'sup:bus' })
  addTransport(s, { id: 'tr:2', label: 'Autocar de întoarcere, 8 iulie', from: 'Scenă 1', departs_at: '2027-07-08T23:45', serves_slot_id: 'slot:a2', supplier_id: 'sup:bus' })
  addTransport(s, { id: 'tr:3', label: 'Autocar spre scena din 9 iulie', from: 'Gara de test', departs_at: '2027-07-09T18:30', serves_slot_id: 'slot:a4', supplier_id: 'sup:bus' })
  return s
}

/** A one-day product for 8 July, then `n` buyers holding it. */
export function addDayTickets(s: Store, buyers: string[]): void {
  s.products.set(DAY_SKU, {
    product_id: 9001, sku: DAY_SKU, name: 'Bilet de o zi · 8 iulie · test', sort_order: 9001, ticket_group: 'tickets', price: 15000,
    fee_type: 'fixed', fee_amount: 0, stock: 50, stock_synthetic: true, nr_of_days: 1, special_from_date: null, special_to_date: null,
    access_right_date_start: DAY, access_right_date_end: DAY, installments_enabled: false, installments_max_count: null,
    installments_last_payment_date: null, source: 'test', read_at: NOW.toISOString(), store_code: 'program-test',
  })
  for (const email of buyers) buy(s, email, [{ sku: DAY_SKU, quantity: 1 }])
}

/** The invented supplier contract, ingested and confirmed. */
export async function addContract(s: Store): Promise<void> {
  const r = await ingestDocument(s, { name: CONTRACT_NAME, text: CONTRACT_TEXT, dataset: 'inventat' }, patternExtractor, NOW)
  if (!r.ok) throw new Error(r.errors[0].message)
  for (const rule of r.value.accepted) confirmRule(s, rule.id, 'test', NOW)
}
