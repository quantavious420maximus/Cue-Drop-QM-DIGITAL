import { NAME_LIMITS } from './config'
import { GLOBAL_LIMIT, SESSION_LIMIT, isBlocked, recordFailure } from './attempts'
import { nextId } from './missions'
import { fail, ok, type Result } from './result'
import type { AttemptWindow, Fan, FrontrowState } from './state'

/** 32 letters and digits without the look-alikes (no 0, 1, I, O): 5 bits each. */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export const CODE_LENGTH = 16

/** A source of random bytes. The pages and actions use `cryptoBytes`; a test passes its own. */
export type ByteSource = (n: number) => Uint8Array
export const cryptoBytes: ByteSource = (n) => crypto.getRandomValues(new Uint8Array(n))

/**
 * The entry code: 16 characters of a 32-letter alphabet, which is 80 bits, shown in four groups of four (ABCD-EFGH-JKLM-NPQR).
 * 256 is a multiple of 32, so taking the low five bits of a random byte has no bias.
 */
export function makeCode(bytes: ByteSource): string {
  const raw = bytes(CODE_LENGTH)
  let out = ''
  for (let i = 0; i < CODE_LENGTH; i++) out += ALPHABET[raw[i] & 31]
  return out.match(/.{4}/g)!.join('-')
}

/** What a person typed, made comparable: letters and digits, upper case, no dashes or spaces. */
export const normaliseCode = (typed: string): string => typed.toUpperCase().replace(/[^A-Z0-9]/g, '')

const toHex = (buf: ArrayBuffer): string => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')

/** The only form of a code that is kept. The code has 80 bits of its own, so a plain SHA-256 is enough. */
export async function hashCode(code: string): Promise<string> {
  return toHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`frontrow-entry-v1|${normaliseCode(code)}`)))
}

/** Compares two hex strings in the same time whatever the first difference. */
function sameHex(a: string, b: string): boolean {
  let diff = a.length ^ b.length
  const n = Math.max(a.length, b.length)
  for (let i = 0; i < n; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0)
  return diff === 0
}

export const cleanName = (name: string): string => name.replace(/\s+/g, ' ').trim()

/**
 * Enter as a new fan: a name and a code made on the spot. Names are not unique and are never looked up, so entering with a name that
 * already exists says nothing about the other fan. The code is returned here once; the state keeps only its hash.
 */
export async function enterFan(state: FrontrowState, rawName: string, bytes: ByteSource, now: Date): Promise<Result<{ state: FrontrowState; fan: Fan; code: string }>> {
  const name = cleanName(rawName)
  if (name.length < NAME_LIMITS.min || name.length > NAME_LIMITS.max) return fail('name_invalid', 'The name needs 2 to 40 characters.')
  const code = makeCode(bytes)
  const fan: Fan = { id: nextId('f', state.fans.map((f) => f.id)), name, codeHash: await hashCode(code), createdAt: now.toISOString(), demo: false }
  return ok({ state: { ...state, fans: [...state.fans, fan] }, fan, code })
}

/** The fan a code belongs to. It looks at every fan, so the time does not tell whether the code was near a match. */
export async function findFanByCode(state: FrontrowState, typed: string): Promise<Fan | null> {
  const normalised = normaliseCode(typed)
  if (normalised.length !== CODE_LENGTH) return null
  const wanted = await hashCode(normalised)
  let found: Fan | null = null
  for (const f of state.fans) if (f.codeHash !== '' && sameHex(f.codeHash, wanted)) found = f
  return found
}

export interface ReturnOutcome {
  state: FrontrowState
  /** The fan, when the code was right. */
  fan: Fan | null
  /** True when a limit was reached and nobody was let in or counted. */
  blocked: boolean
  /** The failures of this session after this try. */
  session: AttemptWindow
}

/**
 * Coming back with a code, under the limits. A wrong code of any kind (too short, not found, with or without an existing name) ends
 * the same way, and counts once against the session and once against the whole app. A blocked caller is refused before the code is looked at.
 */
export async function attemptReturn(state: FrontrowState, typed: string, session: AttemptWindow, now: Date): Promise<ReturnOutcome> {
  if (isBlocked(session, now, SESSION_LIMIT) || isBlocked(state.entryAttempts, now, GLOBAL_LIMIT)) return { state, fan: null, blocked: true, session }
  const fan = await findFanByCode(state, typed)
  if (fan) return { state, fan, blocked: false, session: { start: 0, count: 0 } }
  return {
    state: { ...state, entryAttempts: recordFailure(state.entryAttempts, now, GLOBAL_LIMIT) },
    fan: null,
    blocked: false,
    session: recordFailure(session, now, SESSION_LIMIT),
  }
}
