import { listCampaigns } from '../clipuri/campaign'
import { participantRows } from '../clipuri/leaderboard'
import { snapshotIndex } from '../clipuri/rules'
import type { Material } from '../clipuri/types'
import { slotsOfAct } from '../logistica/acts'
import { listTasks, listTransports } from '../logistica/program'
import type { Slot, Task, Transport } from '../logistica/types'
import type { Store } from '../store'
import { listReports } from './report'
import type { ArtistReport } from './types'

export interface ArtistTask {
  id: string
  title: string
  owner: string
  due_at: string
  status: Task['status']
  /** The contract sentence the task comes from, or null for a task made by hand. */
  source_sentence: string | null
  document: string | null
}

export interface ArtistFans {
  materials: Material[]
  /** Views of the clips cut from those materials that count in the campaign. */
  total_views: number
  clips: number
  top: { display_name: string; views: number }[]
  /** Who holds „timp cu artistul preferat” in the campaign right now, or null. */
  prize_holder: string | null
  campaign_title: string | null
}

export interface ArtistView {
  slug: string
  name: string
  slots: Slot[]
  transports: (Transport & { supplier: string })[]
  tasks: ArtistTask[]
  fans: ArtistFans
  /** The newest report of this act, whatever its status. */
  report: ArtistReport | null
}

export const MEET_ARTIST_KIND = 'meet_artist'

function fansOf(store: Store, slotIds: Set<string>, now: Date): ArtistFans {
  const campaign = listCampaigns(store).find((c) => c.status === 'live') ?? null
  if (!campaign) return { materials: [], total_views: 0, clips: 0, top: [], prize_holder: null, campaign_title: null }
  const materials = campaign.materials.filter((m) => m.slot_id && slotIds.has(m.slot_id))
  const ids = new Set(materials.map((m) => m.id))
  const index = snapshotIndex(store)
  const accountOwner = new Map([...store.accounts.values()].map((a) => [a.id, a.fan_id]))
  const names = new Map([...store.participants.values()].filter((p) => p.campaign_id === campaign.id).map((p) => [p.fan_id, p.display_name] as const))
  const perFan = new Map<string, number>()
  let total = 0
  let clips = 0
  for (const c of store.clips.values()) {
    if (c.campaign_id !== campaign.id || !c.material_id || !ids.has(c.material_id) || !c.eligibility.ok) continue
    const history = index.get(c.id) ?? []
    const views = history[history.length - 1]?.view_count ?? 0
    total += views
    clips++
    const fan = accountOwner.get(c.account_id)
    if (fan) perFan.set(fan, (perFan.get(fan) ?? 0) + views)
  }
  const top = [...perFan]
    .map(([fan, views]) => ({ display_name: names.get(fan) ?? 'Participant', views }))
    .sort((a, b) => b.views - a.views || a.display_name.localeCompare(b.display_name, 'ro'))
    .slice(0, 5)
  const prize = campaign.prizes.find((p) => store.benefits.get(p.benefit_id)?.kind === MEET_ARTIST_KIND)
  const holder = prize ? participantRows(store, campaign.id, now).find((r) => r.rank !== null && r.rank >= prize.place_from && r.rank <= prize.place_to) : undefined
  return { materials, total_views: total, clips, top, prize_holder: holder?.display_name ?? null, campaign_title: campaign.title }
}

/** Everything the artist's page shows, read from the other features' data. Null when the act is not in the programme. */
export function artistView(store: Store, slug: string, now: Date): ArtistView | null {
  const slots = slotsOfAct(store, slug)
  if (slots.length === 0) return null
  const slotIds = new Set(slots.map((s) => s.id))
  const supplier = new Map([...store.suppliers.values()].map((s) => [s.id, s.name]))
  const tasks: ArtistTask[] = listTasks(store)
    .filter((t) => t.source.slot_id && slotIds.has(t.source.slot_id))
    .map((t) => ({ id: t.id, title: t.title, owner: t.owner, due_at: t.due_at, status: t.status, source_sentence: (t.source.rule_id ? store.rules.get(t.source.rule_id)?.source_sentence : null) ?? null, document: t.source.document ?? null }))
  return {
    slug,
    name: slots[0].act,
    slots,
    transports: listTransports(store)
      .filter((t) => t.serves_slot_id !== null && slotIds.has(t.serves_slot_id))
      .map((t) => ({ ...t, supplier: supplier.get(t.supplier_id) ?? '' })),
    tasks,
    fans: fansOf(store, slotIds, now),
    report: listReports(store).find((r) => r.act === slug) ?? null,
  }
}
