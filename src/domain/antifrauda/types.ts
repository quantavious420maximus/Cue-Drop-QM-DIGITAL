import type { Result } from '../types'

export type { Result }

export interface LaunchState {
  active: boolean
  admit_per_tick: number
  started_at: string | null
}

export type Lane = 'normal' | 'slow'

export interface QueueEntry {
  session_id: string
  lane: Lane
  /** Place in line: only ever grows. */
  seq: number
  joined_at: string
  admitted_at: string | null
  /** When the admission runs out (ten minutes after it). */
  expires_at: string | null
  synthetic: boolean
}

export type QueueState = 'absent' | 'waiting' | 'admitted' | 'expired'

export interface QueueStatus {
  /** 1 for the next to be admitted; 0 when admitted or not in the queue. */
  position: number
  ahead: number
  admitted: boolean
  token: string | null
  state: QueueState
  lane: Lane | null
}

/** One try to buy: what the rules look at. `card_fingerprint` is an opaque invented string, never a card number. */
export interface Attempt {
  session_id: string
  device_id: string
  card_fingerprint: string | null
  email: string
  name: string
  cart_id: string
  started_at: string
  submitted_at: string
  quantity: number
  coupon_code: string | null
}

export type RuleId = 'too_fast' | 'shared_device' | 'shared_card' | 'similar_email' | 'over_limit' | 'own_code'

export interface RiskRule {
  id: RuleId
  label: string
  points: number
  params: Record<string, number>
}

export interface Thresholds {
  /** From this score on: one extra step. */
  verificare: number
  /** From this score on: the slow queue. */
  coada_lenta: number
}

export type Decision = 'trece' | 'verificare' | 'coada_lenta'

export interface Reason {
  rule: RuleId
  label: string
  points: number
}

export interface Scored {
  score: number
  reasons: Reason[]
  decision: Decision
}

/** A scored attempt as kept in the store. */
export interface AttemptRecord extends Scored {
  attempt: Attempt
  scored_at: string
  /** The simulated 6-digit code of the extra step, when the decision asks for one. */
  verification_code: string | null
  verified: boolean
  /** A human cleared the risk after this attempt: it no longer counts toward the fan's score. */
  cleared: boolean
  synthetic: boolean
  /** Made by the launch simulation. */
  simulated: boolean
}
