import { listCampaigns, participantsOf } from '../clipuri/campaign'
import type { Store } from '../store'
import { clipIsLive } from './links'
import { trackedBlock } from './funnel'
import { proposals } from './rank'

export interface PendingClip {
  id: string
  artist: string
  track: string
  requested_by: string
  requested_at: string
  /** A montage made in the browser, or another kind of clip. */
  montage: boolean
}

/**
 * What the home of the department „Social și creatori” shows about the Loop: the clips waiting for the head's approval (the same ones as in the Studio
 * queue, approved by the same action), the approved clips, the campaigns that are running and what the links have brought so far. A reading of records.
 */
export interface SocialBlock {
  approved: number
  pending: PendingClip[]
  campaigns: { id: string; title: string; participants: number; clips: number }[]
  /** Counted through the tracked links: nothing modelled. */
  loop: { opens: number; carts: number; orders: number }
  /** Fans proposed for the perk who wait for a human. */
  perks_waiting: number
}

export function socialBlock(store: Store): SocialBlock {
  const clips = [...store.studioClips.values()]
  const pending = clips
    .filter((c) => c.status === 'trimis')
    .sort((a, b) => (a.sent_at ?? '').localeCompare(b.sent_at ?? '') || a.id.localeCompare(b.id))
    .map((c): PendingClip => ({ id: c.id, artist: c.artist_name, track: c.track, requested_by: c.requested_by_label, requested_at: c.requested_at, montage: c.kind === 'montage' }))
  const campaigns = listCampaigns(store)
    .filter((c) => c.status === 'live')
    .map((c) => ({ id: c.id, title: c.title, participants: participantsOf(store, c.id).length, clips: clips.filter((x) => x.campaign_id === c.id && clipIsLive(store, x)).length }))
  const { opens, carts, orders } = trackedBlock(store).totals
  return { approved: clips.filter((c) => clipIsLive(store, c)).length, pending, campaigns, loop: { opens, carts, orders }, perks_waiting: proposals(store).length }
}
