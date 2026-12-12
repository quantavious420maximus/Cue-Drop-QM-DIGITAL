import { append } from '../journal'
import type { Store } from '../store'
import { resolveLink } from './links'
import type { LinkOpen } from './types'

/**
 * The rule that keeps repeats out of the count: one open per session, per clip, per hour. A session is the random id the browser keeps in a cookie of
 * ours. An open counts when the same session has no counted open of the same clip in the last hour; the hour runs from the last counted open.
 */
export const OPEN_WINDOW_MS = 3_600_000
/** However many sessions come, a clip takes at most this many new counted opens an hour. */
export const OPEN_CAP_PER_CLIP_HOUR = 120
/** The most counted opens the store keeps in all (the store is one small row). Past it nothing more is counted, and the page says so. */
export const OPENS_STORED_MAX = 1000

const SESSION = /^[A-Za-z0-9-]{16,64}$/
export const looksLikeSession = (s: unknown): s is string => typeof s === 'string' && SESSION.test(s)

export type OpenOutcome =
  | { kind: 'counted'; clip_id: string; code: string; fan_id: string | null }
  /** The same session opened it inside the hour. */
  | { kind: 'repeat'; clip_id: string; code: string; fan_id: string | null }
  /** The hourly cap of the clip, or the store's cap, was reached. */
  | { kind: 'limited'; clip_id: string; code: string; fan_id: string | null }
  /** Not an approved clip, a wrong code or a session that is not one: nothing was counted and nothing was written. */
  | { kind: 'inactive' }

/** Records one visit to `/c/<code>`. Counts it, or says why not. Writes nothing for a visit that does not count. */
export function recordOpen(store: Store, input: { code: string; session: string }, now: Date): OpenOutcome {
  if (!looksLikeSession(input.session)) return { kind: 'inactive' }
  const hit = resolveLink(store, input.code)
  if (!hit) return { kind: 'inactive' }
  const { link, clip } = hit
  const base = { clip_id: clip.id, code: link.code, fan_id: link.fan_id }
  const since = now.getTime() - OPEN_WINDOW_MS
  let sameSession = false
  let thisHour = 0
  for (const o of store.buclaOpens.values()) {
    if (o.clip_id !== clip.id || Date.parse(o.at) <= since) continue
    thisHour++
    if (o.session === input.session) sameSession = true
  }
  if (sameSession) return { kind: 'repeat', ...base }
  if (thisHour >= OPEN_CAP_PER_CLIP_HOUR || store.buclaOpens.size >= OPENS_STORED_MAX) return { kind: 'limited', ...base }
  const seq = (store.counters.get('bucla_open_seq') ?? 0) + 1
  store.counters.set('bucla_open_seq', seq)
  const open: LinkOpen = { id: `o-${String(seq).padStart(5, '0')}`, ...base, session: input.session, at: now.toISOString() }
  store.buclaOpens.set(open.id, open)
  append(store, { type: 'bucla.open', actor: null, subject: `clip:${clip.id}`, data: { clip_id: clip.id }, synthetic: true }, now)
  return { kind: 'counted', ...base }
}

/** Whether this session has a counted open of this link: the only thing that lets a cart be attributed to a clip. A repeat inside the hour is not written, but the first open of the session is. */
export function hasCountedOpen(store: Store, code: string, session: string | null | undefined): boolean {
  if (!looksLikeSession(session)) return false
  const hit = resolveLink(store, code)
  if (!hit) return false
  for (const o of store.buclaOpens.values()) if (o.session === session && o.clip_id === hit.clip.id) return true
  return false
}
