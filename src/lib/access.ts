import { createHash } from 'node:crypto'
import type { Access } from '../domain/acces/access'
import { ROLE_COOKIE } from '../domain/acces/token'
import { GATE_COOKIE, gateConfig, sessionIdentity, type GateEnv } from './gate'

export interface AccessInput {
  passwordCookie: string | undefined
  roleCookie: string | undefined
  env: GateEnv
  now: Date
}

/** Who is asking: the owner (a valid password session, or no gate in development), a role, or nobody. */
export async function resolveAccess({ passwordCookie, roleCookie, env, now }: AccessInput): Promise<Access | null> {
  return sessionIdentity(gateConfig(env), passwordCookie, roleCookie, now)
}

/** The value of one cookie in a `Cookie` header. */
export function cookieFrom(header: string | null | undefined, name: string): string | undefined {
  for (const part of (header ?? '').split(';')) {
    const i = part.indexOf('=')
    if (i <= 0 || part.slice(0, i).trim() !== name) continue
    try {
      return decodeURIComponent(part.slice(i + 1).trim())
    } catch {
      return undefined
    }
  }
  return undefined
}

export const accessFromHeaders = (cookieHeader: string | null | undefined, env: GateEnv, now: Date): Promise<Access | null> =>
  resolveAccess({ passwordCookie: cookieFrom(cookieHeader, GATE_COOKIE), roleCookie: cookieFrom(cookieHeader, ROLE_COOKIE), env, now })

/**
 * What a rate limit counts by: the session, not the role. The owner's password session and each role session have their own cookie, so each gets its own
 * counter (a short hash of the cookie, which is not kept anywhere and cannot be turned back into it). Two people with the password, or two scans of one
 * organiser code, no longer share one allowance. Without a cookie (development with the gate off) there is one shared bucket.
 */
export function sessionKeyOf(access: Access, cookieHeader: string | null | undefined): string {
  const cookie = access.kind === 'owner' ? cookieFrom(cookieHeader, GATE_COOKIE) : cookieFrom(cookieHeader, ROLE_COOKIE)
  const tag = cookie ? createHash('sha256').update(cookie).digest('hex').slice(0, 16) : 'nocookie'
  return `${access.kind === 'owner' ? 'owner' : `${access.claim.role}:${access.claim.sub}`}:${tag}`
}
