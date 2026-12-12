import { cookies, headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { allows, canView, NOT_AUTHORIZED, ownsTicket, type Access, type PageScope } from '../domain/acces/access'
import type { Role } from '../domain/acces/roles'
import type { Store } from '../domain/store'
import { ROLE_COOKIE, verifyRoleSession, type RoleClaim } from '../domain/acces/token'
import { GATE_COOKIE, roleSecret } from './gate'
import { resolveAccess, sessionKeyOf } from './access'

/** Who is calling this server action. */
export async function currentAccess(): Promise<Access | null> {
  const jar = await cookies()
  return resolveAccess({ passwordCookie: jar.get(GATE_COOKIE)?.value, roleCookie: jar.get(ROLE_COOKIE)?.value, env: process.env, now: new Date() })
}

/**
 * The role session the cookie carries, whoever else is also signed in. `currentAccess` puts the password session first (the owner is everyone), which
 * hides the role the owner entered with; a page that is about that very entry (the page of an invited person) reads it here.
 */
export async function currentRoleClaim(): Promise<RoleClaim | null> {
  const secret = roleSecret(process.env)
  if (!secret) return null
  const jar = await cookies()
  return verifyRoleSession(secret, jar.get(ROLE_COOKIE)?.value, Math.floor(Date.now() / 1000))
}

export type Refusal = { error: string }

/** Null when the caller may do it; otherwise the refusal to send back. The owner always may. */
export async function refuseUnless(...roles: Role[]): Promise<Refusal | null> {
  return allows(await currentAccess(), ...roles) ? null : { error: NOT_AUTHORIZED.message }
}

/** Null when the caller is the owner (the password session). A role, the organiser's included, is refused: some things must not be in the hands of whoever scans a code. */
export async function refuseUnlessOwner(): Promise<Refusal | null> {
  return (await currentAccess())?.kind === 'owner' ? null : { error: NOT_AUTHORIZED.message }
}

/** Null when the caller owns the ticket. */
export async function refuseUnlessTicket(store: Store, barcode: string): Promise<Refusal | null> {
  return ownsTicket(store, await currentAccess(), barcode) ? null : { error: NOT_AUTHORIZED.message }
}

/** Null when the caller is that act's artist (or the owner). */
export async function refuseUnlessAct(act: string): Promise<Refusal | null> {
  const access = await currentAccess()
  const mine = access?.kind === 'owner' || (access?.kind === 'role' && access.claim.role === 'artist' && access.claim.sub === act)
  return mine ? null : { error: NOT_AUTHORIZED.message }
}

/** Whether this session may open the page; a page that is not its own does not exist for it. */
export async function mayView(store: Store, scope: PageScope, now: Date = new Date()): Promise<boolean> {
  return canView(store, await currentAccess(), scope, now)
}

/** At the start of a page: `notFound()` unless the session may see it. */
export async function requireView(store: Store, scope: PageScope, now: Date = new Date()): Promise<void> {
  if (!(await mayView(store, scope, now))) notFound()
}

/** The role and subject a page asks the live poll for. An organiser session may only read the organiser's events, wherever it is looking. */
export async function liveIdentity(wanted: { role: Role; subject?: string }): Promise<{ role: Role; subject?: string }> {
  const access = await currentAccess()
  return access?.kind === 'role' && access.claim.role === 'organizator' ? { role: 'organizator' } : wanted
}

/** What a rate limit counts this caller by: the session (see `sessionKeyOf`). */
export async function callerKey(): Promise<string> {
  const access = await currentAccess()
  const cookie = (await headers()).get('cookie')
  return access ? sessionKeyOf(access, cookie) : 'anonim'
}
