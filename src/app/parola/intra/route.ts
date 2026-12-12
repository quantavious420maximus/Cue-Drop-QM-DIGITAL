import { NextResponse } from 'next/server'
import { gateConfig, GATE_COOKIE, LOGIN_PATH, passwordMatches, safeNext, SESSION_SECONDS, signSession } from '../../../lib/gate'
import { noticeHtml } from '../../../lib/notice-page'
import { AttemptLimiter, clientIp } from '../../../lib/limiter'
import { cookieFrom } from '../../../lib/access'
import { afterLogin, START_COOKIE } from '../../../lib/start'

const limiter = new AttemptLimiter()

const HEADERS = { 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store' }

/** The login form posts here. Five wrong passwords from one address in ten minutes get a 429. */
export async function POST(request: Request): Promise<Response> {
  const config = gateConfig(process.env)
  if (config.mode === 'broken') return new Response('Site-ul nu este configurat.', { status: 503, headers: HEADERS })
  const form = await request.formData().catch(() => null)
  const back = safeNext(String(form?.get('inapoi') ?? ''))
  if (config.mode === 'off') return NextResponse.redirect(new URL(back, request.url), { status: 303, headers: HEADERS })

  const ip = clientIp(request.headers)
  const now = Date.now()
  if (limiter.isLimited(ip, now)) {
    return new Response(noticeHtml('Prea multe încercări', 'Încearcă din nou peste zece minute.'), {
      status: 429,
      headers: { ...HEADERS, 'Content-Type': 'text/html; charset=utf-8', 'Retry-After': '600' },
    })
  }

  const given = String(form?.get('parola') ?? '').slice(0, 200)
  if (!(await passwordMatches(config.secret, given, config.password))) {
    limiter.recordFailure(ip, now)
    const to = new URL(LOGIN_PATH, request.url)
    to.searchParams.set('eroare', '1')
    if (back !== '/') to.searchParams.set('inapoi', back)
    return NextResponse.redirect(to, { status: 303, headers: HEADERS })
  }

  limiter.clear(ip)
  const response = NextResponse.redirect(new URL(afterLogin(back, cookieFrom(request.headers.get('cookie'), START_COOKIE)), request.url), { status: 303, headers: HEADERS })
  response.cookies.set(GATE_COOKIE, await signSession(config.secret, Math.floor(now / 1000) + SESSION_SECONDS), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_SECONDS,
  })
  return response
}
