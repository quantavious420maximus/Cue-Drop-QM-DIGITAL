import { deployedPosts } from '../control/deployments'
import type { Store } from '../store'
import type { Result } from '../structura/types'
import { arriveRequest, activeFor } from './dispatch'
import { CHECKIN_EVERY_MS } from './presence'
import { patchTeren, terenState } from './state'

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

/**
 * Where a post is, for „Sunt la post”: the place it was sent to when it is on a dispatch, else its own. Null when the place is not known
 * (then the button is not offered). No device location is read or kept: the place is the post's.
 */
export function workPlaceOf(store: Store, postId: string, now: Date): string | null {
  const post = store.posts.get(postId)
  if (!post) return null
  const id = deployedPosts(store, now).get(postId)?.work_point_id ?? post.work_point_id
  return store.workPoints.has(id) ? id : null
}

/** What a check-in needs, or why it cannot be made now. */
export function planCheckin(store: Store, postId: string, now: Date): Result<{ place: string }> {
  const place = workPlaceOf(store, postId, now)
  if (!place) return fail('NO_PLACE', 'Nu știm încă locul tău de lucru, deci nu poți da „Sunt la post”.')
  const last = terenState(store).presence[postId]?.checkin
  if (last && now.getTime() - Date.parse(last) < CHECKIN_EVERY_MS && now.getTime() >= Date.parse(last)) return fail('TOO_SOON', 'Ai dat deja „Sunt la post” acum un minut.')
  return { ok: true, value: { place } }
}

/** After the event went through the ingest handler: remembers the time, and counts as „ajuns” when it is the place the post was sent to. */
export function noteCheckin(store: Store, postId: string, place: string, now: Date): void {
  const state = terenState(store)
  const have = state.presence[postId]
  patchTeren(store, { presence: { ...state.presence, [postId]: { beat: have?.beat ?? now.toISOString(), checkin: now.toISOString() } } })
  const active = activeFor(store, postId, now)
  if (active && active.to_work_point_id === place) arriveRequest(store, postId, now, active.id)
}
