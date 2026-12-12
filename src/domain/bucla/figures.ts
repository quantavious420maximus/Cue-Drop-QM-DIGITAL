import type { Bani } from '../types'

/** What the figures of a clip are called, whichever series they belong to. `urmarit`: counted by the app from real visits and orders through a link. `seed`: demo history, never clicked. */
export type Series = 'urmarit' | 'seed'

export interface Counts {
  opens: number
  carts: number
  orders: number
  /** Bani: the total of the orders, booking fee included. */
  value: Bani
}

export interface ClipFigures extends Counts {
  origin: Series
  clip_id: string
  song: string
  artist: string
  campaign_id: string | null
  campaign: string | null
  /** A human approved it and it was not stopped. */
  live: boolean
}

export interface GroupFigures extends Counts {
  origin: Series
  /** The grouping key: the clip's song (with its artist), the artist, or the campaign id (empty for clips with none). */
  key: string
  label: string | null
  /** The artist of a song row. */
  sub: string | null
  /** Approved clips in the group. */
  clips: number
  /** Participants of the campaign; only on a campaign row. */
  participants: number | null
  open_to_cart: number | null
  cart_to_order: number | null
}

/** From the ticket holder down to the clip. `holders`, `joined`, `campaign_clips`, `clips_made`: counted from the app's own records (test data in this demo), not from visits. */
export interface Top {
  holders: number
  joined: number
  /** Clips the participants registered in campaigns, by link. */
  campaign_clips: number
  clips_made: number
  clips_approved: number
  clips_live: number
  clips_opened: number
}

export type ConversionKey = 'holders_joined' | 'made_approved' | 'approved_opened' | 'open_cart' | 'cart_order' | 'open_order'
export interface Conversion {
  key: ConversionKey
  from: number
  to: number
  /** `to` over `from`, or null when there is nothing to divide by. */
  rate: number | null
}

export interface Block {
  origin: Series
  top: Top
  totals: Counts
  conversions: Conversion[]
  by_clip: ClipFigures[]
  by_song: GroupFigures[]
  by_artist: GroupFigures[]
  by_campaign: GroupFigures[]
}

export interface BuclaView {
  tracked: Block
  /** Present only when asked for, and always a block of its own. */
  seeded: Block | null
  /** True when the store's cap on counted opens was reached, so the opens stopped being counted. */
  opens_capped: boolean
}

const ratio = (to: number, from: number): number | null => (from > 0 ? to / from : null)
const conversion = (key: ConversionKey, from: number, to: number): Conversion => ({ key, from, to, rate: ratio(to, from) })

/** The steps between the figures, from the same numbers the page shows. */
export function conversionsOf(top: Top, totals: Counts): Conversion[] {
  return [
    conversion('holders_joined', top.holders, top.joined),
    conversion('made_approved', top.clips_made, top.clips_approved),
    conversion('approved_opened', top.clips_live, top.clips_opened),
    conversion('open_cart', totals.opens, totals.carts),
    conversion('cart_order', totals.carts, totals.orders),
    conversion('open_order', totals.opens, totals.orders),
  ]
}

const sum = (rows: Counts[]): Counts => rows.reduce((a, r) => ({ opens: a.opens + r.opens, carts: a.carts + r.carts, orders: a.orders + r.orders, value: a.value + r.value }), { opens: 0, carts: 0, orders: 0, value: 0 })

function group(rows: ClipFigures[], origin: Series, by: 'song' | 'artist' | 'campaign', participants: (campaignId: string) => number | null): GroupFigures[] {
  const out = new Map<string, GroupFigures>()
  for (const r of rows) {
    const key = by === 'song' ? `${r.artist}::${r.song}` : by === 'artist' ? r.artist : (r.campaign_id ?? '')
    const label = by === 'song' ? r.song : by === 'artist' ? r.artist : r.campaign
    let g = out.get(key)
    if (!g) {
      g = { origin, key, label, sub: by === 'song' ? r.artist : null, clips: 0, participants: by === 'campaign' && r.campaign_id ? participants(r.campaign_id) : null, opens: 0, carts: 0, orders: 0, value: 0, open_to_cart: null, cart_to_order: null }
      out.set(key, g)
    }
    g.opens += r.opens
    g.carts += r.carts
    g.orders += r.orders
    g.value += r.value
    if (r.live) g.clips++
  }
  return [...out.values()]
    .map((g) => ({ ...g, open_to_cart: ratio(g.carts, g.opens), cart_to_order: ratio(g.orders, g.carts) }))
    .sort((a, b) => b.orders - a.orders || b.opens - a.opens || a.key.localeCompare(b.key))
}

/** Builds a block from the figures of clips: the same grouping and the same steps for the tracked series and for the seeded one. */
export function blockOf(origin: Series, top: Top, clips: ClipFigures[], participants: (campaignId: string) => number | null): Block {
  const by_clip = [...clips].sort((a, b) => b.orders - a.orders || b.opens - a.opens || a.clip_id.localeCompare(b.clip_id))
  const totals = sum(by_clip)
  return { origin, top, totals, conversions: conversionsOf(top, totals), by_clip, by_song: group(by_clip, origin, 'song', participants), by_artist: group(by_clip, origin, 'artist', participants), by_campaign: group(by_clip, origin, 'campaign', participants) }
}
