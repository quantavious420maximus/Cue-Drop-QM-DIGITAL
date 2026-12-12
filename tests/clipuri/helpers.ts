import { createCampaign, joinCampaign, connectAccount, registerClip } from '../../src/domain/clipuri/campaign'
import { defaultPrizes, seedClipBenefits } from '../../src/domain/clipuri/benefits'
import type { Campaign, ConnectedAccount, Participant, Platform } from '../../src/domain/clipuri/types'
import { createMemoryStore, type Store } from '../../src/domain/store'

export const NOW = new Date('2026-11-26T12:00:00Z')

export function setup(over: Partial<Parameters<typeof createCampaign>[1]> = {}): { store: Store; campaign: Campaign } {
  const store = createMemoryStore()
  seedClipBenefits(store)
  const r = createCampaign(
    store,
    {
      event_name: 'Beach, Please! 2027',
      organizer: 'Beach, Please!',
      title: 'Beach, Please! 2027 · Clipuri',
      platforms: ['youtube', 'tiktok', 'instagram'],
      hashtags: ['BeachPlease2027', 'ScenaDemo'],
      starts_at: '2026-11-15',
      ends_at: '2027-07-06',
      min_views_per_clip: 5000,
      prizes: defaultPrizes(),
      ...over,
    },
    NOW,
  )
  if (!r.ok) throw new Error(r.errors[0].message)
  return { store, campaign: r.value }
}

export function join(store: Store, campaignId: string, name: string, email = `${name.toLowerCase()}@example.test`): Participant {
  const r = joinCampaign(store, campaignId, { email, display_name: name, birth_year: 1999, accepts_label_rule: true }, NOW)
  if (!r.ok) throw new Error(r.errors[0].message)
  return r.value
}

export function connect(store: Store, campaignId: string, fanId: string, platform: Platform, handle: string): ConnectedAccount {
  const r = connectAccount(store, campaignId, { fan_id: fanId, platform, handle }, NOW)
  if (!r.ok) throw new Error(r.errors[0].message)
  return r.value
}

export function registerUrl(store: Store, campaignId: string, accountId: string, url: string) {
  const r = registerClip(store, { campaign_id: campaignId, account_id: accountId, url }, NOW)
  if (!r.ok) throw new Error(r.errors[0].message)
  return r.value
}

import { recomputeCampaign } from '../../src/domain/clipuri/rules'
import { clipId } from '../../src/domain/clipuri/campaign'
import type { Clip } from '../../src/domain/clipuri/types'

/** Writes a clip and its readings straight into the store, then applies the rules. series: [hours after 20 Nov 10:00, views, likes?]. */
export function putClip(
  store: Store,
  campaignId: string,
  account: ConnectedAccount,
  externalId: string,
  series: [number, number, number?][],
  over: Partial<Clip> = {},
): Clip {
  const id = clipId(campaignId, account.platform, externalId)
  const clip: Clip = {
    id,
    campaign_id: campaignId,
    account_id: account.id,
    platform: account.platform,
    external_id: externalId,
    url: `https://example.test/${externalId}`,
    caption: '#BeachPlease2027 #ScenaDemo',
    published_at: '2026-11-20T10:00:00.000Z',
    owner_ok: true,
    eligibility: { ok: false, reasons: [] },
    moderation: 'none',
    ...over,
  }
  store.clips.set(id, clip)
  series.forEach(([h, views, likes], i) => {
    const at = new Date(Date.UTC(2026, 10, 20, 10 + h)).toISOString()
    store.snapshots.set(`${id}#${i + 1}`, { clip_id: id, at, view_count: views, like_count: likes ?? Math.round(views * 0.05), comment_count: Math.round(views * 0.005) })
  })
  recomputeCampaign(store, campaignId)
  return store.clips.get(id) as Clip
}
