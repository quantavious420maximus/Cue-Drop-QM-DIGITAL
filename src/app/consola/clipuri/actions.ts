'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createCampaign, updateCampaignRules } from '../../../domain/clipuri/campaign'
import { defaultPrizes } from '../../../domain/clipuri/benefits'
import { pickProviders } from '../../../domain/clipuri/providers'
import { reviewClip } from '../../../domain/clipuri/review'
import { syncCampaign } from '../../../domain/clipuri/sync'
import { PLATFORMS, type Material, type Platform } from '../../../domain/clipuri/types'
import { translate } from '../../../lib/i18n'
import { trLaunch } from '../../../lib/i18n/glossary-launch'
import { getLang } from '../../../lib/i18n/server'
import { withStore } from '../../../twin/request'

const REVIEWER = 'organizator:demo'
const PATH = '/consola/clipuri'

export type FormState = { tone: 'ok' | 'error'; message: string } | null

const text = (f: FormData, k: string) => String(f.get(k) ?? '')
const words = (s: string) => s.split(/[\s,]+/).map((x) => x.trim()).filter(Boolean)

export async function createCampaignAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const lang = await getLang()
  return withStore(async (store) => {
    const r = createCampaign(
      store,
      {
        event_name: text(formData, 'event_name'),
        organizer: text(formData, 'organizer'),
        title: text(formData, 'title'),
        platforms: [...PLATFORMS],
        hashtags: words(text(formData, 'hashtags')),
        starts_at: text(formData, 'starts_at'),
        ends_at: text(formData, 'ends_at'),
        min_views_per_clip: Number(text(formData, 'min_views_per_clip')),
        prizes: defaultPrizes().map(({ place_from, place_to, benefit_id }) => ({ place_from, place_to, benefit_id })),
        status: 'live',
      },
      new Date(),
    )
    if (!r.ok) return { tone: 'error', message: r.errors.map((e) => trLaunch(lang, e.message)).join(' ') }
    revalidatePath(PATH)
    redirect(`${PATH}?c=${encodeURIComponent(r.value.id)}`)
  })
}

/** One material per line: `titlu | link | interviu, scena sau altul`. */
function parseMaterials(raw: string): Omit<Material, 'id'>[] {
  return raw
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const [title = '', url = '', kind = 'altul'] = l.split('|').map((x) => x.trim())
      return { title, url, kind: (['interviu', 'scena', 'altul'].includes(kind) ? kind : 'altul') as Material['kind'] }
    })
}

export async function updateRulesAction(campaignId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const lang = await getLang()
  return withStore(async (store) => {
    const from = formData.getAll('prize_from').map(String)
    const to = formData.getAll('prize_to').map(String)
    const benefit = formData.getAll('prize_benefit').map(String)
    const prizes = benefit.flatMap((b, i) => (b ? [{ place_from: Number(from[i]), place_to: Number(to[i] || from[i]), benefit_id: b }] : []))
    const r = updateCampaignRules(
      store,
      campaignId,
      {
        status: text(formData, 'status') as 'draft' | 'live' | 'ended',
        platforms: formData.getAll('platform').map(String) as Platform[],
        hashtags: words(text(formData, 'hashtags')),
        starts_at: text(formData, 'starts_at'),
        ends_at: text(formData, 'ends_at'),
        min_views_per_clip: Number(text(formData, 'min_views_per_clip')),
        allow_fan_footage: formData.get('allow_fan_footage') === 'on',
        materials: parseMaterials(text(formData, 'materials')),
        prizes,
      },
      new Date(),
    )
    if (!r.ok) return { tone: 'error', message: r.errors.map((e) => trLaunch(lang, e.message)).join(' ') }
    revalidatePath(PATH)
    revalidatePath(`/campanii/${encodeURIComponent(campaignId)}`)
    return { tone: 'ok', message: translate(lang, 'cl.r.saved') }
  })
}

export async function syncNowAction(campaignId: string): Promise<FormState> {
  const lang = await getLang()
  return withStore(async (store) => {
    const r = await syncCampaign(store, campaignId, pickProviders(), new Date())
    if (!r.ok) return { tone: 'error', message: trLaunch(lang, r.errors[0].message) }
    revalidatePath(PATH)
    revalidatePath(`/campanii/${encodeURIComponent(campaignId)}`)
    const { clips, snapshots, flagged } = r.value
    return { tone: 'ok', message: translate(lang, 'cl.synced', { clips, snapshots, flagged }) }
  })
}

export async function reviewClipAction(formData: FormData): Promise<void> {
  return withStore(async (store) => {
    const decision = text(formData, 'decision') === 'remove' ? 'remove' : 'clear'
    reviewClip(store, text(formData, 'clip_id'), decision, REVIEWER, new Date())
    revalidatePath(PATH)
  })
}
