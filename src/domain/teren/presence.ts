import type { Store } from '../store'
import { MIN, patchTeren, terenState } from './state'

/**
 * A post whose stored beat is this recent has `/eu` open and answers for real. The page beats every 30 s but the store is written only
 * when the stored beat is `BEAT_EVERY_MS` old, so the stored beat of an open page is at most about 120 s old: the window leaves room for that.
 */
export const LIVE_WINDOW_MS = 150_000
/** The stored beat is rewritten only when it is this old (or missing, or the post was not live): a faster call writes nothing. */
export const BEAT_EVERY_MS = 90_000
/** How far ahead of the server's clock a beat may be before it is not trusted. */
const SKEW_MS = 30_000
/** Check-ins of one post, at most once a minute. */
export const CHECKIN_EVERY_MS = MIN

/** Whether the post has an open `/eu` session at `now`. Pure read. */
export function presenceLive(store: Store, postId: string, now: Date): boolean {
  const p = terenState(store).presence[postId]
  if (!p) return false
  const age = now.getTime() - Date.parse(p.beat)
  return age >= 0 ? age <= LIVE_WINDOW_MS : age > -SKEW_MS
}

/**
 * The explicit heartbeat of the `/eu` page. Writes only when the post was not live (no beat, or one older than the window) or the stored beat
 * is older than 90 s; any call before that changes nothing, and so does a call that is not live-relevant. It drops the marks
 * of posts that have been quiet for ten minutes so the state stays small. Returns whether it wrote.
 */
export function heartbeat(store: Store, postId: string, now: Date): boolean {
  const state = terenState(store)
  const have = state.presence[postId]
  if (have && now.getTime() - Date.parse(have.beat) < BEAT_EVERY_MS && now.getTime() >= Date.parse(have.beat) && presenceLive(store, postId, now)) return false
  const presence: Record<string, (typeof state.presence)[string]> = {}
  for (const [id, p] of Object.entries(state.presence)) if (now.getTime() - Date.parse(p.beat) < 10 * MIN || (p.checkin && now.getTime() - Date.parse(p.checkin) < 10 * MIN)) presence[id] = p
  presence[postId] = { ...(have?.checkin ? { checkin: have.checkin } : {}), beat: now.toISOString() }
  patchTeren(store, { presence })
  return true
}
