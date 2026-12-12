import { recordOpen, looksLikeSession } from '../domain/bucla/track'
import type { Store } from '../domain/store'
import { translate } from './i18n'
import type { Lang } from './i18n/lang'
import { noticeHtml } from './notice-page'
import { sign, signatureOk } from '../domain/acces/crypto'
import { looksLikeCode } from '../domain/bucla/links'

/** The random id of a browser, kept by our own cookie: it only tells one visit of the same browser from another's, inside an hour. */
export const BUCLA_SESSION_COOKIE = 'scena_sid'
/** The code of the tracked link the shopper came through, signed together with the session that opened it (`<code>.<signature>`). The cart takes it at the first thing put in it, and only if the session has a counted open behind it. */
export const ATTR_COOKIE = 'scena_attr'
const DAY = 60 * 60 * 24
export const SHOP = '/magazin'

export interface OpenDeps {
  now: () => Date
  withStore: <T>(job: (store: Store) => T) => Promise<T>
  lang: () => Promise<Lang>
  secure: boolean
  /** The key the attribution cookie is signed with (the session secret). Null when none is configured: then no attribution cookie is set. */
  secret: string | null
  newSession?: () => string
}

/** One cookie out of a `Cookie` header. */
export function cookieOf(header: string | null, name: string): string | undefined {
  for (const part of (header ?? '').split(';')) {
    const at = part.indexOf('=')
    if (at > 0 && part.slice(0, at).trim() === name) return part.slice(at + 1).trim()
  }
  return undefined
}

/** The value of the attribution cookie: the code and a signature over the code and the session, so it cannot be made up or carried to another browser. */
export async function signAttribution(secret: string, code: string, session: string): Promise<string> {
  return `${code}.${await sign(secret, `atribuire|${code}|${session}`)}`
}

/** The code inside an attribution cookie, or null when it is missing, malformed or not signed for this session. */
export async function verifyAttribution(secret: string | null, value: string | undefined, session: string | undefined): Promise<string | null> {
  if (!secret || !value || !session) return null
  const dot = value.indexOf('.')
  if (dot < 1) return null
  const code = value.slice(0, dot)
  if (!looksLikeCode(code)) return null
  return (await signatureOk(secret, `atribuire|${code}|${session}`, value.slice(dot + 1))) ? code : null
}

/** What the shop takes from a request: the verified code and the session that opened it, or null. The store still has to hold a counted open for them. */
export async function readAttribution(secret: string | null, jar: { get(name: string): { value: string } | undefined }): Promise<{ code: string; session: string } | null> {
  const session = jar.get(BUCLA_SESSION_COOKIE)?.value
  const code = await verifyAttribution(secret, jar.get(ATTR_COOKIE)?.value, session)
  return code && session ? { code, session } : null
}

const setCookie = (name: string, value: string, maxAge: number, secure: boolean): string => `${name}=${value}; Max-Age=${maxAge}; Path=/; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`

/**
 * `/c/<code>`: a visit to the tracked link of a clip. It counts the visit when the rule says so, remembers the code in a cookie of ours so the cart
 * can take it, and sends the visitor to the shop. A link of a clip that is not approved (or was stopped, or does not exist) shows a plain page, sets
 * nothing and counts nothing. No address is read, no header is stored: the only things written are the random session id and a counted open.
 */
export async function handleTrackedOpen(request: Request, code: string, deps: OpenDeps): Promise<Response> {
  const cookie = request.headers.get('cookie')
  const had = cookieOf(cookie, BUCLA_SESSION_COOKIE)
  const session = looksLikeSession(had) ? had : (deps.newSession ?? (() => crypto.randomUUID()))()
  const outcome = await deps.withStore((store) => recordOpen(store, { code, session }, deps.now()))
  if (outcome.kind === 'inactive') {
    const lang = await deps.lang()
    return new Response(noticeHtml(translate(lang, 'bu.gone.title'), translate(lang, 'bu.gone.text'), lang), {
      status: 404,
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store' },
    })
  }
  const headers = new Headers({ Location: SHOP, 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' })
  headers.append('Set-Cookie', setCookie(BUCLA_SESSION_COOKIE, session, DAY, deps.secure))
  if (deps.secret) headers.append('Set-Cookie', setCookie(ATTR_COOKIE, await signAttribution(deps.secret, outcome.code, session), 7 * DAY, deps.secure))
  return new Response(null, { status: 303, headers })
}
