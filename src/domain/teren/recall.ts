import { controlState, prune, writeControl } from '../control/state'
import type { Store } from '../store'
import { patchTeren, terenState } from './state'

/**
 * Calls people back from where Event Control sent them: the stay of each post ends now, so on the map they walk the alleys back to their own
 * post, and the request they were sent on closes. A deployment that holds other people too is split, so only the ones named go back. Returns the
 * posts that were really away (the others were not, and nothing is done for them). Safe to run twice: the second run finds nobody away.
 */
export function recallPosts(store: Store, postIds: readonly string[], now: Date): string[] {
  const wanted = new Set(postIds)
  const state = prune(controlState(store), now)
  const t = now.getTime()
  const back = new Set<string>()
  const deployments = state.deployments.flatMap((d) => {
    // only a stay that has not ended yet can be cut short
    const live = Date.parse(d.started_at) <= t && t < Date.parse(d.until)
    const mine = live ? d.post_ids.filter((p) => wanted.has(p)) : []
    if (mine.length === 0) return [d]
    for (const p of mine) back.add(p)
    const rest = d.post_ids.filter((p) => !wanted.has(p))
    const ended = { ...d, post_ids: mine, until: now.toISOString() }
    return rest.length > 0 ? [{ ...d, post_ids: rest }, { ...ended, id: `${d.id}-r` }] : [ended]
  })
  // a person sent but not yet answered or not yet walking is simply withdrawn
  const asked = terenState(store).requests.filter((r) => wanted.has(r.post_id) && !r.answer && t < Date.parse(r.expires_at) + 60_000)
  for (const r of asked) back.add(r.post_id)
  if (back.size === 0) return []
  writeControl(store, { ...state, deployments })
  const requests = terenState(store).requests.map((r) => {
    if (!wanted.has(r.post_id)) return r
    if (!r.answer && t < Date.parse(r.expires_at) + 60_000) return { ...r, answer: { at: now.toISOString(), kind: 'primit' as const }, minutes: 0, arrived_at: null }
    const stillOn = r.answer?.kind === 'primit' && t < Date.parse(r.answer.at) + r.minutes * 60_000
    return stillOn ? { ...r, minutes: Math.max(0, Math.floor((t - Date.parse(r.answer!.at)) / 60_000)) } : r
  })
  patchTeren(store, { requests })
  return [...back]
}
