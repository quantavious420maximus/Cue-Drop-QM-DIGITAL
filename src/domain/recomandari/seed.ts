import type { Store } from '../store'
import type { Benefit } from '../types'

/**
 * What the offers can sell beyond the catalogue. The organisers do not sell coaches or fast lane today (spec section 13),
 * so every one is an example, with an invented stock and price, and the screens say so. Accommodation points to the real catalogue SKUs instead (see `ACCOMMODATION_OFFERS`).
 */
export const RECOMANDARI_BENEFITS: Pick<Benefit, 'id' | 'name' | 'kind' | 'stock' | 'value'>[] = [
  { id: 'benefit:recomandari:autocar-cluj', name: 'Autocar din Cluj', kind: 'transport', stock: 12, value: 18000 },
  { id: 'benefit:recomandari:autocar-iasi', name: 'Autocar din Iași', kind: 'transport', stock: 8, value: 15000 },
  { id: 'benefit:recomandari:autocar-timisoara', name: 'Autocar din Timișoara', kind: 'transport', stock: 6, value: 20000 },
  { id: 'benefit:recomandari:autocar-bucuresti', name: 'Autocar din București', kind: 'transport', stock: 20, value: 12000 },
  { id: 'benefit:recomandari:fast-lane', name: 'Fast lane', kind: 'fast_lane', stock: 40, value: 9000 },
]

/** Idempotent. Returns how many benefits were added. */
export function seedRecomandari(store: Store): number {
  let added = 0
  for (const b of RECOMANDARI_BENEFITS) {
    if (store.benefits.has(b.id)) continue
    store.benefits.set(b.id, { ...b, conditions: 'Exemplu: nu este oferit de organizatori. Stoc și preț inventate.', example: true })
    added++
  }
  return added
}
