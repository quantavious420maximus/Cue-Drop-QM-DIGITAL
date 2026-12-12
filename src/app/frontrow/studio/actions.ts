'use server'

import { revalidatePath } from 'next/cache'
import { joinCampaignAsMember } from '../../../domain/clipuri/campaign'
import { readState } from '../../../domain/frontrow/store'
import { recordRender } from '../../../domain/fanstudio/quota'
import { attachPost } from '../../../domain/fanstudio/submissions'
import { isTemplateId } from '../../../domain/fanstudio/types'
import type { Store } from '../../../domain/store'
import { memberActorOf } from '../../../domain/frontrow/binding'
import { currentRoleClaim } from '../../../lib/session'
import { withStore } from '../../../twin/request'

export type StudioActionResult = { ok: true; left?: number } | { ok: false; code: string; message: string }

const NOT_FAN: StudioActionResult = { ok: false, code: 'NOT_FAN', message: 'Intră mai întâi în Frontrow.' }

/** Every studio action of a fan runs as the fan of this session, found on the server; nothing the browser sends names the fan. */
async function asFan<T extends StudioActionResult>(job: (store: Store, fanId: string, name: string) => T): Promise<StudioActionResult> {
  const claim = await currentRoleClaim()
  return withStore((store) => {
    const state = readState(store)
    const fanId = memberActorOf(state, claim)?.fanId
    if (!fanId) return NOT_FAN
    return job(store, fanId, state.fans.find((f) => f.id === fanId)?.name ?? fanId)
  })
}

const fromResult = (r: { ok: true } | { ok: false; errors: { code: string; message: string }[] }): StudioActionResult => (r.ok ? { ok: true } : { ok: false, code: r.errors[0].code, message: r.errors[0].message })

/** Joining a campaign from the studio: the birth year and the label rule, nothing else; the name is the fan's Frontrow name. */
export async function joinFromStudioAction(campaignId: string, birthYear: number, acceptsLabelRule: boolean): Promise<StudioActionResult> {
  const r = await asFan((store, fanId, name) => fromResult(joinCampaignAsMember(store, campaignId, { frontrowFanId: fanId, display_name: name, birth_year: birthYear, accepts_label_rule: acceptsLabelRule }, new Date())))
  if (r.ok) revalidatePath('/frontrow/studio', 'layout')
  return r
}

/** One render counted against today's limit, before the browser makes it. */
export async function recordRenderAction(templateId: string): Promise<StudioActionResult> {
  if (!isTemplateId(templateId)) return { ok: false, code: 'TEMPLATE_NOT_ALLOWED', message: 'Șablon necunoscut.' }
  return asFan((store, fanId) => {
    const r = recordRender(store, fanId, templateId, new Date())
    return r.ok ? { ok: true, left: r.value } : { ok: false, code: r.errors[0].code, message: r.errors[0].message }
  })
}

/** After approval: the link of the post and the account it is on. It becomes a campaign clip. */
export async function attachPostAction(id: string, url: string, handle: string): Promise<StudioActionResult> {
  const r = await asFan((store, fanId) => fromResult(attachPost(store, id, fanId, String(url).slice(0, 500), String(handle).slice(0, 100), new Date())))
  if (r.ok) revalidatePath('/frontrow/studio', 'layout')
  return r
}
