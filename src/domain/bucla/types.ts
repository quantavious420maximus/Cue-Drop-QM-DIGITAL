import type { Attribution, Bani } from '../types'

export type { Attribution }

/** The tracked link of an approved clip. `fan_id` is set on a participant's own link, null on the clip's own. The code is random and says nothing about anybody. */
export interface ClipLink {
  code: string
  clip_id: string
  fan_id: string | null
  created_at: string
}

/** One counted open. `session` is the random id the browser keeps in its own cookie; it is not derived from the device and it is not shown anywhere. */
export interface LinkOpen {
  id: string
  clip_id: string
  code: string
  fan_id: string | null
  session: string
  at: string
}

export const PERKS = ['acces_prioritar'] as const
export type Perk = (typeof PERKS)[number]

/** A human's decision on the demo perk of one fan. The fan's figures are copied in so the record reads the same later. */
export interface PerkRecord {
  fan_id: string
  perk: Perk
  status: 'acordat' | 'refuzat'
  orders: number
  value: Bani
  decided_by: string
  decided_at: string
  reason: string | null
}

/** The three kinds of figure on the page, said on the figure itself. */
export type Origin = 'urmarit' | 'in_aplicatie' | 'seed'
