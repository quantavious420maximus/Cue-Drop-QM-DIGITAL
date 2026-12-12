import type { Store } from '../store'
import type { SocialProvider } from './providers'
import { syncCampaign } from './sync'

export interface CronResult {
  campaign_id: string
  ok: boolean
  clips: number
  snapshots: number
  flagged: number
  error: string | null
}

/** One reading of every live campaign. A scheduler calls this through GET /api/cron/clipuri; the app has no timer of its own. */
export async function syncLiveCampaigns(store: Store, providers: SocialProvider[], now: Date): Promise<CronResult[]> {
  const out: CronResult[] = []
  for (const c of [...store.campaigns.values()].filter((x) => x.status === 'live')) {
    const r = await syncCampaign(store, c.id, providers, now)
    out.push(r.ok ? { campaign_id: c.id, ok: true, ...r.value, error: null } : { campaign_id: c.id, ok: false, clips: 0, snapshots: 0, flagged: 0, error: r.errors[0].message })
  }
  return out
}
