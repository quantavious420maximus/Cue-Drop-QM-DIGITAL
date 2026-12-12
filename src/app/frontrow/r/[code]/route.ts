import { NextResponse, type NextRequest } from 'next/server'
import { fanByRefCode, normaliseRefCode } from '../../../../domain/frontrow/referrals'
import { readState } from '../../../../domain/frontrow/store'
import { REF_COOKIE } from '../../../../lib/frontrow/session'
import { readStore } from '../../../../twin/request'

const WEEK = 7 * 24 * 3600

/**
 * The personal link of a fan: `/frontrow/r/<code>`. It remembers who invited in a cookie and sends the friend to the entry page. The cookie
 * is used once, when the friend enters as a new fan (see `enterFanAction`); a code that belongs to nobody sets nothing.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const normal = normaliseRefCode(code)
  const known = normal.length === 7 && !!fanByRefCode(readState(await readStore()), normal)
  const res = NextResponse.redirect(new URL('/frontrow/intra', request.url), { status: 303, headers: { 'Cache-Control': 'no-store' } })
  if (known) res.cookies.set(REF_COOKIE, normal, { path: '/', httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: WEEK })
  return res
}
