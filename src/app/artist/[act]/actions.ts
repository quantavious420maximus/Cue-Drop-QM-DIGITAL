'use server'

import { revalidatePath } from 'next/cache'
import { reportFromArtist } from '../../../domain/incident/report'
import { translate } from '../../../lib/i18n'
import { trShop } from '../../../lib/i18n/glossary-shop'
import { getLang } from '../../../lib/i18n/server'
import { refuseUnlessAct } from '../../../lib/session'
import { withStore } from '../../../twin/request'

export type ReportState = { error: string } | { done: string }

/** „Întârzii” and „Nu mai pot ajunge”. Only the artist of that act (or the owner) may send it. */
export async function reportAction(act: string, kind: 'intarziere' | 'anulare', minutes: number | null, reason: string | null, note: string): Promise<ReportState> {
  const lang = await getLang()
  const refused = await refuseUnlessAct(act)
  if (refused) return { error: trShop(lang, refused.error) }
  return withStore((store) => {
    const r = reportFromArtist(store, { act, kind, minutes, reason, note }, new Date())
    if (!r.ok) return { error: trShop(lang, r.errors[0].message) }
    revalidatePath(`/artist/${act}`)
    revalidatePath('/consola')
    return { done: translate(lang, kind === 'intarziere' ? 'ar.done.late' : 'ar.done.cancel') }
  })
}
