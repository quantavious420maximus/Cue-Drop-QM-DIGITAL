import type { SupportCase } from '../types'
import type { SupportLang } from './en'

export type { SupportCase }

export const INTENTS = [
  'checkin_deadline',
  'checkin_fee',
  'personalize_deadline',
  'refund',
  'lost_ticket',
  'upgrade',
  'installments',
  'wristband_balance',
  'event_cancelled',
  'transfer',
  'age',
  'no_reply',
  'other',
] as const

export type Intent = (typeof INTENTS)[number]

export interface Classifier {
  classify(question: string): Promise<Intent>
}

export type Fact = SupportCase['facts'][number]

export type EscalationReason = 'conflict' | 'no_rule' | 'needs_human'

export interface Answer {
  intent: Intent
  facts: Fact[]
  text: string
  escalated: boolean
  escalation_reason: EscalationReason | null
  case_id: string | null
}

/** Optional rephrasing step (Claude). Its text is accepted only if it adds no number or date. */
export interface Writer {
  write(input: { question: string; intent: Intent; facts: Fact[]; draft: string; lang?: SupportLang }): Promise<string>
}

export interface SupportDeps {
  classifier: Classifier
  writer?: Writer
}
