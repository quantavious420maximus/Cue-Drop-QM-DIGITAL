import { randomBytes } from 'node:crypto'
import { append } from '../journal'
import type { Store } from '../store'
import { HOUR } from '../teren/state'
import { nextOameniId } from '../oameni/state'
import { accreditationsOf } from './lookup'
import { MAX_ACCREDITATIONS, type Accreditation, type AccreditationType, type BadgeKind, type FrontrowOrigin } from './types'
import { ruleFor } from './rules'
import { defaultZones } from './zones'
import type { OameniState } from '../oameni/types'

/** Crockford's base32 without I, L, O, U: what a person can read aloud from a phone screen. */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'

/** `ACR-7K2M-Q9XD-4WTB`: twelve random characters, 60 bits. Random, so a guess does not find a badge. */
export function newCode(): string {
  const bytes = randomBytes(12)
  const chars = Array.from(bytes, (b) => ALPHABET[b % 32])
  return `ACR-${chars.slice(0, 4).join('')}-${chars.slice(4, 8).join('')}-${chars.slice(8, 12).join('')}`
}

export interface AccreditationInput {
  person_id: string
  post_id: string
  invitation_id: string
  type: AccreditationType
  by: string
}

/** What a Frontrow reward sets itself instead of a rule of Scena: the badge kind is `fan`, the zones and the hours come with the reward, and the origin says who it is for. */
export interface FrontrowInput {
  person_id: string
  post_id: string
  invitation_id: string
  type: 'fan'
  by: string
  zones: string[]
  hours: number
  frontrow: FrontrowOrigin
}

/**
 * The accreditation that goes with an invitation (or, for a Frontrow reward, with an approved request): made, journalled (ids only) and returned for the caller to store.
 * Null when the list is full. The code, the validity window, the journal line and the id counter are the same for both; only where the zones and the hours come from differs.
 */
export function makeAccreditation(store: Store, state: OameniState, input: AccreditationInput | FrontrowInput, now: Date): Accreditation | null {
  if (accreditationsOf(state).length >= MAX_ACCREDITATIONS) return null
  const kind: BadgeKind = input.type
  const origin = 'frontrow' in input ? input.frontrow : undefined
  const a: Accreditation = {
    id: nextOameniId(store, 'acr'),
    person_id: input.person_id,
    post_id: input.post_id,
    invitation_id: input.invitation_id,
    code: newCode(),
    type: kind,
    ...(origin ? { frontrow: origin } : {}),
    zones: 'zones' in input ? input.zones : defaultZones(store, input.type as AccreditationType, input.post_id),
    valid_from: now.toISOString(),
    valid_until: new Date(now.getTime() + ('hours' in input ? input.hours : ruleFor(store, input.type as AccreditationType).hours) * HOUR).toISOString(),
    issued_by: input.by,
    issued_at: now.toISOString(),
    revoked_at: null,
    revoked_by: null,
    inside_since: null,
    last_gate: null,
  }
  append(store, { type: 'acreditari.issued', actor: null, subject: `person:${a.person_id}`, data: { accreditation_id: a.id, person_id: a.person_id, post_id: a.post_id, invitation_id: a.invitation_id, type: a.type, by: input.by, ...(origin ? { source: 'frontrow', request_id: origin.request_id, reward: origin.reward } : {}) }, synthetic: true }, now)
  return a
}

/** Stops the accreditations that match, once each, and says so in the journal. Returns the whole list as it is after. */
export function revokeAccreditations(store: Store, state: OameniState, match: (a: Accreditation) => boolean, by: string, reason: 'invitation' | 'person' | 'moved' | 'frontrow', now: Date): Accreditation[] {
  return accreditationsOf(state).map((a) => {
    if (a.revoked_at !== null || !match(a)) return a
    append(store, { type: 'acreditari.revoked', actor: null, subject: `person:${a.person_id}`, data: { accreditation_id: a.id, person_id: a.person_id, post_id: a.post_id, reason, by }, synthetic: true }, now)
    return { ...a, revoked_at: now.toISOString(), revoked_by: by, inside_since: null }
  })
}
