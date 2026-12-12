import { buyerOf, type RoleClaim } from '../acces/token'
import { NAME_LIMITS } from './config'
import { fanIdOf, FAN_SUBJECT } from './actor'
import { cleanName } from './fans'
import { nextId } from './missions'
import { fail, ok, type Result } from './result'
import type { Actor, Binding, Fan, FrontrowState } from './state'

/**
 * One person, one account. A Frontrow profile (a `Fan`) is tied to at most one client account (the buyer's e-mail) and a client account holds at most one profile.
 * The tie is a `Binding` row of its own, so a fan record that is shown in a feed, a board or a file never carries an e-mail. Binding moves nothing:
 * the points journal, the posts, the rewards, the referral and the accreditations stay on the same fan id.
 */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** An e-mail as it is compared: trimmed, lower case. */
export const normaliseEmail = (email: string): string => email.trim().toLowerCase()

/** True for the e-mail of a buyer; a fan's own session subject (`frontrow:f-3`) and anything that is not an address are not. */
export const isBuyerEmail = (value: string | null | undefined): value is string => !!value && !value.startsWith(FAN_SUBJECT) && EMAIL.test(value.trim())

/** The buyer a role session is for, or null (no session, a fan's code session, a staff role, a client without a buyer). */
export function buyerEmailOf(claim: Pick<RoleClaim, 'role' | 'sub'> | null | undefined): string | null {
  const who = claim ? buyerOf(claim) : null
  return isBuyerEmail(who) ? normaliseEmail(who) : null
}

export const bindingOfFan = (state: FrontrowState, fanId: string): Binding | undefined => state.bindings.find((b) => b.fanId === fanId)
export const bindingOfClient = (state: FrontrowState, email: string): Binding | undefined => state.bindings.find((b) => b.email === normaliseEmail(email))

/** The profile tied to a client account, if any. */
export function fanOfClient(state: FrontrowState, email: string): Fan | null {
  const b = bindingOfClient(state, email)
  return b ? (state.fans.find((f) => f.id === b.fanId) ?? null) : null
}

/**
 * The fan a role session acts as: the profile the session names (the code path) or the profile tied to the buyer of the session. Anything else is nobody.
 * A staff, artist or post session never is a fan.
 */
export function memberFanId(state: FrontrowState, claim: Pick<RoleClaim, 'role' | 'sub'> | null | undefined): string | null {
  const byCode = fanIdOf(claim)
  if (byCode) return byCode
  const email = buyerEmailOf(claim)
  return email ? (fanOfClient(state, email)?.id ?? null) : null
}

export function memberActorOf(state: FrontrowState, claim: Pick<RoleClaim, 'role' | 'sub'> | null | undefined): Actor | null {
  const fanId = memberFanId(state, claim)
  return fanId ? { role: 'membru', fanId } : null
}

/** a***@example.test: the first letter and the domain, nothing else. Only the account's own panel shows it. */
export function maskEmail(email: string): string {
  const [local, domain] = normaliseEmail(email).split('@')
  return `${(local ?? '').slice(0, 1)}***@${domain ?? ''}`
}

export interface Bound {
  state: FrontrowState
  fan: Fan
  /** False when the tie already existed and nothing was written. */
  changed: boolean
}

/**
 * Ties an existing profile to a client account. Asking again for the same pair changes nothing. A profile already tied to another account, or an account that already
 * holds another profile, is refused (the two are never merged, so no point is dropped or added).
 */
export function bindClient(state: FrontrowState, fanId: string, rawEmail: string, now: Date): Result<Bound> {
  const email = normaliseEmail(rawEmail)
  if (!isBuyerEmail(email)) return fail('client_missing', 'Sign in as a client first.')
  const fan = state.fans.find((f) => f.id === fanId)
  if (!fan) return fail('fan_missing', 'Enter first.')
  const ofFan = bindingOfFan(state, fanId)
  if (ofFan) return ofFan.email === email ? ok({ state, fan, changed: false }) : fail('fan_bound', 'This profile is already tied to another client account.')
  if (bindingOfClient(state, email)) return fail('client_has_profile', 'This client account already has a Frontrow profile.')
  const binding: Binding = { fanId, email, at: now.toISOString() }
  return ok({ state: { ...state, bindings: [...state.bindings, binding] }, fan, changed: true })
}

/**
 * The first step of a client who has no profile: the name shown in the feed and the boards. The profile is made already tied to the account and has no entry code
 * (its only way in is the account). A client who already has a profile gets it back and nothing is written, whatever name was sent.
 */
export function createClientProfile(state: FrontrowState, rawEmail: string, rawName: string, now: Date): Result<Bound> {
  const email = normaliseEmail(rawEmail)
  if (!isBuyerEmail(email)) return fail('client_missing', 'Sign in as a client first.')
  const have = fanOfClient(state, email)
  if (have) return ok({ state, fan: have, changed: false })
  const name = cleanName(rawName)
  if (name.length < NAME_LIMITS.min || name.length > NAME_LIMITS.max) return fail('name_invalid', 'The name needs 2 to 40 characters.')
  const fan: Fan = { id: nextId('f', state.fans.map((f) => f.id)), name, codeHash: '', createdAt: now.toISOString(), demo: false }
  const binding: Binding = { fanId: fan.id, email, at: now.toISOString() }
  return ok({ state: { ...state, fans: [...state.fans, fan], bindings: [...state.bindings, binding] }, fan, changed: true })
}
