import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { addProducts, createCart, setGuestEmail } from '../cart'
import { updateCampaignRules } from '../clipuri/campaign'
import { SEED_CAMPAIGN_ID } from '../clipuri/seed'
import { confirmRule, ingestCandidates } from '../juridic/ingest'
import { extractCandidates } from '../juridic/pattern-extractor'
import { placeOrder } from '../orders'
import { upsertFan } from '../spine/fans'
import type { Store } from '../store'
import { addSlot, addSupplier, addTransport } from './program'
import { shiftLocal } from './time'
import { tasksFromContracts } from './tasks'
import type { Slot, Supplier, Task, Transport } from './types'

export const PROGRAMME_LABEL = 'Program de test'
export const DAY_PRODUCT_SKU = 'PROGRAM_TEST_BILET_ZI_0708'
export const PROGRAMME_STORE = 'program-test'
export const CONTRACT_NAME = 'Contract furnizare tehnică · Sonor Fictiv SRL (inventat)'
export const MOVABLE_SLOT = 'slot:2027-07-08-mare-nisip'
export const MOVABLE_MATERIAL = 'Interviu cu Trupa Nisipul Cântă (exemplu)'

/** The stages of the test programme are the first four work points of the structure: the main stage and three more. */
export const MARE = 'Scenă 1'
export const MICA = 'Scenă 2'
export const SCENA_3 = 'Scenă 3'
export const SCENA_4 = 'Scenă 4'

const slot = (id: string, stage: string, act: string, starts_at: string, ends_at: string): Slot => ({ id: `slot:${id}`, event: PROGRAMME_LABEL, day: starts_at.slice(0, 10), stage, act, starts_at, ends_at })

/** Three invented days, four stages. The act names are made up and stand for no real artist. */
export const SLOTS: Slot[] = [
  slot('2027-07-07-mare-ceas', MARE, 'Formația Ceasul Verde', '2027-07-07T19:00', '2027-07-07T20:15'),
  slot('2027-07-07-mica-umbrela', MICA, 'Duo Umbrela Roșie', '2027-07-07T20:00', '2027-07-07T21:00'),
  slot('2027-07-07-mare-orchestra', MARE, 'Orchestra Pietrelor Vii', '2027-07-07T21:00', '2027-07-07T22:30'),
  slot('2027-07-08-mare-ceata', MARE, 'Colectivul Dealul cu Ceață', '2027-07-08T19:00', '2027-07-08T20:15'),
  slot('2027-07-08-mica-valuri', SCENA_3, 'Valurile de Hârtie', '2027-07-08T20:30', '2027-07-08T21:45'),
  slot('2027-07-08-mare-nisip', MARE, 'Trupa Nisipul Cântă', '2027-07-08T21:30', '2027-07-08T23:00'),
  slot('2027-07-09-mare-fanfara', MARE, 'Fanfara Lunii Plate', '2027-07-09T19:30', '2027-07-09T20:45'),
  slot('2027-07-09-mica-patratel', SCENA_4, 'Selectorul Pătrățel', '2027-07-09T21:00', '2027-07-09T22:15'),
  slot('2027-07-09-mare-vulpea', MARE, 'Cvartetul Vulpea Albastră', '2027-07-09T22:00', '2027-07-09T23:30'),
]

export const SUPPLIERS: Supplier[] = [
  { id: 'supplier:autocare', name: 'Autocare Fictive SRL', kind: 'transport' },
  { id: 'supplier:sonor', name: 'Sonor Fictiv SRL', kind: 'tehnic' },
  { id: 'supplier:gustari', name: 'Gustări Inventate SRL', kind: 'catering' },
  { id: 'supplier:paza', name: 'Pază Imaginară SRL', kind: 'securitate' },
]

const transport = (id: string, label: string, from: string, departs_at: string, serves: string): Transport => ({ id: `transport:${id}`, label, from, departs_at, serves_slot_id: `slot:${serves}`, supplier_id: 'supplier:autocare' })

export const TRANSPORTS: Transport[] = [
  transport('07-tur', 'Autocar spre Orchestra Pietrelor Vii', 'Gara de test', '2027-07-07T20:15', '2027-07-07-mare-orchestra'),
  transport('07-retur', 'Autocar de întoarcere, seara de 7 iulie', MARE, '2027-07-07T22:45', '2027-07-07-mare-orchestra'),
  transport('08-tur', 'Autocar spre Trupa Nisipul Cântă', 'Gara de test', '2027-07-08T20:30', MOVABLE_SLOT.replace('slot:', '')),
  transport('08-retur', 'Autocar de întoarcere, seara de 8 iulie', MARE, '2027-07-08T23:15', MOVABLE_SLOT.replace('slot:', '')),
  transport('09-tur', 'Autocar spre Cvartetul Vulpea Albastră', 'Gara de test', '2027-07-09T21:00', '2027-07-09-mare-vulpea'),
  transport('09-retur', 'Autocar de întoarcere, seara de 9 iulie', MARE, '2027-07-09T23:45', '2027-07-09-mare-vulpea'),
]

const BUYERS = [
  { name: 'Cezar Albu', email: 'cezar.albu@example.test' },
  { name: 'Dana Preda', email: 'dana.preda@example.test' },
  { name: 'Emil Rusu', email: 'emil.rusu@example.test' },
  { name: 'Flavia Nistor', email: 'flavia.nistor@example.test' },
  { name: 'Gabi Tudose', email: 'gabi.tudose@example.test' },
]
const BOUGHT_AT = new Date('2026-11-10T10:00:00Z')

/** Tasks that hang on one act: three for the headliner of 8 July, so the move shows a real chain. */
function slotTasks(): Task[] {
  const headliner = SLOTS.find((s) => s.id === MOVABLE_SLOT) as Slot
  const make = (n: number, title: string, owner: string, minutesBefore: number): Task => ({
    id: `task:${headliner.id}:${n}`,
    title,
    owner,
    due_at: shiftLocal(headliner.starts_at, -minutesBefore),
    source: { slot_id: headliner.id },
    status: 'de_facut',
  })
  return [
    make(1, `Probă de sunet pentru ${headliner.act}`, 'Sonor Fictiv SRL', 270),
    make(2, `Primirea și cazarea trupei ${headliner.act}`, 'Artist liaison și backstage', 600),
    make(3, `Pregătirea camerei de backstage și a cinei pentru ${headliner.act}`, 'Gustări Inventate SRL', 120),
  ]
}

function seedDayTickets(store: Store): void {
  if (!store.products.has(DAY_PRODUCT_SKU)) {
    store.products.set(DAY_PRODUCT_SKU, {
      product_id: 9001,
      sku: DAY_PRODUCT_SKU,
      name: 'Bilet de o zi · 8 iulie · demo',
      sort_order: 9001,
      ticket_group: 'tickets',
      price: 12000,
      fee_type: 'fixed',
      fee_amount: 0,
      stock: 100,
      stock_synthetic: true,
      nr_of_days: 1,
      special_from_date: null,
      special_to_date: null,
      access_right_date_start: '2027-07-08',
      access_right_date_end: '2027-07-08',
      installments_enabled: false,
      installments_max_count: null,
      installments_last_payment_date: null,
      source: `${PROGRAMME_LABEL} (inventat)`,
      read_at: BOUGHT_AT.toISOString(),
      store_code: PROGRAMME_STORE,
    })
  }
  for (const b of BUYERS) {
    if ([...store.orders.values()].some((o) => o.email === b.email)) continue
    const cart = createCart(store, BOUGHT_AT)
    if (!addProducts(store, cart.id, [{ sku: DAY_PRODUCT_SKU, quantity: 1 }], BOUGHT_AT).ok) continue
    if (!setGuestEmail(store, cart.id, b.email, BOUGHT_AT).ok) continue
    if (placeOrder(store, cart.id, BOUGHT_AT).ok) upsertFan(store, { email: b.email, display_name: b.name })
  }
}

/** Tags one material of the demo campaign with the headliner's slot, so a move lists it. */
function tagCampaignMaterial(store: Store): void {
  const campaign = store.campaigns.get(SEED_CAMPAIGN_ID)
  if (!campaign) return
  if (!campaign.materials.some((m) => m.title === MOVABLE_MATERIAL)) {
    const materials = [...campaign.materials.map(({ id, ...m }) => (void id, m)), { title: MOVABLE_MATERIAL, url: 'https://example.test/materiale/interviu-nisip', kind: 'interviu' as const, slot_id: MOVABLE_SLOT }]
    updateCampaignRules(store, campaign.id, { materials }, new Date('2026-11-26T09:00:00Z'))
  }
  tagSeedClips(store)
}

/** Invented: some of the seeded clips were cut from that interview, so the artist's page has something to count. Every fifth clip, in id order. */
function tagSeedClips(store: Store): void {
  const material = store.campaigns.get(SEED_CAMPAIGN_ID)?.materials.find((m) => m.title === MOVABLE_MATERIAL)
  if (!material || [...store.clips.values()].some((c) => c.material_id)) return
  const clips = [...store.clips.values()].filter((c) => c.campaign_id === SEED_CAMPAIGN_ID).sort((a, b) => a.id.localeCompare(b.id))
  clips.forEach((c, i) => {
    if (i % 5 === 0) store.clips.set(c.id, { ...c, material_id: material.id })
  })
}

/** What an organiser can give a fan whose concert changed: examples with an invented stock, said so on screen. */
export const COMPENSATION_PREFIX = 'benefit:program:'
const COMPENSATION: { id: string; name: string; kind: 'upgrade' | 'credit'; value: number }[] = [
  { id: `${COMPENSATION_PREFIX}upgrade`, name: 'Upgrade de bilet (compensație pentru schimbarea programului)', kind: 'upgrade', value: 5000 },
  { id: `${COMPENSATION_PREFIX}credit`, name: 'Credit pe brățară (compensație pentru schimbarea programului)', kind: 'credit', value: 3000 },
]

function seedCompensation(store: Store): void {
  for (const b of COMPENSATION) {
    if (store.benefits.has(b.id)) continue
    store.benefits.set(b.id, { id: b.id, name: b.name, kind: b.kind, stock: 60, value: b.value, conditions: 'Exemplu: nu este oferit de organizatori. Stoc și valoare inventate.', example: true, store_code: PROGRAMME_STORE })
  }
}

/**
 * The programme „Program de test”: three invented days, four suppliers, six transports, one invented supplier contract
 * read through Juridic, one one-day ticket and five invented buyers. Idempotent. Everything is synthetic and says so.
 */
export function seedLogistica(store: Store, now: Date): void {
  for (const s of SLOTS) if (!store.slots.has(s.id)) addSlot(store, s)
  for (const s of SUPPLIERS) if (!store.suppliers.has(s.id)) addSupplier(store, s)
  for (const t of TRANSPORTS) if (!store.transports.has(t.id)) addTransport(store, t)
  for (const t of slotTasks()) if (!store.tasks.has(t.id)) store.tasks.set(t.id, t)

  if (![...store.documents.values()].some((d) => d.name === CONTRACT_NAME)) {
    const text = readFileSync(join(process.cwd(), 'seed', 'docs', 'contract-furnizor-sunet.txt'), 'utf8')
    const r = ingestCandidates(store, { name: CONTRACT_NAME, text, dataset: 'inventat' }, extractCandidates(text), now)
    if (!r.ok) throw new Error(`Seed Logistică: ${r.errors[0].message}`)
    for (const rule of r.value.accepted) confirmRule(store, rule.id, 'seed', now)
  }
  tasksFromContracts(store, now)
  seedDayTickets(store)
  seedCompensation(store)
  tagCampaignMaterial(store)
}
