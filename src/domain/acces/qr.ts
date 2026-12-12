import { append } from '../journal'
import type { Store } from '../store'
import { ROLE_LABEL, ROLES, type Role } from './roles'
import { ENTRY_TTL_SECONDS, postSub, signEntryToken, type RoleClaim } from './token'

/** What the person will see after scanning, in one line, for the projector. */
export const QR_LINE: Record<Role, string> = {
  client: 'Cumperi un bilet de test și vezi „Biletul meu” cum se schimbă.',
  artist: 'Ești artistul: îți vezi programul și anunți organizatorul că întârzii sau nu mai poți ajunge.',
  organizator: 'Ești organizatorul: vezi „Ce arde azi”, hotărăști și trimiți la echipă.',
  echipa: 'Ești în echipă: primești sarcinile și le marchezi ca preluate sau gata.',
  post: 'Ești un post al structurii: vezi Event Control numai pentru ce ține de tine.',
  marketing: 'Ești în echipa de marketing: faci clipuri în studio și aprobi clipurile fanilor.',
}

const EPOCH = 'qr_epoch'

/** The number every QR code carries. „Coduri noi” raises it, so a photo of an old screen no longer opens anything. */
export const qrEpoch = (store: Store): number => store.counters.get(EPOCH) ?? 0

export function rotateQr(store: Store, by: string, now: Date): number {
  const next = qrEpoch(store) + 1
  store.counters.set(EPOCH, next)
  append(store, { type: 'qr.rotated', actor: by, subject: 'qr', data: { epoch: next }, synthetic: true }, now)
  return next
}

export interface EntryCode {
  role: Role
  label: string
  line: string
  token: string
  /** Path of the entry route, to be put after the site's address. */
  path: string
}

/** The four general codes for the current epoch; the artist's carries the act. The code of a post (below) is made apart. */
export async function entryCodes(secret: string, epoch: number, now: Date, act: string): Promise<EntryCode[]> {
  const exp = Math.floor(now.getTime() / 1000) + ENTRY_TTL_SECONDS
  const claimFor = (role: Role): RoleClaim => ({ role, sub: role === 'artist' ? act : '-' })
  return Promise.all(
    ROLES.filter((r) => r !== 'post' && r !== 'marketing').map(async (role) => {
      const token = await signEntryToken(secret, claimFor(role), epoch, exp)
      return { role, label: ROLE_LABEL[role], line: QR_LINE[role], token, path: `/intra/${token}` }
    }),
  )
}

/** The marketing team's code, drawn on the team studio's settings for the organiser; it is not one of the four codes on the projector. */
export async function marketingEntryCode(secret: string, epoch: number, now: Date): Promise<EntryCode> {
  const exp = Math.floor(now.getTime() / 1000) + ENTRY_TTL_SECONDS
  const token = await signEntryToken(secret, { role: 'marketing', sub: '-' }, epoch, exp)
  return { role: 'marketing', label: ROLE_LABEL.marketing, line: QR_LINE.marketing, token, path: `/intra/${token}` }
}

/** The code of one post: whoever scans it opens Event Control for what that post is in charge of. */
export async function postEntryCode(secret: string, epoch: number, now: Date, postId: string): Promise<EntryCode> {
  const exp = Math.floor(now.getTime() / 1000) + ENTRY_TTL_SECONDS
  const token = await signEntryToken(secret, { role: 'post', sub: postSub(postId) }, epoch, exp)
  return { role: 'post', label: ROLE_LABEL.post, line: QR_LINE.post, token, path: `/intra/${token}` }
}

/** The code of one link made for a post: the same signed token every time it is drawn (its expiry is the link's), so the list on `/qr` can show it again. */
export async function linkEntryCode(secret: string, epoch: number, link: { id: string; post_id: string; expires_at: string }): Promise<EntryCode> {
  const token = await signEntryToken(secret, { role: 'post', sub: postSub(link.post_id, link.id) }, epoch, Math.floor(Date.parse(link.expires_at) / 1000))
  return { role: 'post', label: ROLE_LABEL.post, line: QR_LINE.post, token, path: `/intra/${token}` }
}
