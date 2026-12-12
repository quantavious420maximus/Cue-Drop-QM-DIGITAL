'use server'

import { revalidatePath } from 'next/cache'
import { setPriorities } from '../../../domain/recomandari/priorities'
import { GAPS } from '../../../domain/recomandari/types'
import { withStore } from '../../../twin/request'
import { getT } from '../../../lib/i18n/server'
import { tr } from '../../../lib/i18n/glossary-pages'

export type FormState = { tone: 'ok' | 'error'; message: string } | null

/** Reads one row per gap: `active_<gap>` (checkbox), `weight_<gap>` and `note_<gap>`. */
export async function savePrioritiesAction(_prev: FormState, form: FormData): Promise<FormState> {
  const { lang, t } = await getT()
  return withStore(async (store) => {
    const rows = GAPS.map((gap) => ({
      gap,
      active: form.get(`active_${gap}`) === 'on',
      weight: Number(String(form.get(`weight_${gap}`) ?? '').trim() === '' ? NaN : form.get(`weight_${gap}`)),
      note: String(form.get(`note_${gap}`) ?? ''),
    }))
    const r = setPriorities(store, rows, new Date())
    if (!r.ok) return { tone: 'error', message: r.errors.map((e) => tr(lang, e.message)).join(' ') }
    revalidatePath('/consola/recomandari')
    revalidatePath('/', 'layout')
    return { tone: 'ok', message: t('fin.rec.saved') }
  })
}
