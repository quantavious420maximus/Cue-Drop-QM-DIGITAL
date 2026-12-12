/**
 * The password gate, as pure functions. It decides; the proxy only carries the decision out.
 * Everything here uses Web Crypto, so it runs in any runtime.
 */

import type { Access } from '../domain/acces/access'
import { hmac, sameBytes, sign, signatureOk } from '../domain/acces/crypto'
export { sameBytes }
import { roleAllowsPath } from '../domain/acces/paths'
import { verifyRoleSession, type RoleClaim } from '../domain/acces/token'

export const GATE_COOKIE = 'scena_acces'
/** A session lasts a week. */
export const SESSION_SECONDS = 7 * 24 * 60 * 60
export const LOGIN_PATH = '/parola'
const MIN_SECRET_LENGTH = 16

export interface GateEnv {
  NODE_ENV?: string
  SCENA_PASSWORD?: string
  SCENA_SESSION_SECRET?: string
}

export type GateConfig =
  | { mode: 'off' }
  | { mode: 'on'; password: string; secret: string }
  /** Production without a usable password or secret: nothing is served. */
  | { mode: 'broken' }

const clean = (v: string | undefined) => (v ?? '').trim()

/**
 * Production needs both SCENA_PASSWORD and a SCENA_SESSION_SECRET of at least 16 characters, or the site answers 503.
 * Outside production with no password the gate is off, so local testing needs nothing. A password without a secret
 * outside production works with a secret derived from the password, which is fine on one laptop.
 */
export function gateConfig(env: GateEnv): GateConfig {
  const password = clean(env.SCENA_PASSWORD)
  const secret = clean(env.SCENA_SESSION_SECRET)
  if (env.NODE_ENV === 'production') {
    return password !== '' && secret.length >= MIN_SECRET_LENGTH ? { mode: 'on', password, secret } : { mode: 'broken' }
  }
  if (password === '') return { mode: 'off' }
  return { mode: 'on', password, secret: secret !== '' ? secret : `dev-only:${password}` }
}

/** True when `given` is the password. Both sides are hashed first, so the comparison never depends on the password's length. */
export async function passwordMatches(secret: string, given: string, expected: string): Promise<boolean> {
  const [a, b] = await Promise.all([hmac(secret, `parola|${given}`), hmac(secret, `parola|${expected}`)])
  return sameBytes(a, b)
}

/** `<expiry in seconds>.<hmac over it>`. */
export async function signSession(secret: string, expiresAtSeconds: number): Promise<string> {
  return `${expiresAtSeconds}.${await sign(secret, `sesiune|${expiresAtSeconds}`)}`
}

export async function verifySession(secret: string, value: string | undefined, nowSeconds: number): Promise<boolean> {
  if (!value) return false
  const dot = value.indexOf('.')
  if (dot < 1) return false
  const expiry = Number(value.slice(0, dot))
  if (!Number.isSafeInteger(expiry)) return false
  if (value.slice(0, dot) !== String(expiry)) return false
  return (await signatureOk(secret, `sesiune|${expiry}`, value.slice(dot + 1))) && expiry > nowSeconds
}

/** Single identity decision for the proxy, pages and API. No store reads in the proxy. */
export async function sessionIdentity(config: GateConfig, owner: string | undefined, role: string | undefined, now: Date): Promise<Access | null> {
  if (config.mode === 'broken') return null
  const seconds = Math.floor(now.getTime() / 1000)
  if (config.mode === 'off' || await verifySession(config.secret, owner, seconds)) return { kind: 'owner' }
  const claim = await verifyRoleSession(config.secret, role, seconds)
  return claim ? { kind: 'role', claim } : null
}

export const isApiPath = (pathname: string): boolean => pathname === '/api' || pathname.startsWith('/api/')

/** Paths the cookie does not guard: the login page and its form, the framework's own files, the cron route, the ingest routes and the two bridge routes (each has its own secret). */
export function isExemptPath(pathname: string): boolean {
  return (
    pathname === LOGIN_PATH ||
    pathname.startsWith(`${LOGIN_PATH}/`) ||
    pathname.startsWith('/_next/') ||
    pathname === '/favicon.ico' ||
    pathname === '/api/cron' ||
    pathname.startsWith('/api/cron/') ||
    // machines send events here: the route checks a producer key of its own and answers 401 without one (503 when no keys are configured)
    pathname === '/api/ingest' ||
    pathname.startsWith('/api/ingest/') ||
    // a QR code's address: the signed code in it is the credential, and the route checks it
    pathname.startsWith('/intra/') ||
    // the session bridge of „Mesajul artistului”: a script on the owner's Mac calls these two routes with a key of their own and no cookie
    isBridgePath(pathname)
  )
}

/**
 * The two routes of the session bridge and nothing around them: the queue (`/api/punte/mesaj`) and one clip's script (`/api/punte/mesaj/<id>`, one
 * segment of letters, digits and hyphens). Each route checks `SCENA_BRIDGE_KEY` before anything else and answers 404 when it is not set.
 */
export const isBridgePath = (pathname: string): boolean => /^\/api\/punte\/mesaj(\/[A-Za-z0-9-]+)?$/.test(pathname)

/** A path to go back to after logging in: only a path on this site, never the login page itself. */
export function safeNext(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.includes('\\') || raw.startsWith(LOGIN_PATH) || /[\u0000-\u001f]/.test(raw)) return '/'
  try {
    const path = decodeURIComponent(new URL(raw, 'https://local.invalid').pathname)
    if (path.startsWith('//') || path.startsWith(LOGIN_PATH) || path.includes('\\') || /[\u0000-\u001f]/.test(path)) return '/'
    return raw
  } catch {
    return '/'
  }
}

export type GateDecision =
  | { action: 'allow' }
  /** Pages: send the visitor to the login page. */
  | { action: 'redirect'; to: string }
  /** API routes: 401. */
  | { action: 'unauthorized' }
  /** A role session on a page that is not its own: 403. (On an API route it is 401, like no session at all.) */
  | { action: 'forbidden' }
  /** Not configured in production: 503 on everything. */
  | { action: 'unavailable' }

// Only the introduction and default ticket catalogue are public. Keep server
// actions, draft catalogues and the rest of the application behind the gate.
function publicView(pathname: string, search: string) {
  return pathname === '/' ||
    (pathname === '/magazin' && !new URLSearchParams(search).has('magazin')) ||
    pathname === '/brand/beach-please.svg' ||
    pathname === '/orbit/mainstage.webp' ||
    /^\/crossing\/(?:(?:logo|mark|wordmark|planet)\.svg|icon-(?:180|192|512)\.png|horizon\.webp|social\.jpg|site\.webmanifest)$/.test(pathname) ||
    /^\/frontrow\/400\/(hoodie|feed3|festival|backstage)\.webp$/.test(pathname)
}

export interface GateInput {
  method?: string
  pathname: string
  search?: string
  /** The value of the session cookie, if the request has one. */
  cookie: string | undefined
  /** The value of the role cookie (a QR code was opened), if the request has one. */
  roleCookie?: string
  env: GateEnv
  now: Date
}

export async function decideGate({ pathname, method = 'GET', search = '', cookie, roleCookie, env, now }: GateInput): Promise<GateDecision> {
  const config = gateConfig(env)
  if (config.mode === 'broken') return { action: 'unavailable' }
  if (config.mode === 'off' || isExemptPath(pathname)) return { action: 'allow' }
  if ((method === 'GET' || method === 'HEAD') && publicView(pathname, search)) return { action: 'allow' }
  const access = await sessionIdentity(config, cookie, roleCookie, now)
  if (access?.kind === 'owner') return { action: 'allow' }
  if (access?.kind === 'role') {
    if (roleAllowsPath(access.claim, pathname)) return { action: 'allow' }
    return isApiPath(pathname) ? { action: 'unauthorized' } : { action: 'forbidden' }
  }
  if (isApiPath(pathname)) return { action: 'unauthorized' }
  const back = safeNext(`${pathname}${search}`)
  return { action: 'redirect', to: back === '/' ? LOGIN_PATH : `${LOGIN_PATH}?inapoi=${encodeURIComponent(back)}` }
}

export type { RoleClaim }

/** The key role codes and role sessions are signed with: the session secret. Outside production with no password there is no secret, so a fixed development one is used. Null when the site is not configured. */
export function roleSecret(env: GateEnv): string | null {
  const config = gateConfig(env)
  return config.mode === 'on' ? config.secret : config.mode === 'off' ? 'dev-only:fara-parola' : null
}
