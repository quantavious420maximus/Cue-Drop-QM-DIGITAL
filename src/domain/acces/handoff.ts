import type { Store } from '../store'
import { fromBase64Url, sign, signatureOk, toBase64Url } from './crypto'

export { DEMO_ISSUER, HANDOFF_FIELD, HANDOFF_MAX_BODY_CHARS, HANDOFF_NEXT_FIELD, HANDOFF_PATH } from './handoff-constants'

/**
 * The hand-off from the organiser's platform: a customer who is already signed in there arrives in Scena through one signed, short-lived,
 * single-use link, and Scena gives them a client session without ever holding a password or a login form for them (CTO audit 3.3, item 8).
 * It is not OIDC: one HMAC-signed token, posted from a form, naming the customer only by the opaque `customer_ref` of the ticketing contract.
 *
 * The token is `<iss>.<payload>.<signature>`: `iss` is the issuer's name in the clear (it picks the key), `payload` is the claims as base64url JSON,
 * `signature` is HMAC-SHA256 over `platforma|<iss>.<payload>` with the issuer's own key from `SCENA_ISSUER_KEYS`. The key is never the key of the
 * sessions: an issuer can sign a hand-off and nothing else. The claims are exactly `HANDOFF_FIELDS`; an extra or a missing one refuses the token.
 */

export const HANDOFF_VERSION = 1
export const HANDOFF_AUDIENCE = 'scena'
/** A token lives at most this long: `exp - iat` above it is refused, whoever signed it. */
export const HANDOFF_MAX_LIFETIME_SECONDS = 60
/** How far a clock may differ between the issuer and Scena, in seconds. */
export const HANDOFF_SKEW_SECONDS = 5
export const HANDOFF_MAX_TOKEN_CHARS = 1024
/** A key shorter than this is not a key: the issuer is ignored, so the route refuses its tokens. */
export const ISSUER_MIN_SECRET_CHARS = 32
export const HANDOFF_FIELDS = ['v', 'iss', 'aud', 'sub', 'iat', 'exp', 'jti'] as const

export interface HandoffClaim {
  v: typeof HANDOFF_VERSION
  iss: string
  aud: typeof HANDOFF_AUDIENCE
  /** The customer, as the `customer_ref` of the ticketing contract: 32 to 64 hexadecimal characters, a hash the platform makes. Never an address or a name. */
  sub: string
  /** When the issuer made it and when it stops being good, in seconds since 1970. */
  iat: number
  exp: number
  /** One value per token, kept until the token has expired, so a token cannot be used twice. */
  jti: string
}

export type HandoffRefusal =
  | 'not_configured'
  | 'malformed'
  | 'unknown_issuer'
  | 'bad_signature'
  | 'bad_claims'
  | 'unsupported_version'
  | 'wrong_audience'
  | 'issuer_mismatch'
  | 'too_long'
  | 'not_yet_valid'
  | 'expired'

export type HandoffVerdict = { ok: true; claim: HandoffClaim } | { ok: false; reason: HandoffRefusal }

const ISSUER = /^[a-z0-9][a-z0-9-]{1,31}$/
const B64 = /^[A-Za-z0-9_-]{1,700}$/
const CUSTOMER_REF = /^[0-9a-f]{32,64}$/
const JTI = /^[A-Za-z0-9_-]{16,64}$/

/** The issuer keys: `SCENA_ISSUER_KEYS` is a JSON object, the issuer's name to its key (at least 32 characters). Anything else, or a missing variable, is no keys at all. */
export function issuerKeysFromEnv(env: Record<string, string | undefined>): ReadonlyMap<string, string> {
  const keys = new Map<string, string>()
  const raw = (env.SCENA_ISSUER_KEYS ?? '').trim()
  if (raw === '') return keys
  try {
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return keys
    for (const [iss, key] of Object.entries(parsed)) if (ISSUER.test(iss) && typeof key === 'string' && key.length >= ISSUER_MIN_SECRET_CHARS) keys.set(iss, key)
  } catch {
    return keys
  }
  return keys
}

const messageOf = (iss: string, payload: string): string => `platforma|${iss}.${payload}`

/** Signs a token. The issuer side: in the demo the stand-in shop calls it; a real platform would do the same in its own language. */
export async function signHandoff(key: string, claim: HandoffClaim): Promise<string> {
  const ordered = { v: claim.v, iss: claim.iss, aud: claim.aud, sub: claim.sub, iat: claim.iat, exp: claim.exp, jti: claim.jti }
  const payload = toBase64Url(new TextEncoder().encode(JSON.stringify(ordered)))
  return `${claim.iss}.${payload}.${await sign(key, messageOf(claim.iss, payload))}`
}

/** The claims of a token made now: good for the longest time the rule allows. */
export const handoffClaim = (iss: string, customerRef: string, jti: string, nowSeconds: number): HandoffClaim => ({
  v: HANDOFF_VERSION,
  iss,
  aud: HANDOFF_AUDIENCE,
  sub: customerRef,
  iat: nowSeconds,
  exp: nowSeconds + HANDOFF_MAX_LIFETIME_SECONDS,
  jti,
})

const DUMMY_KEY = 'no-such-issuer-so-the-work-is-the-same-as-for-a-real-one'

/**
 * Whether a token is good: a known issuer, a signature that matches (checked before anything inside the token is read, in constant time), the claims
 * exactly those of this version, for this audience, issued no later than now and not yet expired, living no longer than a minute.
 * Does not look at whether the token was used before: `consumeHandoff` does, inside the store job that also opens the session.
 */
export async function verifyHandoff(keys: ReadonlyMap<string, string>, token: string | null | undefined, nowSeconds: number): Promise<HandoffVerdict> {
  if (keys.size === 0) return { ok: false, reason: 'not_configured' }
  if (typeof token !== 'string' || token.length === 0 || token.length > HANDOFF_MAX_TOKEN_CHARS) return { ok: false, reason: 'malformed' }
  const parts = token.split('.')
  if (parts.length !== 3) return { ok: false, reason: 'malformed' }
  const [iss, payload, given] = parts
  if (!ISSUER.test(iss) || !B64.test(payload) || !B64.test(given)) return { ok: false, reason: 'malformed' }
  const key = keys.get(iss)
  // an issuer that is not known does the same work as one that is, so the time says nothing about which names exist
  const matches = await signatureOk(key ?? DUMMY_KEY, messageOf(iss, payload), given)
  if (key === undefined) return { ok: false, reason: 'unknown_issuer' }
  if (!matches) return { ok: false, reason: 'bad_signature' }

  const text = fromBase64Url(payload)
  let raw: unknown
  try {
    raw = text === null ? null : JSON.parse(text)
  } catch {
    return { ok: false, reason: 'malformed' }
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return { ok: false, reason: 'bad_claims' }
  const c = raw as Record<string, unknown>
  const names = Object.keys(c)
  if (names.length !== HANDOFF_FIELDS.length || !HANDOFF_FIELDS.every((f) => f in c)) return { ok: false, reason: 'bad_claims' }
  if (c.v !== HANDOFF_VERSION) return { ok: false, reason: typeof c.v === 'number' ? 'unsupported_version' : 'bad_claims' }
  if (c.aud !== HANDOFF_AUDIENCE) return { ok: false, reason: typeof c.aud === 'string' ? 'wrong_audience' : 'bad_claims' }
  if (c.iss !== iss) return { ok: false, reason: 'issuer_mismatch' }
  const { sub, jti, iat, exp } = c
  if (typeof sub !== 'string' || !CUSTOMER_REF.test(sub) || typeof jti !== 'string' || !JTI.test(jti)) return { ok: false, reason: 'bad_claims' }
  if (typeof iat !== 'number' || typeof exp !== 'number' || !Number.isSafeInteger(iat) || !Number.isSafeInteger(exp)) return { ok: false, reason: 'bad_claims' }
  if (exp <= iat || exp - iat > HANDOFF_MAX_LIFETIME_SECONDS) return { ok: false, reason: 'too_long' }
  if (iat > nowSeconds + HANDOFF_SKEW_SECONDS) return { ok: false, reason: 'not_yet_valid' }
  if (exp <= nowSeconds) return { ok: false, reason: 'expired' }
  return { ok: true, claim: { v: HANDOFF_VERSION, iss, aud: HANDOFF_AUDIENCE, sub, iat, exp, jti } }
}

/**
 * Remembers that this token was used. True the first time, false for any later one: a token cannot open two sessions. What is remembered is the
 * issuer and the `jti` and the instant the token expires, nothing about the customer; a row is dropped once its token could no longer pass anyway.
 * Call it inside the store job that opens the session, after every other check, so a token that fails for another reason is not spent.
 */
export function consumeHandoff(store: Store, claim: Pick<HandoffClaim, 'iss' | 'jti' | 'exp'>, now: Date): boolean {
  const seconds = Math.floor(now.getTime() / 1000)
  for (const [id, row] of [...store.handoffSeen.entries()]) if (row.exp + HANDOFF_SKEW_SECONDS < seconds) store.handoffSeen.delete(id)
  const id = `${claim.iss}:${claim.jti}`
  if (store.handoffSeen.has(id)) return false
  store.handoffSeen.set(id, { id, exp: claim.exp, seen_at: now.toISOString() })
  return true
}
