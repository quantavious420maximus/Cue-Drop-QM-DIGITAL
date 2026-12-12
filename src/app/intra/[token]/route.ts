import { NextResponse } from 'next/server'
import { landingOf } from '../../../domain/departament/landing'
import { qrEpoch } from '../../../domain/acces/qr'
import { claimLive } from '../../../domain/teren/links'
import { linkIdOf, ROLE_COOKIE, ROLE_SESSION_SECONDS, signRoleSession, verifyEntryToken } from '../../../domain/acces/token'
import { roleSecret } from '../../../lib/gate'
import { noticeHtml } from '../../../lib/notice-page'
import { storeOfLink } from '../../../domain/evenimente/scoped'
import { acceptInvitation, invitationByLink } from '../../../domain/oameni/invitations'
import { readStore, withStore } from '../../../twin/request'

const HEADERS = { 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'no-store' }

const page = (status: number, title: string, text: string) =>
  new Response(noticeHtml(title, text), { status, headers: { ...HEADERS, 'Content-Type': 'text/html; charset=utf-8' } })

/** A QR code lands here. A good, current code starts a role session and sends the person to their page. */
export async function GET(request: Request, { params }: RouteContext<'/intra/[token]'>): Promise<Response> {
  const secret = roleSecret(process.env)
  if (!secret) return new Response('Site-ul nu este configurat.', { status: 503, headers: HEADERS })
  const { token } = await params
  const at = new Date()
  const now = at.getTime()
  const claim = await verifyEntryToken(secret, token, Math.floor(now / 1000))
  if (!claim) return page(403, 'Codul nu mai e valabil', 'Codul a expirat sau nu e corect. Cere organizatorului să arate ecranul cu codurile și scanează-l din nou.')
  const store = await readStore()
  if (claim.epoch !== qrEpoch(store)) return page(403, 'Codul a fost schimbat', 'Organizatorul a cerut coduri noi, iar cel vechi nu mai deschide nimic. Scanează codul de pe ecran.')

  // a link made for a post on `/qr`: it must be on the list, not revoked, not past its end
  // (a link of an invitation to a prepared event is read in that event's own store: its links are not on the list of the demo event)
  const linkStore = storeOfLink(store, linkIdOf(claim))
  if (linkIdOf(claim) && (!linkStore || !claimLive(linkStore, claim, at))) return page(403, 'Linkul nu mai e valabil', 'Linkul a fost oprit sau a expirat. Cere șefului tău un cod nou.')

  // the first entry through the link of an invitation made on the People page makes that person „activ”. Any later entry, and any link that is not an invitation, writes nothing.
  const linkId = linkIdOf(claim)
  if (linkId && linkStore && invitationByLink(linkStore, linkId)?.accepted_at === null) {
    try {
      await withStore((s) => {
        const target = storeOfLink(s, linkId)
        if (target) acceptInvitation(target, linkId, at)
      })
    } catch {
      // the person still gets in; the invitation is taken up on their next entry
    }
  }
  const response = NextResponse.redirect(new URL(landingOf(store, claim), request.url), { status: 303, headers: HEADERS })
  response.cookies.set(ROLE_COOKIE, await signRoleSession(secret, { role: claim.role, sub: claim.sub }, Math.floor(now / 1000) + ROLE_SESSION_SECONDS), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: ROLE_SESSION_SECONDS,
  })
  return response
}
