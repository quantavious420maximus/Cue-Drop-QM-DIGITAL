'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { connectAccount, joinCampaign, registerClip } from '../../../../domain/clipuri/campaign'
import { pickProviders } from '../../../../domain/clipuri/providers'
import { PLATFORMS, type Platform } from '../../../../domain/clipuri/types'
import { withStore } from '../../../../twin/request'

export type FormState = { tone: 'ok' | 'error'; message: string } | null

const text = (f: FormData, k: string) => String(f.get(k) ?? '')
const here = (campaignId: string) => `/campanii/${encodeURIComponent(campaignId)}/inscriere`

export async function joinAction(campaignId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return withStore(async (store) => {
    const r = joinCampaign(
      store,
      campaignId,
      {
        email: text(formData, 'email'),
        display_name: text(formData, 'display_name'),
        birth_year: Number(text(formData, 'birth_year')),
        accepts_label_rule: formData.get('accepts_label_rule') === 'on',
      },
      new Date(),
    )
    if (!r.ok) return { tone: 'error', message: r.errors.map((e) => e.message).join(' ') }
    revalidatePath(`/campanii/${encodeURIComponent(campaignId)}`)
    redirect(`${here(campaignId)}?fan=${encodeURIComponent(r.value.fan_id)}`)
  })
}

export async function connectAction(campaignId: string, fanId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return withStore(async (store) => {
    const platform = text(formData, 'platform') as Platform
    if (!PLATFORMS.includes(platform)) return { tone: 'error', message: 'Alege platforma.' }
    const youtubeLive = pickProviders().some((p) => p.kind === 'youtube_api')
    const r = connectAccount(store, campaignId, { fan_id: fanId, platform, handle: text(formData, 'handle'), youtubeLive }, new Date())
    if (!r.ok) return { tone: 'error', message: r.errors[0].message }
    revalidatePath(here(campaignId))
    return { tone: 'ok', message: `Contul ${r.value.handle} a fost conectat.` }
  })
}

export async function registerClipAction(campaignId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  return withStore(async (store) => {
    const r = registerClip(store, { campaign_id: campaignId, account_id: text(formData, 'account_id'), url: text(formData, 'url') }, new Date())
    if (!r.ok) return { tone: 'error', message: r.errors[0].message }
    revalidatePath(here(campaignId))
    return { tone: 'ok', message: 'Clipul a fost înregistrat. Apare în clasament după prima citire, dacă trece de prag.' }
  })
}
