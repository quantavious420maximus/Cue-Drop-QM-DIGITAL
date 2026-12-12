/** The kinds of accreditation: the same four the gate event may name (`BADGE_TYPES` in the ingest events; a test keeps the two equal). Kept here without an import so the screen's code stays small. */
export const ACCREDITATION_TYPES = ['staff', 'artist', 'partener', 'presa'] as const
export type AccreditationType = (typeof ACCREDITATION_TYPES)[number]
export const isAccreditationType = (v: unknown): v is AccreditationType => typeof v === 'string' && (ACCREDITATION_TYPES as readonly string[]).includes(v)

/**
 * What a badge on the list can be: one of the four kinds the organiser invites and sets rules for, or `fan`, the demo badge a Frontrow reward makes.
 * `fan` is not in `ACCREDITATION_TYPES` on purpose: nobody invites a fan to a post, no rule is set for it, and the gate event of a staff scan does not name it.
 */
export type BadgeKind = AccreditationType | 'fan'

/** Where a Frontrow badge came from: the fan, the reward request that was approved and the kind of reward. Kept with the badge, so the list and the gate can name the fan and say it is demo. */
export interface FrontrowOrigin {
  fan_id: string
  request_id: string
  fan_name: string
  reward: 'bilet' | 'meet' | 'backstage'
}

/** How long an accreditation stays valid from the moment it is issued: three days, one festival weekend. A demo value, shown on the page. */
export const ACCREDITATION_HOURS = 72
/** Longest an accreditation may be set to stay valid: thirty days. */
export const MAX_ACCREDITATION_HOURS = 720
export const MAX_ACCREDITATIONS = 2500

/**
 * An accreditation: the badge of a person on a post, read at a gate like a ticket. Made together with the invitation, stopped together with it.
 * The code is demo data (it opens nothing outside this app) and is never written to the journal.
 */
export interface Accreditation {
  id: string
  person_id: string
  post_id: string
  invitation_id: string
  /** What the reader scans. Not guessable: random, made when the accreditation is issued. */
  code: string
  type: BadgeKind
  /** Set only on a demo badge a Frontrow reward made: the badge then has no person, post or invitation of Scena (`person_id`, `post_id` and `invitation_id` only name the fan and the request). It is not a ticket and is not counted as staff. */
  frontrow?: FrontrowOrigin
  /** Zone names without the `zona:` prefix (`perimetru`, `vip-vest`, `sector-1`): where this badge may go in. */
  zones: string[]
  valid_from: string
  valid_until: string
  issued_by: string
  issued_at: string
  revoked_at: string | null
  revoked_by: string | null
  /** Set when the badge came in and has not gone out; the reader refuses a second entry meanwhile. */
  inside_since: string | null
  last_gate: string | null
}

export type AccreditationState = 'activa' | 'retrasa' | 'expirata' | 'inca_nevalabila'

/** Why a gate says no. The screen words each in its own language (`acr.refuse.<code>`). */
export const GATE_REFUSALS = ['UNKNOWN_CODE', 'BAD_GATE', 'BAD_ZONE', 'REVOKED', 'NOT_YET_VALID', 'EXPIRED', 'ZONE_NOT_ALLOWED', 'ALREADY_INSIDE', 'NOT_INSIDE'] as const
export type GateRefusal = (typeof GATE_REFUSALS)[number]

/**
 * What a kind of accreditation opens and for how long, as the organiser set it. `zones` are zone names of the ground (without the `zona:` prefix);
 * `own_zone`: the zone of the place the post works in is added to them, whatever the post. Until the organiser sets one, a kind has the demo defaults.
 */
export interface AccreditationRule {
  zones: string[]
  own_zone: boolean
  hours: number
}
