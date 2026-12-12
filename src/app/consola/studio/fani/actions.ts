'use server'

import { revalidatePath } from 'next/cache'
import { isTemplateId, type TemplateId } from '../../../../domain/fanstudio/types'
import { reviewAs, saveSettingsAs } from '../../../../lib/fanstudio-team'
import { currentAccess } from '../../../../lib/session'
import { withStore } from '../../../../twin/request'

export type TeamResult = { ok: true } | { ok: false; message: string }

const out = (r: { ok: true } | { ok: false; errors: { message: string }[] }): TeamResult => (r.ok ? { ok: true } : { ok: false, message: r.errors[0].message })

/** Approve or reject one fan clip; the session decides who may, on the server. */
export async function reviewAction(id: string, decision: 'aproba' | 'respinge', reason: string): Promise<TeamResult> {
  const access = await currentAccess()
  const r = await withStore((store) => out(reviewAs(store, access, String(id), decision === 'respinge' ? 'respinge' : 'aproba', String(reason ?? '').slice(0, 300), new Date())))
  revalidatePath('/consola/studio/fani')
  return r
}

export async function saveSettingsAction(dailyQuota: number, fanTemplates: string[]): Promise<TeamResult> {
  const access = await currentAccess()
  const ids = (Array.isArray(fanTemplates) ? fanTemplates : []).filter(isTemplateId) as TemplateId[]
  const r = await withStore((store) => out(saveSettingsAs(store, access, { dailyQuota: Number(dailyQuota), fanTemplates: ids })))
  revalidatePath('/consola/studio/fani')
  return r
}
