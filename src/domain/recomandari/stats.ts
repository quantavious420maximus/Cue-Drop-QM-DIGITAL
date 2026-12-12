import type { Store } from '../store'
import { planGaps } from './gaps'
import { candidateItems, sameCity, type Item } from './items'
import { GAPS, type Gap } from './types'

export interface OfferStat {
  gap: Gap
  shown: number
  accepted: number
  declined: number
}

/** Counted from the journal, from `since` on. Every gap has a row, with zeros when nothing happened. */
export function offerStats(store: Store, since: Date): OfferStat[] {
  const rows = new Map<Gap, OfferStat>(GAPS.map((g) => [g, { gap: g, shown: 0, accepted: 0, declined: 0 }]))
  const field = { 'offer.shown': 'shown', 'offer.accepted': 'accepted', 'offer.declined': 'declined' } as const
  for (const e of store.journal.all()) {
    if (!(e.type in field) || new Date(e.at) < since) continue
    const row = rows.get(e.data.gap as Gap)
    if (row) row[field[e.type as keyof typeof field]]++
  }
  return [...rows.values()]
}

export interface UnsoldRow {
  key: string
  title: string
  gap: Gap
  stock: number
  stock_kind: Item['stock_kind']
  /** Fans with a ticket who still have this gap (for a coach: those who live in its city). */
  fans_with_gap: number
}

/** Items with stock and not a single accepted offer, with how many fans could still want them. */
export function unsoldStock(store: Store): UnsoldRow[] {
  const gapsByFan = new Map<string, { gaps: Gap[]; city: string | null }>()
  for (const f of store.fans.values()) gapsByFan.set(f.id, { gaps: planGaps(store, f.id), city: f.city })
  const acceptedFor = (item: Item) =>
    [...store.offers.values()].some((o) => o.status === 'accepted' && o.gap === item.gap && o.benefit_id === item.benefit_id && o.sku === item.sku)

  return candidateItems(store)
    .filter((i) => i.stock !== null && i.stock > 0 && !acceptedFor(i))
    .map((i) => ({
      key: i.key,
      title: i.title,
      gap: i.gap,
      stock: i.stock as number,
      stock_kind: i.stock_kind,
      fans_with_gap: [...gapsByFan.values()].filter((f) => f.gaps.includes(i.gap) && (i.gap !== 'transport' || sameCity(f.city, i.city))).length,
    }))
}
