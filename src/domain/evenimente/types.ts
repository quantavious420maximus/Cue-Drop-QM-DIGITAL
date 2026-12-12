import type { Op } from '../structura/builder/model'
import type { OameniState } from '../oameni/types'
import type { TerenState } from '../teren/types'
import type { Result } from '../types'

export type { Result }

/** The only state a new event has in this version: it is being prepared. Opening it for the public is not built. */
export type EventStatus = 'pregatire'

/**
 * An event the organiser prepares besides the active demo event. It does not copy the structure: it keeps the id of a template (the structure is built
 * from it when looked at, with every post empty) and what is really its own: the people, their invitations and the phone links of those invitations.
 * The collections of the demo event are never written for it.
 */
export interface EventRecord {
  /** `ev1`, `ev2`: it is also the prefix of the phone links of the event, so a link says which event it belongs to. */
  id: string
  name: string
  /** `YYYY-MM-DD`. */
  starts_on: string
  ends_on: string
  venue: string
  status: EventStatus
  /** The id of a template of the builder, null until the second step. */
  template: string | null
  /** What the organiser changed in the structure of the template: the builder's own operations, replayed in order over the template (never a second full copy). Missing: none. */
  edits?: Op[]
  created_at: string
  created_by: string
  updated_at: string
  /** Set by the last step of the wizard. Null while the event is still being set up. */
  setup_done_at: string | null
  people: OameniState
  teren: TerenState
  /** Only the sequences of the event's own ids (`oameni_seq`, `teren_seq`). */
  counters: Record<string, number>
}

/** The sequences that belong to one event. Every other counter (the journal's, the QR epoch) is the store's own and is shared. */
export const LOCAL_COUNTERS = ['oameni_seq', 'teren_seq'] as const

export const MAX_EVENTS = 3
export const NAME_MIN = 3
export const NAME_MAX = 80
export const VENUE_MAX = 80
/** Longest an event may run, in days. */
export const MAX_DAYS = 14
export const STEPS = [1, 2, 3, 4, 5] as const
export type Step = (typeof STEPS)[number]
export const isStep = (n: number): n is Step => (STEPS as readonly number[]).includes(n)

/** Why a step is refused. The screen words each one in its own language (`ev.e.<code>`); the sentence here is what the domain answers with. */
export const ERROR_TEXT = {
  NOT_ALLOWED: 'Doar organizatorul și proprietarul pregătesc evenimente.',
  NAME_MISSING: 'Scrie numele evenimentului.',
  NAME_SHORT: 'Numele e prea scurt.',
  NAME_LONG: 'Numele e prea lung.',
  NAME_TAKEN: 'Ai deja un eveniment cu acest nume.',
  DATE_BAD: 'Data nu e bună.',
  END_BEFORE_START: 'Sfârșitul e înaintea începutului.',
  START_PAST: 'Evenimentul nu poate începe în trecut.',
  TOO_LONG: 'Un eveniment ține cel mult 14 zile.',
  VENUE_MISSING: 'Scrie locul evenimentului.',
  VENUE_LONG: 'Locul e prea lung.',
  LIMIT_EVENTS: 'Ai deja trei evenimente în pregătire.',
  EVENT_NOT_FOUND: 'Evenimentul nu există.',
  UNKNOWN_TEMPLATE: 'Șablonul nu există.',
  TEMPLATE_LOCKED: 'Sunt oameni puși pe posturi: schimbarea șablonului ar rupe legăturile. Scoate-i de pe posturi sau fă alt eveniment.',
  NO_TEMPLATE: 'Alege mai întâi șablonul de organigramă.',
} as const
export type ErrorCode = keyof typeof ERROR_TEXT

export const fail = <T>(code: ErrorCode): Result<T> => ({ ok: false, errors: [{ code, message: ERROR_TEXT[code] }] })
export const failAll = <T>(codes: ErrorCode[]): Result<T> => ({ ok: false, errors: codes.map((code) => ({ code, message: ERROR_TEXT[code] })) })
