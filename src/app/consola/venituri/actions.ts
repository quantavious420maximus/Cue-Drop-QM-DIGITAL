'use server'

import { revalidatePath } from 'next/cache'
import { confirmAdvice } from '../../../domain/bani/advice'
import { scopeForAccess } from '../../../domain/control/scope'
import { mayAnnounce } from '../../../domain/teren/announcements'
import type { FinResult } from '../../../components/financiar/action-form'
import { tr } from '../../../lib/i18n/glossary-pages'
import { getLang } from '../../../lib/i18n/server'
import { currentAccess } from '../../../lib/session'
import { withStore } from '../../../twin/request'

/** The organiser (or a finance head) confirms one recommendation: only now is anything written, and it lands in the decision journal. An offer to participants is the organiser's only. */
export async function confirmAdviceAction(_: FinResult | null, data: FormData): Promise<FinResult> {
  const access = await currentAccess()
  const id = String(data.get('id') ?? '')
  const lang = await getLang()
  return withStore((store) => {
    const now = new Date()
    const r = confirmAdvice(store, scopeForAccess(store, access, now), id, now, mayAnnounce(access))
    if (!r.ok) return { error: tr(lang, r.errors[0].message) }
    revalidatePath('/consola/venituri')
    return { done: true as const, message: tr(lang, r.value.summary) }
  })
}
