import { linkEntryCode, qrEpoch } from '../domain/acces/qr'
import type { InvitationRow } from '../domain/oameni/invitations'
import type { Store } from '../domain/store'
import { roleSecret } from './gate'
import { qrSvg } from './qr'

/** Invitations drawn with a QR code on a page; the rest keep their copy button. */
export const QR_ON_PAGE = 12

/**
 * The links of the open invitations: the same signed token the QR codes of `/qr` use, drawn for the moment of the page. Nothing is sent anywhere.
 * `origin` is the address the page was served from (a QR code needs the whole address).
 */
export async function inviteLinks(store: Store, rows: InvitationRow[], origin: string): Promise<Map<string, { path: string; svg: string | null }>> {
  const links = new Map<string, { path: string; svg: string | null }>()
  const secret = roleSecret(process.env)
  if (!secret) return links
  const epoch = qrEpoch(store)
  let drawn = 0
  for (const row of rows.filter((r) => r.open)) {
    const code = await linkEntryCode(secret, epoch, { id: row.link_id, post_id: row.post_id, expires_at: row.expires_at })
    const svg = drawn < QR_ON_PAGE ? await qrSvg(`${origin}${code.path}`) : null
    if (svg) drawn++
    links.set(row.id, { path: code.path, svg })
  }
  return links
}

/** The address the request came in on, behind a proxy or not. */
export function originOf(h: Headers): string {
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000'
  const proto = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https')
  return `${proto}://${host}`
}
