import type { Accreditation, AccreditationRule, AccreditationType } from '../acreditari/types'
import type { Result } from '../types'

export type { Result }

/** Where a person stands: has no post yet, has one but no live invitation, is invited, came in through the invitation, or lost the access. */
export const PERSON_STATUSES = ['fara_post', 'pe_post', 'invitat', 'activ', 'revocat'] as const
export type PersonStatus = (typeof PERSON_STATUSES)[number]
export const isPersonStatus = (v: unknown): v is PersonStatus => typeof v === 'string' && (PERSON_STATUSES as readonly string[]).includes(v)

/**
 * A person the organiser brought in (by hand or by CSV). The posts of the structure keep their invented holders: a person here is a real record
 * kept apart from them, so adding people never rewrites the demo event.
 */
export interface Person {
  id: string
  name: string
  email: string | null
  phone: string | null
  /** The employer as the organiser wrote it. Null when not given. */
  firm: string | null
  /** The post the person holds, null when none (or after the access was withdrawn). */
  post_id: string | null
  /** The department the person answers to: the one of the post, or, for a person with no post, the one of the head who added them. Null for the organiser's own people with no post. */
  department_id: string | null
  added_at: string
  /** Who added them: `organizator`, `proprietar` or `post:<id>`. */
  added_by: string
  source: 'manual' | 'csv'
  revoked_at: string | null
  revoked_by: string | null
}

export const REVOKE_REASONS = ['manual', 'moved', 'person'] as const
export type RevokeReason = (typeof REVOKE_REASONS)[number]

/** A signed link to a post, made for one person. The link itself lives in the phone links of Teren (`link_id`), which already knows expiry and revocation. */
export interface Invitation {
  id: string
  person_id: string
  post_id: string
  link_id: string
  /** `organizator`, `proprietar` or `post:<id>`. */
  issued_by: string
  issued_at: string
  expires_at: string
  /** The first time somebody came in through the link. Null until then. */
  accepted_at: string | null
  revoked_at: string | null
  revoked_by: string | null
  revoke_reason: RevokeReason | null
}

export const INVITATION_STATES = ['trimisa', 'acceptata', 'expirata', 'revocata'] as const
export type InvitationState = (typeof INVITATION_STATES)[number]

export interface OameniState {
  people: Person[]
  invitations: Invitation[]
  /** The badges that came with the invitations (W2). Missing in a store saved before accreditations existed: read it through `accreditationsOf`. */
  accreditations?: Accreditation[]
  /** The rules the organiser set for each kind of accreditation (the zones it opens, the hours it stays valid). A kind with none has the demo defaults. They live with the people, so each event has its own. */
  accreditation_rules?: Partial<Record<AccreditationType, AccreditationRule>>
}

export const EMPTY_OAMENI: OameniState = Object.freeze({ people: [], invitations: [] }) as OameniState

/** Limits that keep the one-row store small. */
export const MAX_PEOPLE = 1500
export const MAX_INVITATIONS = 2500
export const MAX_IMPORT_ROWS = 500
export const MAX_CSV_CHARS = 120_000
export const NAME_MAX = 80
export const EMAIL_MAX = 120
export const PHONE_MAX = 30
export const FIRM_MAX = 80
/** Longest an invitation may live: the phone links of Teren stop at 48 hours. */
export const MAX_INVITE_HOURS = 48

export const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })
