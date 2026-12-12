import { participantsOf } from '../clipuri/campaign'
import type { Store } from '../store'
import type { Clip } from '../studio/types'
import { blockOf, type Block, type BuclaView, type ClipFigures, type Top } from './figures'
import { clipIsLive } from './links'
import { seededBlock } from './seed'
import { countsOf, sessionSets } from './sessions'
import { OPENS_STORED_MAX } from './track'
import { ticketing } from '../platform'

export * from './figures'

/** Every seeded clip id starts with this; no clip of the store ever does. */
export const SEED_ID_PREFIX = 'seed-'

/** A human said yes to this clip (it may have been stopped since). */
const wasApproved = (c: Clip): boolean => c.decision_id !== null && c.reject_reason === null

/** Fans with at least one ticket, and the ones of them who joined a campaign: counted from the app's records. */
function topOfStore(store: Store, opened: number, live: number): Top {
  const holders = new Set<string>()
  for (const t of ticketing(store).tickets()) holders.add(t.customer_email.trim().toLowerCase())
  const joined = new Set<string>()
  for (const p of store.participants.values()) {
    const fan = store.fans.get(p.fan_id)
    if (fan && holders.has(fan.email.trim().toLowerCase())) joined.add(fan.id)
  }
  const clips = [...store.studioClips.values()]
  return { holders: holders.size, joined: joined.size, campaign_clips: store.clips.size, clips_made: clips.length, clips_approved: clips.filter(wasApproved).length, clips_live: live, clips_opened: opened }
}

/**
 * What happened through the tracked links, from the records themselves: a counted open is a record of its own; an add to cart is a cart that carries an
 * attribution; an order is an order that carries one. Each step counts distinct sessions, so no step is ever larger than the one before it. Nothing is added, nothing modelled: a figure that is not here was not counted.
 */
export function trackedBlock(store: Store): Block {
  const rows = new Map<string, ClipFigures>()
  const row = (clipId: string): ClipFigures | null => {
    const hit = rows.get(clipId)
    if (hit) return hit
    const clip = store.studioClips.get(clipId)
    if (!clip) return null
    const campaign = clip.campaign_id ? (store.campaigns.get(clip.campaign_id)?.title ?? null) : null
    const made: ClipFigures = { origin: 'urmarit', clip_id: clip.id, song: clip.track, artist: clip.artist_name, campaign_id: clip.campaign_id, campaign, live: clipIsLive(store, clip), opens: 0, carts: 0, orders: 0, value: 0 }
    rows.set(clipId, made)
    return made
  }
  // every approved clip has a row, so a clip nobody opened still shows with its zeros
  for (const c of store.studioClips.values()) if (wasApproved(c)) row(c.id)
  // the steps count sessions (see `sessions.ts`); the value adds up every attributed order
  const sets = sessionSets(store)
  for (const [clipId, set] of sets) {
    const r = row(clipId)
    if (r) Object.assign(r, countsOf(set))
  }
  for (const order of ticketing(store).orders()) {
    const r = order.attribution ? row(order.attribution.clip_id) : null
    if (r) r.value += order.totals.grand_total
  }
  const list = [...rows.values()]
  const live = list.filter((r) => r.live).length
  const opened = list.filter((r) => r.opens > 0).length
  return blockOf('urmarit', topOfStore(store, opened, live), list, (id) => participantsOf(store, id).length)
}

/** The page's whole view. The seeded series is a block of its own, built from constants in the code; it is never added to the tracked one. */
export function buclaView(store: Store, _now: Date, opts: { seed: boolean }): BuclaView {
  return { tracked: trackedBlock(store), seeded: opts.seed ? seededBlock() : null, opens_capped: store.buclaOpens.size >= OPENS_STORED_MAX }
}
