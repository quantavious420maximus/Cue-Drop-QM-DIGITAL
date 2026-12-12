import type { Result } from '../types'

export type { Result }

export type Platform = 'youtube' | 'tiktok' | 'instagram'
export const PLATFORMS: Platform[] = ['youtube', 'tiktok', 'instagram']
export const PLATFORM_LABEL: Record<Platform, string> = { youtube: 'YouTube', tiktok: 'TikTok', instagram: 'Instagram' }

export type ProviderKind = 'youtube_api' | 'simulated'

export interface Material {
  id: string
  title: string
  url: string
  kind: 'interviu' | 'scena' | 'altul'
  /** The programme slot this material is about; moving the slot lists the material. */
  slot_id?: string
}

export interface Prize {
  place_from: number
  place_to: number
  benefit_id: string
  label: string
}

export interface CampaignRules {
  platforms: Platform[]
  hashtags: string[]
  starts_at: string
  ends_at: string
  min_views_per_clip: number
  min_age: 18
}

export interface Campaign {
  id: string
  event_name: string
  organizer: string
  title: string
  materials: Material[]
  allow_fan_footage: boolean
  rules: CampaignRules
  prizes: Prize[]
  status: 'draft' | 'live' | 'ended'
}

export interface Participant {
  campaign_id: string
  fan_id: string
  display_name: string
  /** Personal code; it is also a coupon in the ticketing twin (tracks sales, gives no discount). */
  code: string
  joined_at: string
  accepts_label_rule: true
}

export interface ConnectedAccount {
  id: string
  fan_id: string
  platform: Platform
  handle: string
  external_id: string
  provider: ProviderKind
  verified: boolean
  connected_at: string
}

export type Reason =
  | 'MISSING_HASHTAG'
  | 'OUTSIDE_WINDOW'
  | 'PLATFORM_NOT_ALLOWED'
  | 'ACCOUNT_NOT_VERIFIED'
  | 'BELOW_MIN_VIEWS'
  | 'FLAGGED'
  | 'REMOVED_BY_MODERATOR'

export type Moderation = 'none' | 'flagged' | 'removed' | 'cleared'

export interface Clip {
  id: string
  campaign_id: string
  account_id: string
  platform: Platform
  external_id: string
  url: string
  caption: string
  /** null until the first reading: a clip registered by link has no data yet. */
  published_at: string | null
  /** false when the platform says the video belongs to another account. */
  owner_ok: boolean
  eligibility: { ok: boolean; reasons: Reason[] }
  moderation: Moderation
  /** The campaign material this clip was cut from, when the participant said so. */
  material_id?: string
}

export interface ViewSnapshot {
  clip_id: string
  at: string
  view_count: number
  like_count: number
  comment_count: number
}
