import { connectAccount, createCampaign, getCampaign, joinCampaign, listCampaigns, participantsOf, registerClip, updateCampaignRules, type CampaignPatch } from '../domain/clipuri/campaign'
import { lastReadAt, leaderboard, participantPage } from '../domain/clipuri/leaderboard'
import { pickProviders, type SocialProvider } from '../domain/clipuri/providers'
import { reviewClip } from '../domain/clipuri/review'
import { syncCampaign } from '../domain/clipuri/sync'
import type { Campaign, Material, Platform, Prize, Result } from '../domain/clipuri/types'
import type { Store } from '../domain/store'

/** Who reviews in the demo; there is no login. */
export const DEMO_ORGANIZER = 'organizator:demo'

const errorsOf = (r: Result<unknown>) => (r.ok ? [] : r.errors)

type MaterialIn = Omit<Material, 'id'>
type PrizeIn = Omit<Prize, 'label'>
type Nullable<T> = { [K in keyof T]?: T[K] | null }

/** GraphQL gives null for fields that were left out of an input; the domain wants them absent. */
function clean<T extends object>(input: Nullable<T>): Partial<T> {
  return Object.fromEntries(Object.entries(input).filter(([, v]) => v !== null && v !== undefined)) as Partial<T>
}

export function mapCampaign(store: Store, c: Campaign) {
  const people = new Set(participantsOf(store, c.id).map((p) => p.fan_id))
  const uses_simulated = [...store.accounts.values()].some((a) => people.has(a.fan_id) && a.provider === 'simulated')
  return { ...c, participant_count: people.size, last_read_at: lastReadAt(store, c.id), uses_simulated }
}

/** Thin resolvers for Clipuri: parse input, call the domain, never throw for bad input. */
export function createClipuriResolvers(store: Store, now: () => Date, providers: SocialProvider[] = pickProviders()) {
  const campaignPayload = (r: Result<Campaign>) => ({ campaign: r.ok ? mapCampaign(store, r.value) : null, user_errors: errorsOf(r) })
  const youtubeLive = providers.some((p) => p.kind === 'youtube_api')

  return {
    Query: {
      scena_campaigns: () => listCampaigns(store).map((c) => mapCampaign(store, c)),
      scena_campaign: (_: unknown, a: { id: string }) => {
        const c = getCampaign(store, a.id)
        return c ? mapCampaign(store, c) : null
      },
      scena_leaderboard: (_: unknown, a: { campaignId: string; limit?: number | null }) => leaderboard(store, a.campaignId, now(), a.limit ?? 10),
      scena_participant: (_: unknown, a: { campaignId: string; fanId: string }) => participantPage(store, a.campaignId, a.fanId),
    },
    Mutation: {
      scena_createCampaign: (_: unknown, a: { input: Record<string, unknown> }) => {
        const i = clean(a.input) as Record<string, unknown>
        return campaignPayload(
          createCampaign(
            store,
            {
              event_name: String(i.event_name ?? ''),
              organizer: String(i.organizer ?? ''),
              title: String(i.title ?? ''),
              materials: i.materials as MaterialIn[] | undefined,
              allow_fan_footage: i.allow_fan_footage as boolean | undefined,
              platforms: (i.platforms ?? []) as Platform[],
              hashtags: (i.hashtags ?? []) as string[],
              starts_at: String(i.starts_at ?? ''),
              ends_at: String(i.ends_at ?? ''),
              min_views_per_clip: Number(i.min_views_per_clip),
              prizes: i.prizes as PrizeIn[] | undefined,
              status: i.status === 'draft' || i.status === 'live' ? i.status : undefined,
            },
            now(),
          ),
        )
      },
      scena_updateCampaignRules: (_: unknown, a: { campaignId: string; input: Nullable<CampaignPatch> }) =>
        campaignPayload(updateCampaignRules(store, a.campaignId, clean(a.input) as CampaignPatch, now())),
      scena_joinCampaign: (_: unknown, a: { campaignId: string; email: string; display_name: string; birth_year: number; accepts_label_rule: boolean }) => {
        const r = joinCampaign(store, a.campaignId, { email: a.email, display_name: a.display_name, birth_year: a.birth_year, accepts_label_rule: a.accepts_label_rule }, now())
        return { participant: r.ok ? r.value : null, user_errors: errorsOf(r) }
      },
      scena_connectAccount: (_: unknown, a: { campaignId: string; fanId: string; platform: string; handle: string }) => {
        const r = connectAccount(store, a.campaignId, { fan_id: a.fanId, platform: a.platform as Platform, handle: a.handle, youtubeLive }, now())
        return { account: r.ok ? r.value : null, user_errors: errorsOf(r) }
      },
      scena_registerClip: (_: unknown, a: { campaignId: string; accountId: string; url: string }) => {
        const r = registerClip(store, { campaign_id: a.campaignId, account_id: a.accountId, url: a.url }, now())
        return { clip: r.ok ? r.value : null, user_errors: errorsOf(r) }
      },
      scena_syncCampaign: async (_: unknown, a: { campaignId: string }) => {
        const r = await syncCampaign(store, a.campaignId, providers, now())
        return r.ok ? { ...r.value, user_errors: [] } : { clips: null, snapshots: null, flagged: null, user_errors: r.errors }
      },
      scena_reviewClip: (_: unknown, a: { clipId: string; decision: string; by?: string | null }) => {
        const r = reviewClip(store, a.clipId, a.decision as 'clear' | 'remove', a.by?.trim() || DEMO_ORGANIZER, now())
        return { clip: r.ok ? r.value : null, user_errors: errorsOf(r) }
      },
    },
  }
}
