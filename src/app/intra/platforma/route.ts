import { NextResponse } from 'next/server'
import { clientSub, ROLE_COOKIE, ROLE_SESSION_SECONDS, signRoleSession, type RoleClaim } from '../../../domain/acces/token'
import { consumeHandoff, HANDOFF_FIELD, HANDOFF_MAX_BODY_CHARS, HANDOFF_NEXT_FIELD, issuerKeysFromEnv, verifyHandoff, type HandoffRefusal } from '../../../domain/acces/handoff'
import { roleAllowsPath, roleHome } from '../../../domain/acces/paths'
import { ticketing } from '../../../domain/platform'
import { roleSecret, safeNext } from '../../../lib/gate'
import { translator, type Key } from '../../../lib/i18n'
import { getLang } from '../../../lib/i18n/server'
import { noticeHtml } from '../../../lib/notice-page'
import { withStore } from '../../../twin/request'

const HEADERS = { 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' }

/** What the visitor is told. Few words on purpose: a refusal never says which part of the token was wrong, only the cases a person can act on. */
type Kind = 'invalid' | 'expired' | 'used' | 'unknown' | 'unconfigured' | 'unavailable' | 'method'
const STATUS: Record<Kind, number> = { invalid: 403, expired: 403, used: 403, unknown: 403, unconfigured: 503, unavailable: 503, method: 405 }

async function refuse(kind: Kind, why: string): Promise<Response> {
  const lang = await getLang()
  const t = translator(lang)
  // the reason goes to the log as a word; the token, the customer and the key never do
  console.warn(JSON.stringify({ evt: 'handoff', refused: why }))
  return new Response(noticeHtml(t(`hand.refuse.${kind}.title` as Key), t(`hand.refuse.${kind}.body` as Key), lang), {
    status: STATUS[kind],
    headers: { ...HEADERS, ...(kind === 'method' ? { Allow: 'POST' } : {}), 'Content-Type': 'text/html; charset=utf-8' },
  })
}

const kindOf = (reason: HandoffRefusal): Kind => (reason === 'not_configured' ? 'unconfigured' : reason === 'expired' ? 'expired' : 'invalid')

/**
 * Where the visitor goes after entering: the page the form asked for if it is a page on this site that a client session may open, else the client's own home.
 * Only a path is ever taken (`safeNext` refuses anything that could be read as another site) and it is checked against the client's reach, so the target can neither leave the site nor open a page of another role.
 */
function targetOf(request: Request, claim: RoleClaim, asked: string | null): URL {
  const here = new URL(request.url)
  const home = new URL(roleHome(claim), here)
  const path = safeNext(asked)
  if (path === '/') return home
  const target = new URL(path, here)
  return target.origin === here.origin && roleAllowsPath(claim, target.pathname) ? target : home
}

/** A link that was opened, not posted: the token is never taken from an address, so it says how to do it and does nothing else. */
export async function GET(): Promise<Response> {
  return refuse('method', 'get')
}

/**
 * The hand-off from the organiser's platform (`docs/CONTRACT-INTEGRARE.md`, section 15): a form posted with a signed token (`jeton`) and, optionally, the page to open (`inapoi`).
 * A good token, used for the first time, starts a client session for the customer it names. Nothing about the customer travels in the request but the opaque `customer_ref` inside the token.
 * Without a secret for the sessions or without an issuer key the route refuses: there is no unsigned way in.
 */
export async function POST(request: Request): Promise<Response> {
  const secret = roleSecret(process.env)
  const keys = issuerKeysFromEnv(process.env)
  if (!secret || keys.size === 0) return refuse('unconfigured', 'not_configured')
  if (!(request.headers.get('content-type') ?? '').toLowerCase().startsWith('application/x-www-form-urlencoded')) return refuse('invalid', 'media_type')
  const declared = Number(request.headers.get('content-length') ?? '0')
  if (Number.isFinite(declared) && declared > HANDOFF_MAX_BODY_CHARS) return refuse('invalid', 'too_large')
  const text = await request.text()
  if (text.length > HANDOFF_MAX_BODY_CHARS) return refuse('invalid', 'too_large')
  const form = new URLSearchParams(text)

  const at = new Date()
  const verdict = await verifyHandoff(keys, form.get(HANDOFF_FIELD), Math.floor(at.getTime() / 1000))
  if (!verdict.ok) return refuse(kindOf(verdict.reason), verdict.reason)
  const { claim } = verdict

  let entered: { ok: true; email: string } | { ok: false; kind: Kind }
  try {
    entered = await withStore((store): { ok: true; email: string } | { ok: false; kind: Kind } => {
      const customer = ticketing(store).customerByRef(claim.sub)
      if (!customer) return { ok: false, kind: 'unknown' }
      // last, so a token that is refused for any other reason is not spent
      if (!consumeHandoff(store, claim, at)) return { ok: false, kind: 'used' }
      return { ok: true, email: customer.email }
    })
  } catch {
    return refuse('unavailable', 'store')
  }
  if (!entered.ok) return refuse(entered.kind, entered.kind)

  const session: RoleClaim = { role: 'client', sub: clientSub(entered.email) }
  const response = NextResponse.redirect(targetOf(request, session, form.get(HANDOFF_NEXT_FIELD)), { status: 303, headers: HEADERS })
  response.cookies.set(ROLE_COOKIE, await signRoleSession(secret, session, Math.floor(at.getTime() / 1000) + ROLE_SESSION_SECONDS), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: ROLE_SESSION_SECONDS,
  })
  return response
}
