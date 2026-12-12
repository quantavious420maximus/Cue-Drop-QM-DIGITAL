'use server'

import { revalidatePath } from 'next/cache'
import { decideRestock, requestRestock, restockPosts } from '../../../domain/financiar/stock'
import { refuseUnless } from '../../../lib/session'
import { withStore } from '../../../twin/request'
import { getT } from '../../../lib/i18n/server'
import { tr } from '../../../lib/i18n/glossary-pages'
import type { FinResult } from '../../../components/financiar/action-form'

/** A request for stock at one place: the quantities typed per product (`qty:<sku>`), asked by the post that supplies the place. */
export async function requestRestockAction(_: FinResult | null, data: FormData): Promise<FinResult> {
  const refused = await refuseUnless('organizator')
  if (refused) return refused
  const { lang, t } = await getT()
  return withStore((store) => {
    const place = String(data.get('place') ?? '')
    const { requester } = restockPosts(store, place)
    if (!requester) return { error: t('fin.stoc.err.norequester') }
    const lines = [...data.entries()]
      .filter(([k]) => k.startsWith('qty:'))
      .map(([k, v]) => ({ sku: k.slice(4), qty: Number(v) }))
      .filter((l) => Number.isFinite(l.qty) && l.qty > 0)
    const r = requestRestock(store, { work_point_id: place, lines, requested_by_post_id: requester.id }, new Date())
    if (!r.ok) return { error: tr(lang, r.errors[0].message) }
    revalidatePath('/consola/stoc')
    return { done: true as const, message: t('fin.stoc.written', { id: r.value.id }) }
  })
}

/** The decision on a request, taken by the post above the one who asked. */
export async function decideRestockAction(_: FinResult | null, data: FormData): Promise<FinResult> {
  const refused = await refuseUnless('organizator')
  if (refused) return refused
  const { lang, t } = await getT()
  return withStore((store) => {
    const request = store.stockRequests.get(String(data.get('id') ?? ''))
    const { decider } = request ? restockPosts(store, request.work_point_id) : { decider: null }
    if (!request || !decider) return { error: t('fin.stoc.err.missing') }
    const r = decideRestock(store, request.id, { approve: data.get('approve') === 'da', decided_by_post_id: decider.id }, new Date())
    if (!r.ok) return { error: tr(lang, r.errors[0].message) }
    revalidatePath('/consola/stoc')
    return { done: true as const, message: r.value.status === 'aprobata' ? t('fin.stoc.approved') : t('fin.stoc.refused') }
  })
}
