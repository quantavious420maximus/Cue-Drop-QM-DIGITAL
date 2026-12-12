import type { Store } from '../store'
import type { Bani } from '../types'
import type { Gap } from './types'
import { ticketing } from '../platform'

/** Something the organiser can put in front of a fan to fill a gap. */
export interface Item {
  /** Stable: the benefit id, the sku, or `upgrade:<mapping>`. */
  key: string
  gap: Gap
  benefit_id: string | null
  sku: string | null
  title: string
  unit_price: Bani | null
  /** null when stock does not apply (an upgrade). */
  stock: number | null
  stock_kind: 'real' | 'example' | 'synthetic' | null
  /** How many people one unit covers (a glamping for four covers four). */
  per_unit: number
  /** Transport only: the city the coach leaves from. */
  city: string | null
}

/**
 * Catalogue accommodation the offers point to. The capacity per unit is read from the product name;
 * it is not in the catalogue data, so a unit is only ever counted from it, never shown as a fact.
 */
export const ACCOMMODATION_OFFERS: { sku: string; per_unit: number }[] = [
  { sku: 'BEACHPLEASE_2027_CMP_CAMPING_PLACE', per_unit: 1 },
  { sku: 'BEACHPLEASE_2027_CMP_PREPITCHED', per_unit: 1 },
  { sku: 'BEACHPLEASE_2027_CMP_GLAMPING_2P', per_unit: 2 },
  { sku: 'BEACHPLEASE_2027_CMP_GLAMPING_4P', per_unit: 4 },
]

const COACH = /^Autocar din (.+)$/u

/** Lower case, no diacritics. */
export function plain(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
}

/** True when the fan's city is the coach's city („Cluj-Napoca” leaves from „Cluj”). */
export function sameCity(fanCity: string | null, coachCity: string | null): boolean {
  if (!fanCity || !coachCity) return false
  return plain(fanCity).startsWith(plain(coachCity))
}

/** Every benefit and catalogue product that can fill a gap, before any rule about a particular fan. Upgrades come from tickets, not from here. */
export function candidateItems(store: Store): Item[] {
  const out: Item[] = []
  for (const b of store.benefits.values()) {
    if ((b.store_code ?? 'bp') !== 'bp') continue // another organiser's shop: not offered to this shop's fans
    if ((b.kind !== 'transport' && b.kind !== 'fast_lane') || b.value === null) continue
    out.push({
      key: b.id,
      gap: b.kind,
      benefit_id: b.id,
      sku: null,
      title: b.name,
      unit_price: b.value,
      stock: b.stock,
      stock_kind: b.example ? 'example' : 'real',
      per_unit: 1,
      city: b.kind === 'transport' ? (COACH.exec(b.name)?.[1] ?? null) : null,
    })
  }
  for (const a of ACCOMMODATION_OFFERS) {
    const p = ticketing(store).product(a.sku)
    if (!p || p.price === null) continue
    out.push({
      key: p.sku,
      gap: 'cazare',
      benefit_id: null,
      sku: p.sku,
      title: p.name,
      unit_price: p.price,
      stock: p.stock,
      stock_kind: p.stock_synthetic ? 'synthetic' : 'real',
      per_unit: a.per_unit,
      city: null,
    })
  }
  return out
}
