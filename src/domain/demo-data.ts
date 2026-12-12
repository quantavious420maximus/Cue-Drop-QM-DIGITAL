import seed from '../../seed/bp-catalog.json'
import { registerCoupon } from './cart'
import { DEMO_COUPONS, DEMO_PROMO_OWNER } from './coupons'
import { loadSeed } from './catalog'
import { seedClipuri } from './clipuri/seed'
import { seedDemoBuyers } from './demo-seed'
import { seedJuridic } from './juridic/seed'
import { seedLogistica } from './logistica/seed'
import { seedRecomandari } from './recomandari/seed'
import { createMemoryStore, type Store } from './store'
import { seedProgramme } from './control/programme'
import { seedStructura } from './structura/seed'
import { seedFinanciar } from './financiar/seed'
import { seedMesaje } from './mesaje/seed'
import { seedFrontrow } from './frontrow/seed'

/** The demo coupon that belongs to the demo fan; the other demo codes (see `coupons.ts`) belong to no fan. All of them are registered at seed time. */
export const DEMO_COUPON = 'ANDRU27'
export const DEMO_FAN_ID = 'fan:demo'

/** A fresh in-memory store loaded with the public catalogue and the demo coupon. */
export function createSeededStore(store: Store = createMemoryStore(), now: Date = new Date()): Store {
  loadSeed(store, seed)
  registerCoupon(store, DEMO_COUPON, DEMO_FAN_ID)
  for (const c of DEMO_COUPONS) if (!store.coupons.has(c.code)) registerCoupon(store, c.code, DEMO_PROMO_OWNER)
  store.fans.set(DEMO_FAN_ID, {
    id: DEMO_FAN_ID,
    email: 'fan.demo@example.test',
    display_name: 'Fan demo',
    city: null,
    birth_year: null,
    ticket_barcodes: [],
    risk_score: 0,
    synthetic: true,
  })
  seedJuridic(store, now)
  return store
}

/** Everything the app starts with, on top of a seeded store. Each part skips itself when it is already there. */
export function seedEverything(store: Store, now: Date): void {
  seedDemoBuyers(store) // three invented buyers
  seedClipuri(store) // the live demo campaign with 14 invented participants
  seedRecomandari(store) // example coaches and fast lane for the offers
  seedLogistica(store, now) // „Program de test”: three days, transports, a contract and five one-day tickets
  seedProgramme(store) // the real 2026 programme (versioned: an older store is brought up to date, a current one is left as it is)
  seedStructura(store) // directions, departments, posts, work points and the live procedures; ties the programme to the work points
  seedFinanciar(store) // the contractors, their contracts and invoices, and the budgets of the departments (versioned)
  seedMesaje(store) // the conversations and handoffs between departments, about the issues already raised (versioned)
  seedFrontrow(store, now) // Frontrow: two invented artists, four missions, four invented fans (skipped when the collection already has rows)
}
