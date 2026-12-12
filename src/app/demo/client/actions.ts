'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { allows, NOT_AUTHORIZED } from '../../../domain/acces/access'
import { buyDemoTicket, demoTicketOf } from '../../../domain/acces/demo-client'
import { buyerOf, clientSub, ROLE_COOKIE, ROLE_SESSION_SECONDS, signRoleSession } from '../../../domain/acces/token'
import { recordPick, validatePick } from '../../../domain/mesaj-artist/rules'
import { roleSecret } from '../../../lib/gate'
import { translate, type Key } from '../../../lib/i18n'
import { getLang } from '../../../lib/i18n/server'
import { mesajDeps } from '../../../lib/mesaj-artist-runtime'
import { buyerClipOp } from '../../../lib/mesaj-artist-server'
import { currentAccess } from '../../../lib/session'
import { withStore } from '../../../twin/request'

export type BuyState = { error: string } | null

/**
 * „Cumpără biletul (plată simulată)”: a new invented buyer buys the one-day ticket, the session remembers the buyer
 * (so the client may read and answer only about this buyer's ticket) and the visitor lands on „Biletul meu”.
 * A visitor who already has a ticket goes to it: a second press does not make a second buyer.
 * „Artistul tău preferat” is required and checked here, before anything is bought. The choice is kept with the ticket; when that artist's message is
 * approved, the real generation of the buyer's clip is asked for right after the purchase (a refusal of the video service never undoes the purchase:
 * the ticket page then says honestly what happened).
 */
export async function buyDemoAction(_prev: BuyState, form: FormData): Promise<BuyState> {
  const access = await currentAccess()
  if (!allows(access, 'client')) return { error: NOT_AUTHORIZED.message }
  const lang = await getLang()
  const artist = validatePick(form.get('artist'))
  if (!artist.ok) return { error: translate(lang, `ma.err.${artist.errors[0].code}` as Key) }
  const known = access?.kind === 'role' ? buyerOf(access.claim) : null
  const done = await withStore((store): { barcode: string; email: string } | { error: string } => {
    const barcode = known ? demoTicketOf(store, known) : null
    if (known && barcode) {
      recordPick(store, { barcode, artist: artist.value, lang }, new Date())
      return { barcode, email: known }
    }
    const r = buyDemoTicket(store, new Date())
    if (!r.ok) return { error: r.errors[0].message }
    recordPick(store, { barcode: r.value.barcode, artist: artist.value, lang }, new Date())
    return { barcode: r.value.barcode, email: r.value.buyer.email }
  })
  if ('error' in done) return { error: done.error }
  try {
    // asked as the buyer of this very ticket; an artist not approved yet, a missing key or a reached cap are answers, not errors of the purchase
    await buyerClipOp(access?.kind === 'role' ? { kind: 'role', claim: { role: 'client', sub: clientSub(done.email) } } : access, mesajDeps(), done.barcode)
  } catch {
    // the purchase stands whatever happened to the message
  }
  const secret = roleSecret(process.env)
  if (access?.kind === 'role' && secret) {
    const jar = await cookies()
    jar.set(ROLE_COOKIE, await signRoleSession(secret, { role: 'client', sub: clientSub(done.email) }, Math.floor(Date.now() / 1000) + ROLE_SESSION_SECONDS), {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: ROLE_SESSION_SECONDS,
    })
  }
  redirect(`/bilet/${done.barcode}`)
}
