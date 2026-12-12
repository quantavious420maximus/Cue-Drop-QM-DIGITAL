import type { Store } from '../store'
import { fanRanking, type FanRank } from './rank'
import { clipIsLive, linkOfClip } from './links'
import { countsOf, sessionSets } from './sessions'

export interface MyClip {
  clip_id: string
  song: string
  artist: string
  /** The participant's own link to this clip, once they asked for it. */
  link: { code: string; opens: number; carts: number; orders: number } | null
}

export interface MyLoop {
  clips: MyClip[]
  /** Where the fan stands in the ranking by orders brought, with the perk decision if a human made one. Null before the first order. */
  standing: FanRank | null
}

/** What a participant sees of the Loop: the official clips tied to their campaign (approved by a human, still counting) and the figures of their own links. */
export function myLoop(store: Store, campaignId: string, fanId: string): MyLoop {
  const mine = sessionSets(store, fanId)
  const clips = [...store.studioClips.values()]
    .filter((c) => c.campaign_id === campaignId && clipIsLive(store, c))
    .sort((a, b) => (a.decided_at ?? '').localeCompare(b.decided_at ?? '') || a.id.localeCompare(b.id))
    .map((c): MyClip => {
      const own = linkOfClip(store, c.id, fanId)
      if (!own) return { clip_id: c.id, song: c.track, artist: c.artist_name, link: null }
      const { opens, carts, orders } = countsOf(mine.get(c.id))
      return { clip_id: c.id, song: c.track, artist: c.artist_name, link: { code: own.code, opens, carts, orders } }
    })
  return { clips, standing: fanRanking(store).find((f) => f.fan_id === fanId) ?? null }
}
