import type { Store } from '../store'
import type { Benefit } from '../types'
import type { Prize } from './types'

/** The seven prizes of the starting campaign. Examples, not stock the organisers sell today (spec section 13). */
export const CLIP_BENEFITS: (Pick<Benefit, 'id' | 'name' | 'kind'> & { winners: number })[] = [
  { id: 'benefit:clipuri:backstage-artist', name: 'Acces backstage și timp cu artistul preferat', kind: 'meet_artist', winners: 1 },
  { id: 'benefit:clipuri:backstage', name: 'Acces backstage', kind: 'backstage', winners: 1 },
  { id: 'benefit:clipuri:vip-group', name: 'Brățări VIP pentru grupul tău', kind: 'vip_wristband', winners: 1 },
  { id: 'benefit:clipuri:upgrade', name: 'Upgrade de bilet', kind: 'upgrade', winners: 1 },
  { id: 'benefit:clipuri:fast-lane', name: 'Fast lane', kind: 'fast_lane', winners: 2 },
  { id: 'benefit:clipuri:credit', name: 'Credit pe brățară', kind: 'credit', winners: 2 },
  { id: 'benefit:clipuri:merch', name: 'Merch', kind: 'merch', winners: 2 },
]

/** Idempotent. Stock is the number of winners the starting split gives each prize. */
export function seedClipBenefits(store: Store): void {
  for (const b of CLIP_BENEFITS) {
    if (store.benefits.has(b.id)) continue
    store.benefits.set(b.id, { id: b.id, name: b.name, kind: b.kind, stock: b.winners, value: null, conditions: null, example: true })
  }
}

/** Places 1 to 3 as decided; 4 upgrade, 5 to 6 fast lane, 7 to 8 credit, 9 to 10 merch. */
export function defaultPrizes(): Prize[] {
  let place = 1
  return CLIP_BENEFITS.map((b) => {
    const prize = { place_from: place, place_to: place + b.winners - 1, benefit_id: b.id, label: b.name }
    place += b.winners
    return prize
  })
}
