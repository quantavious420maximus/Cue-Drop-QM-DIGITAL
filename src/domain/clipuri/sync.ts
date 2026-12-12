import { append } from '../journal'
import type { Store } from '../store'
import { clipId, newClip, participantKey, participantsOf } from './campaign'
import { accountVerified, type RemoteClip, type SocialProvider } from './providers'
import { recomputeCampaign, snapshotIndex, suspiciousGrowth } from './rules'
import type { Result } from './types'

export interface Reading {
  account_id: string
  remote: RemoteClip[]
}

/**
 * Stores what the platforms reported: new clips are added, every clip read gets one new snapshot (snapshots are only
 * ever added), accounts proven by the readings become verified, the rules are applied again and clips whose views
 * nobody reacted to are flagged. Synchronous, so a seed can use it without a network.
 */
export function applyReadings(store: Store, campaignId: string, readings: Reading[], now: Date): { clips: number; snapshots: number; flagged: number } {
  const index = snapshotIndex(store)
  let clips = 0
  let snapshots = 0

  for (const reading of readings) {
    const account = store.accounts.get(reading.account_id)
    if (!account) continue
    const participant = store.participants.get(participantKey(campaignId, account.fan_id))
    if (!account.verified && participant && accountVerified(account, reading.remote, participant.code)) {
      store.accounts.set(account.id, { ...account, verified: true })
    }

    for (const r of reading.remote) {
      const id = clipId(campaignId, account.platform, r.external_id)
      let clip = store.clips.get(id)
      if (!clip) {
        clip = newClip(campaignId, account, r.external_id, r.url)
        append(store, { type: 'clip.registered', actor: account.fan_id, subject: id, data: { platform: account.platform, account: account.id, discovered: true }, synthetic: true }, now)
      } else if (clip.account_id !== account.id) {
        continue
      }
      store.clips.set(id, { ...clip, url: r.url, caption: r.caption, published_at: r.published_at, owner_ok: r.owner_external_id === account.external_id })
      clips++

      const snapshot = { clip_id: id, at: now.toISOString(), view_count: r.view_count, like_count: r.like_count, comment_count: r.comment_count }
      const list = index.get(id) ?? []
      store.snapshots.set(`${id}#${list.length + 1}`, snapshot)
      index.set(id, [...list, snapshot])
      snapshots++
      append(store, { type: 'clip.snapshot', actor: null, subject: id, data: { view_count: r.view_count, like_count: r.like_count, comment_count: r.comment_count }, synthetic: true }, now)
    }
  }

  let flagged = 0
  for (const clip of [...store.clips.values()]) {
    if (clip.campaign_id !== campaignId || clip.moderation !== 'none') continue
    const history = index.get(clip.id) ?? []
    if (!suspiciousGrowth(history)) continue
    store.clips.set(clip.id, { ...clip, moderation: 'flagged' })
    flagged++
    append(store, { type: 'clip.flagged', actor: null, subject: clip.id, data: { view_count: history[history.length - 1].view_count }, synthetic: true }, now)
  }

  recomputeCampaign(store, campaignId)
  return { clips, snapshots, flagged }
}

/**
 * One reading of every connected account of the campaign through its provider, then `applyReadings`.
 * A provider that fails for one account is written to the journal and the others carry on.
 */
export async function syncCampaign(
  store: Store,
  campaignId: string,
  providers: SocialProvider[],
  now: Date,
): Promise<Result<{ clips: number; snapshots: number; flagged: number }>> {
  const campaign = store.campaigns.get(campaignId)
  if (!campaign) return { ok: false, errors: [{ code: 'CAMPAIGN_NOT_FOUND', message: `Campania ${campaignId} nu există.` }] }

  const readings: Reading[] = []
  for (const participant of participantsOf(store, campaignId)) {
    for (const account of [...store.accounts.values()].filter((a) => a.fan_id === participant.fan_id)) {
      const fail = (error: string) => append(store, { type: 'campaign.sync_failed', actor: null, subject: campaignId, data: { account: account.id, error }, synthetic: true }, now)
      const provider = providers.find((p) => p.platform === account.platform && p.kind === account.provider)
      if (!provider) {
        fail(`Niciun furnizor pentru ${account.platform} (${account.provider}).`)
        continue
      }
      const registered = [...store.clips.values()].filter((c) => c.campaign_id === campaignId && c.account_id === account.id)
      try {
        readings.push({ account_id: account.id, remote: await provider.fetchClips(account, registered, now) })
      } catch (e) {
        fail(e instanceof Error ? e.message : String(e))
      }
    }
  }
  return { ok: true, value: applyReadings(store, campaignId, readings, now) }
}
