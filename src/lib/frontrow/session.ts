import { cookies } from 'next/headers'
import { ROLE_COOKIE, ROLE_SESSION_SECONDS, signRoleSession } from '../../domain/acces/token'
import { fanIdOf, fanSub } from '../../domain/frontrow/actor'
import { memberActorOf } from '../../domain/frontrow/binding'
import { signRemembered, verifyRemembered, REMEMBERED_TTL_SECONDS } from '../../domain/frontrow/remembered'
import { signTries, verifyTries } from '../../domain/frontrow/tries'
import type { Actor, AttemptWindow, Fan, FrontrowState } from '../../domain/frontrow/state'
import { roleSecret } from '../gate'
import { normaliseRefCode } from '../../domain/frontrow/referrals'
import { currentRoleClaim } from '../session'

/** The cookie that keeps the failed entries of this browser (signed with the same secret as the role sessions). */
export const TRY_COOKIE = 'scena_fr_incercari'
const base = { path: '/', httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production' }
const nowSeconds = () => Math.floor(Date.now() / 1000)

/**
 * The fan of this request on the given state: the profile the session names (the code path), or the profile tied to the buyer of the session (the account path), or null.
 * The password session (the owner) is not looked at: the owner is not a fan. A staff, artist or post session never is a fan.
 */
export async function currentFanIn(state: FrontrowState): Promise<Actor | null> {
  return memberActorOf(state, await currentRoleClaim())
}

/** The cookie that remembers which profile this browser entered as with a code (see `domain/frontrow/remembered.ts`). */
export const FAN_COOKIE = 'scena_fr_fan'
/** The cookie that says the offer to link was declined, so it is made once. */
export const LINK_NO_COOKIE = 'scena_fr_leaga_nu'

/** Makes the fan's session: a `client` role session whose subject names the fan, and remembers the profile in this browser. False when the site has no session secret. */
export async function startFan(fan: Pick<Fan, 'id' | 'codeHash'>): Promise<boolean> {
  const secret = roleSecret(process.env)
  if (!secret) return false
  const jar = await cookies()
  jar.set(ROLE_COOKIE, await signRoleSession(secret, { role: 'client', sub: fanSub(fan.id) }, nowSeconds() + ROLE_SESSION_SECONDS), { ...base, maxAge: ROLE_SESSION_SECONDS })
  jar.set(FAN_COOKIE, await signRemembered(secret, fan, nowSeconds()), { ...base, maxAge: REMEMBERED_TTL_SECONDS })
  jar.delete(LINK_NO_COOKIE)
  return true
}

/** The profile this browser entered as with a code and that is not tied to an account yet, if the cookie still names it. */
export async function rememberedFan(state: FrontrowState): Promise<Fan | null> {
  const secret = roleSecret(process.env)
  if (!secret) return null
  return verifyRemembered(secret, (await cookies()).get(FAN_COOKIE)?.value, state, nowSeconds())
}

/** The raw cookie and the secret, read before a write job so the job itself touches no request state. */
export async function rememberedCookie(): Promise<{ secret: string; value: string | undefined } | null> {
  const secret = roleSecret(process.env)
  return secret ? { secret, value: (await cookies()).get(FAN_COOKIE)?.value } : null
}

export async function linkDeclined(): Promise<boolean> {
  return (await cookies()).get(LINK_NO_COOKIE)?.value === '1'
}

export async function declineLink(): Promise<void> {
  ;(await cookies()).set(LINK_NO_COOKIE, '1', { ...base, maxAge: REMEMBERED_TTL_SECONDS })
}

export async function forgetRemembered(): Promise<void> {
  const jar = await cookies()
  jar.delete(FAN_COOKIE)
  jar.delete(LINK_NO_COOKIE)
}

/**
 * Ends the fan's own session (the code path). A session of any other role in the cookie is left alone: a buyer stays signed in to the shop, and a staff, artist or
 * organiser session is never touched. Returns whether a fan session was ended.
 */
export async function endFan(): Promise<boolean> {
  if (!fanIdOf(await currentRoleClaim())) return false
  const jar = await cookies()
  jar.delete(ROLE_COOKIE)
  jar.delete(FAN_COOKIE)
  jar.delete(LINK_NO_COOKIE)
  return true
}

export async function readTries(): Promise<AttemptWindow> {
  const secret = roleSecret(process.env)
  return secret ? verifyTries(secret, (await cookies()).get(TRY_COOKIE)?.value, nowSeconds()) : { start: 0, count: 0 }
}

export async function writeTries(w: AttemptWindow): Promise<void> {
  const secret = roleSecret(process.env)
  const jar = await cookies()
  if (!secret || w.count === 0) return void jar.delete(TRY_COOKIE)
  jar.set(TRY_COOKIE, await signTries(secret, w, nowSeconds()), { ...base, maxAge: 3600 })
}

/** The cookie that remembers, until the friend enters, whose personal link brought them (`/frontrow/r/<code>`). The code only says who invited; it is not a secret. */
export const REF_COOKIE = 'scena_fr_invitat'

export async function readRef(): Promise<string | null> {
  const code = normaliseRefCode((await cookies()).get(REF_COOKIE)?.value ?? '')
  return code.length === 7 ? code : null
}

export async function clearRef(): Promise<void> {
  ;(await cookies()).delete(REF_COOKIE)
}
