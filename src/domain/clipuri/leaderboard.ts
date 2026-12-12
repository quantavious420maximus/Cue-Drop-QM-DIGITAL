import { isHeld } from '../spine/fans'
import type { Store } from '../store'
import { participantsOf } from './campaign'
import { snapshotIndex } from './rules'
import type { Campaign, Clip, ConnectedAccount, Moderation, Platform, Reason, ViewSnapshot } from './types'
import { ticketing } from '../platform'

export interface LeaderboardRow {
  rank: number
  fan_id: string
  display_name: string
  total_views: number
  eligible_clips: number
  accounts: number
  growth_last_sync: number
  tickets_brought: number
  prize: string | null
}

/** Every participant of the campaign: ranked ones first (rank set), then those with no eligible views (rank null). */
export interface ParticipantRow extends Omit<LeaderboardRow, 'rank'> {
  rank: number | null
  code: string
  /** The fan's risk score is 60 or more: no rank and no prize until a human clears the risk. */
  held: boolean
}

/** 12000 to `12.000`, the way Romanian writes it. */
export function formatInt(n: number): string {
  return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

/** Reasons in plain Romanian. `unread` is a clip that has no reading yet. */
export function reasonText(reason: Reason, campaign: Campaign, unread = false): string {
  switch (reason) {
    case 'MISSING_HASHTAG':
      return `Lipsește un hashtag obligatoriu. Campania cere ${campaign.rules.hashtags.map((t) => `#${t}`).join(' și ')}.`
    case 'OUTSIDE_WINDOW':
      return 'Clipul nu e postat în perioada campaniei.'
    case 'PLATFORM_NOT_ALLOWED':
      return 'Platforma aceasta nu e acceptată în campanie.'
    case 'ACCOUNT_NOT_VERIFIED':
      return 'Contul nu e verificat. Pune codul tău personal în descrierea unui clip de pe cont.'
    case 'BELOW_MIN_VIEWS':
      return unread ? 'Încă nu a fost citit.' : `Sub pragul de ${formatInt(campaign.rules.min_views_per_clip)} de views.`
    case 'FLAGGED':
      return 'Un om verifică acest clip înainte să intre în clasament.'
    case 'REMOVED_BY_MODERATOR':
      return 'Clipul a fost scos de un moderator.'
  }
}

/** Shown next to a held participant's clips. */
export const HELD_TEXT = 'Un om verifică contul înainte ca clipurile să intre în clasament.'

function prizeFor(campaign: Campaign, rank: number | null): string | null {
  if (rank === null) return null
  return campaign.prizes.find((p) => p.place_from <= rank && rank <= p.place_to)?.label ?? null
}

/** The last reading at or before `limit` (any, when no limit), and the one before it. */
function lastTwo(list: ViewSnapshot[], limit: string | null): { latest: ViewSnapshot | null; previous: ViewSnapshot | null } {
  const upto = limit ? list.filter((s) => s.at <= limit) : list
  return { latest: upto[upto.length - 1] ?? null, previous: upto[upto.length - 2] ?? null }
}

function ticketsBrought(store: Store, fanId: string): number {
  const orders = new Set(ticketing(store).orders().filter((o) => o.coupon_owner === fanId).map((o) => o.order_number))
  if (orders.size === 0) return 0
  return ticketing(store).tickets().filter((t) => orders.has(t.order_increment_id)).length
}

/** The moment the participant's eligible total first reached `total`. */
function reachedAt(histories: ViewSnapshot[][], total: number): string {
  const times = [...new Set(histories.flatMap((h) => h.map((s) => s.at)))].sort()
  for (const t of times) {
    const sum = histories.reduce((n, h) => n + (h.filter((s) => s.at <= t).pop()?.view_count ?? 0), 0)
    if (sum >= total) return t
  }
  return times[times.length - 1] ?? ''
}

/** The time of the latest reading of any clip of the campaign, or null before the first. */
export function lastReadAt(store: Store, campaignId: string): string | null {
  const mine = new Set([...store.clips.values()].filter((k) => k.campaign_id === campaignId).map((k) => k.id))
  let last: string | null = null
  for (const s of store.snapshots.values()) if (mine.has(s.clip_id) && (last === null || s.at > last)) last = s.at
  return last
}

export function participantRows(store: Store, campaignId: string, now?: Date): ParticipantRow[] {
  const campaign = store.campaigns.get(campaignId)
  if (!campaign) return []
  const limit = now ? now.toISOString() : null
  const index = snapshotIndex(store)
  const clips = [...store.clips.values()].filter((c) => c.campaign_id === campaignId)

  const rows = participantsOf(store, campaignId).map((p) => {
    const accounts = [...store.accounts.values()].filter((a) => a.fan_id === p.fan_id)
    const mine = new Set(accounts.map((a) => a.id))
    const eligible = clips.filter((c) => mine.has(c.account_id) && c.eligibility.ok)
    let total = 0
    let growth = 0
    const histories: ViewSnapshot[][] = []
    for (const clip of eligible) {
      const history = (index.get(clip.id) ?? []).filter((s) => !limit || s.at <= limit)
      histories.push(history)
      const { latest, previous } = lastTwo(history, null)
      total += latest?.view_count ?? 0
      if (latest && previous) growth += latest.view_count - previous.view_count
    }
    return {
      fan_id: p.fan_id,
      display_name: p.display_name,
      code: p.code,
      total_views: total,
      eligible_clips: eligible.length,
      accounts: accounts.length,
      growth_last_sync: growth,
      tickets_brought: ticketsBrought(store, p.fan_id),
      held: isHeld(store.fans.get(p.fan_id)),
      reached: total > 0 ? reachedAt(histories, total) : '',
    }
  })

  rows.sort((a, b) => b.total_views - a.total_views || a.reached.localeCompare(b.reached) || a.display_name.localeCompare(b.display_name, 'ro'))
  let rank = 0
  return rows.map((r) => {
    const place = r.total_views > 0 && !r.held ? ++rank : null
    return {
      fan_id: r.fan_id,
      display_name: r.display_name,
      code: r.code,
      total_views: r.total_views,
      eligible_clips: r.eligible_clips,
      accounts: r.accounts,
      growth_last_sync: r.growth_last_sync,
      tickets_brought: r.tickets_brought,
      held: r.held,
      rank: place,
      prize: prizeFor(campaign, place),
    }
  })
}

/** Live Top N by total eligible views. Only readings up to `now` count. */
export function leaderboard(store: Store, campaignId: string, now: Date, limit = 10): LeaderboardRow[] {
  return participantRows(store, campaignId, now)
    .filter((r): r is ParticipantRow & { rank: number } => r.rank !== null)
    .slice(0, Math.max(0, limit))
    .map((r) => ({
      rank: r.rank,
      fan_id: r.fan_id,
      display_name: r.display_name,
      total_views: r.total_views,
      eligible_clips: r.eligible_clips,
      accounts: r.accounts,
      growth_last_sync: r.growth_last_sync,
      tickets_brought: r.tickets_brought,
      prize: r.prize,
    }))
}

export interface ClipView {
  id: string
  external_id: string
  url: string
  platform: Platform
  handle: string
  caption: string
  published_at: string | null
  views: number
  likes: number
  comments: number
  /** Views gained since the reading before the last one. */
  growth: number
  eligible: boolean
  /** Romanian sentences. */
  reasons: string[]
  moderation: Moderation
  /** The participant's account is held for a human check: the clip stays out of the leaderboard. */
  held: boolean
  unread: boolean
  simulated: boolean
}

export interface ParticipantPage {
  campaign_id: string
  fan_id: string
  display_name: string
  rank: number | null
  held: boolean
  total_views: number
  eligible_clips: number
  code: string
  tickets_brought: number
  prize: string | null
  accounts: ConnectedAccount[]
  clips: ClipView[]
  /** True when any of the participant's accounts reads from the simulated provider. */
  simulated: boolean
}

export function participantPage(store: Store, campaignId: string, fanId: string): ParticipantPage | null {
  const campaign = store.campaigns.get(campaignId)
  if (!campaign) return null
  const row = participantRows(store, campaignId).find((r) => r.fan_id === fanId)
  if (!row) return null
  const accounts = [...store.accounts.values()].filter((a) => a.fan_id === fanId)
  const byId = new Map(accounts.map((a) => [a.id, a]))
  const index = snapshotIndex(store)
  const clips: ClipView[] = [...store.clips.values()]
    .filter((c: Clip) => c.campaign_id === campaignId && byId.has(c.account_id))
    .map((c) => {
      const history = index.get(c.id) ?? []
      const { latest, previous } = lastTwo(history, null)
      const account = byId.get(c.account_id) as ConnectedAccount
      return {
        id: c.id,
        external_id: c.external_id,
        url: c.url,
        platform: c.platform,
        handle: account.handle,
        caption: c.caption,
        published_at: c.published_at,
        views: latest?.view_count ?? 0,
        likes: latest?.like_count ?? 0,
        comments: latest?.comment_count ?? 0,
        growth: latest && previous ? latest.view_count - previous.view_count : 0,
        eligible: c.eligibility.ok,
        reasons: [
          ...c.eligibility.reasons.map((r) => reasonText(r, campaign, history.length === 0)),
          ...(row.held ? [HELD_TEXT] : []),
        ],
        moderation: c.moderation,
        held: row.held,
        unread: history.length === 0,
        simulated: account.provider === 'simulated',
      }
    })
    .sort((a, b) => b.views - a.views || a.id.localeCompare(b.id))
  return {
    campaign_id: campaignId,
    fan_id: fanId,
    display_name: row.display_name,
    rank: row.rank,
    held: row.held,
    total_views: row.total_views,
    eligible_clips: row.eligible_clips,
    code: row.code,
    tickets_brought: row.tickets_brought,
    prize: row.prize,
    accounts,
    clips,
    simulated: accounts.some((a) => a.provider === 'simulated'),
  }
}
