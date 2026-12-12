import type { Bani } from '../types'

export const GAPS = ['transport', 'cazare', 'fast_lane', 'upgrade'] as const
export type Gap = (typeof GAPS)[number]

/** What is missing, as the organiser reads it in the console. */
export const GAP_LABEL: Record<Gap, string> = {
  transport: 'Drumul',
  cazare: 'Somnul',
  fast_lane: 'Intrarea rapidă',
  upgrade: 'Upgrade-ul',
}

/** Set by the organiser each week. Higher weight is offered first. */
export interface Priority {
  gap: Gap
  weight: number
  note: string
  active: boolean
}

export type OfferStatus = 'shown' | 'accepted' | 'declined'

export interface Offer {
  id: string
  fan_id: string
  gap: Gap
  benefit_id: string | null
  sku: string | null
  title: string
  /** Units for the whole group. */
  quantity: number
  unit_price: Bani | null
  reason: string
  status: OfferStatus
  created_at: string
  decided_at: string | null
}
