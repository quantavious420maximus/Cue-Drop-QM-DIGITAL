import { append } from '../journal'
import { holderName } from '../oameni/holder'
import { linkIdOf, postIdOf, postSub, type RoleClaim } from '../acces/token'
import type { Store } from '../store'
import type { Result } from '../structura/types'
import { HOUR, nextTerenId, patchTeren, terenState } from './state'
import type { EntryLink } from './types'

/**
 * Most phone links one list keeps. The list is part of the one-row store that every request reads and writes whole, so it is kept short: the demo event's
 * 200 are plenty for the posts a shift needs. A prepared event invites everyone of its organigram (the largest template has 959 posts), so its own list
 * keeps up to `EVENT_LINK_ROOM`; with the invitation, the badge and the journal lines that go with them, a full event of 959 people weighs about 1.9 MB measured
 * (1.0 MB its record, 0.9 MB its journal lines), and 3 events at most (`MAX_EVENTS`) can exist. An invitation past the room is refused with `TOO_MANY_LINKS`; the list never drops a live link to make room.
 */
export const LINK_ROOM = 200
export const EVENT_LINK_ROOM = 1000

/** The room of the list of this store: the event's own for a prepared event, the demo event's otherwise. */
export const linkRoom = (store: Store): number => (store.eventId === undefined ? LINK_ROOM : EVENT_LINK_ROOM)

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

/** Whether a session may still be used: one that did not come through a link is not this list's business; one that did needs its link to exist, not be revoked and not be past its end. */
export function claimLive(store: Store, claim: Pick<RoleClaim, 'role' | 'sub'>, now: Date): boolean {
  const id = linkIdOf(claim)
  if (!id) return true
  const state = terenState(store)
  const link = state.links.find((l) => l.id === id)
  return !!link && !state.revoked.includes(id) && Date.parse(link.expires_at) > now.getTime() && link.post_id === postIdOf(claim)
}

/** The end of the shift of a post, as a default expiry of its link: the next end of A (15:00), B (23:00), C (07:00) or birou (18:00), at least 30 minutes away, at most 14 hours. */
export function shiftEnd(store: Store, postId: string, now: Date): Date {
  const shift = store.posts.get(postId)?.shift ?? 'A'
  const end = shift === 'A' ? 15 : shift === 'B' ? 23 : shift === 'C' ? 7 : 18
  const d = new Date(now)
  d.setUTCHours(end, 0, 0, 0)
  while (d.getTime() - now.getTime() < 30 * 60_000) d.setUTCDate(d.getUTCDate() + 1)
  return new Date(Math.min(d.getTime(), now.getTime() + 14 * HOUR))
}

/** Issues a link for a post: the signed token carries the link's id, and the id goes on the list. */
export function issueLink(store: Store, postId: string, issuedBy: string, expiresAt: Date, now: Date): Result<{ link: EntryLink; sub: string }> {
  if (!store.posts.has(postId)) return fail('POST_NOT_FOUND', 'Postul nu există.')
  const ms = expiresAt.getTime()
  if (!Number.isFinite(ms) || ms <= now.getTime() + 60_000) return fail('BAD_EXPIRY', 'Expirarea trebuie să fie peste cel puțin un minut.')
  if (ms > now.getTime() + 48 * HOUR) return fail('BAD_EXPIRY', 'Un link ține cel mult 48 de ore.')
  const state = terenState(store)
  const link: EntryLink = { id: nextTerenId(store, 'link'), post_id: postId, issued_at: now.toISOString(), expires_at: expiresAt.toISOString(), issued_by: issuedBy, last_seen_at: null }
  // dead links leave the list a day after they ended
  const keep = state.links.filter((l) => now.getTime() - Date.parse(l.expires_at) < 24 * HOUR).slice(-linkRoom(store))
  patchTeren(store, { links: [...keep, link], revoked: state.revoked.filter((id) => keep.some((l) => l.id === id)) })
  append(store, { type: 'teren.link_issued', actor: null, subject: `link:${link.id}`, data: { link_id: link.id, post_id: postId, by: issuedBy }, synthetic: true }, now)
  return { ok: true, value: { link, sub: postSub(postId, link.id) } }
}

export function revokeLink(store: Store, linkId: string, by: string, now: Date): Result<EntryLink> {
  const state = terenState(store)
  const link = state.links.find((l) => l.id === linkId)
  if (!link) return fail('NOT_FOUND', 'Linkul nu există.')
  if (!state.revoked.includes(linkId)) patchTeren(store, { revoked: [...state.revoked, linkId] })
  append(store, { type: 'teren.link_revoked', actor: null, subject: `link:${linkId}`, data: { link_id: linkId, post_id: link.post_id, by }, synthetic: true }, now)
  return { ok: true, value: link }
}

/** Notes that the page of a link was open: the last-seen time only, written with the heartbeat. No device is fingerprinted. */
export function noteSeen(store: Store, claim: Pick<RoleClaim, 'role' | 'sub'>, now: Date): void {
  const id = linkIdOf(claim)
  if (!id) return
  const state = terenState(store)
  if (!state.links.some((l) => l.id === id)) return
  patchTeren(store, { links: state.links.map((l) => (l.id === id ? { ...l, last_seen_at: now.toISOString() } : l)) })
}

export interface LinkRow {
  id: string
  post_id: string
  post: string
  holder: string
  department: string
  issued_at: string
  expires_at: string
  last_seen_at: string | null
  active: boolean
}

/** The links on the list: active first. The scope of the caller decides which posts. */
export function linkRows(store: Store, allowed: (postId: string) => boolean, now: Date): LinkRow[] {
  const state = terenState(store)
  return state.links
    .filter((l) => allowed(l.post_id))
    .map((l): LinkRow => {
      const p = store.posts.get(l.post_id)
      return { id: l.id, post_id: l.post_id, post: p?.title ?? l.post_id, holder: p ? holderName(store, p.id).name : '', department: store.departments.get(p?.department_id ?? '')?.name ?? '', issued_at: l.issued_at, expires_at: l.expires_at, last_seen_at: l.last_seen_at, active: !state.revoked.includes(l.id) && Date.parse(l.expires_at) > now.getTime() }
    })
    .sort((a, b) => Number(b.active) - Number(a.active) || b.issued_at.localeCompare(a.issued_at))
}
