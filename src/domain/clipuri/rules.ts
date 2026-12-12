import type { Store } from '../store'
import type { Campaign, Clip, ConnectedAccount, Reason, ViewSnapshot } from './types'

/** Snapshots per clip, in the order they were taken. */
export function snapshotIndex(store: Store): Map<string, ViewSnapshot[]> {
  const index = new Map<string, ViewSnapshot[]>()
  for (const s of store.snapshots.values()) {
    const list = index.get(s.clip_id)
    if (list) list.push(s)
    else index.set(s.clip_id, [s])
  }
  for (const list of index.values()) list.sort((a, b) => a.at.localeCompare(b.at))
  return index
}

const WORD = '[\\p{L}\\p{N}_]'

/** Case-insensitive; the # may be missing; `beachplease20271` is not `beachplease2027`. */
export function hasHashtag(caption: string, tag: string): boolean {
  const clean = tag.trim().replace(/^#+/, '')
  if (!clean) return false
  const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(?<!${WORD})#?${escaped}(?!${WORD})`, 'iu').test(caption)
}

/**
 * The rules of the campaign applied to one clip. A clip that was never read has no views yet, so it
 * only says that; the other rules need its caption and date.
 */
export function computeEligibility(campaign: Campaign, clip: Clip, account: ConnectedAccount | undefined, snapshots: ViewSnapshot[]): { ok: boolean; reasons: Reason[] } {
  const reasons: Reason[] = []
  const latest = snapshots.length > 0 ? snapshots[snapshots.length - 1] : null
  const { rules } = campaign
  if (latest) {
    if (!rules.platforms.includes(clip.platform)) reasons.push('PLATFORM_NOT_ALLOWED')
    if (!rules.hashtags.every((t) => hasHashtag(clip.caption, t))) reasons.push('MISSING_HASHTAG')
    const published = clip.published_at ? Date.parse(clip.published_at) : NaN
    if (!(published >= Date.parse(rules.starts_at) && published <= Date.parse(rules.ends_at))) reasons.push('OUTSIDE_WINDOW')
    if (!account?.verified || !clip.owner_ok) reasons.push('ACCOUNT_NOT_VERIFIED')
  }
  if (!latest || latest.view_count < rules.min_views_per_clip) reasons.push('BELOW_MIN_VIEWS')
  if (clip.moderation === 'flagged') reasons.push('FLAGGED')
  if (clip.moderation === 'removed') reasons.push('REMOVED_BY_MODERATOR')
  return { ok: reasons.length === 0, reasons }
}

/** Applies the current rules to every clip of the campaign. Cheap; called after each reading, review and rule change. */
export function recomputeCampaign(store: Store, campaignId: string): void {
  const campaign = store.campaigns.get(campaignId)
  if (!campaign) return
  const index = snapshotIndex(store)
  for (const clip of [...store.clips.values()]) {
    if (clip.campaign_id !== campaignId) continue
    const eligibility = computeEligibility(campaign, clip, store.accounts.get(clip.account_id), index.get(clip.id) ?? [])
    if (JSON.stringify(eligibility) !== JSON.stringify(clip.eligibility)) store.clips.set(clip.id, { ...clip, eligibility })
  }
}

const JUMP_FACTOR = 3
const JUMP_MIN_GAIN = 3000
const MAX_ENGAGEMENT_SHARE = 0.002

/**
 * True when, between two consecutive readings, views more than tripled and grew by at least 3000 while
 * likes plus comments grew by less than 0.2 percent of the views gained: views that nobody reacted to.
 */
export function suspiciousGrowth(snapshots: ViewSnapshot[]): boolean {
  const sorted = [...snapshots].sort((a, b) => a.at.localeCompare(b.at))
  for (let i = 1; i < sorted.length; i++) {
    const a = sorted[i - 1]
    const b = sorted[i]
    const gain = b.view_count - a.view_count
    const engagement = b.like_count - a.like_count + (b.comment_count - a.comment_count)
    if (b.view_count > JUMP_FACTOR * a.view_count && gain >= JUMP_MIN_GAIN && engagement < MAX_ENGAGEMENT_SHARE * gain) return true
  }
  return false
}
