'use server'

import { revalidatePath } from 'next/cache'
import { approveInvoice, departmentApprover, financeApprover, payInvoice, type ApprovalStep } from '../../../domain/financiar/invoices'
import { refuseUnless } from '../../../lib/session'
import { withStore } from '../../../twin/request'
import { getT } from '../../../lib/i18n/server'
import { tr } from '../../../lib/i18n/glossary-pages'
import type { FinResult } from '../../../components/financiar/action-form'

const text = (data: FormData, key: string): string => String(data.get(key) ?? '')

/**
 * An approval of an invoice. The organiser (or the owner) gives it in the demo as the post the rule names: the head of the department for the
 * first step, Financiar for the second. The decision is written in the registry under that post.
 */
export async function approveInvoiceAction(_: FinResult | null, data: FormData): Promise<FinResult> {
  const refused = await refuseUnless('organizator')
  if (refused) return refused
  const { lang, t } = await getT()
  return withStore((store) => {
    const step: ApprovalStep = text(data, 'step') === 'financiar' ? 'financiar' : 'departament'
    const invoice = store.invoices.get(text(data, 'id'))
    const contract = invoice ? store.contracts.get(invoice.contract_id) : undefined
    const by = step === 'departament' ? (contract ? departmentApprover(store, contract.department_id) : null) : financeApprover(store)
    if (!invoice || !by) return { error: t('fin.inv.err.missing') }
    const r = approveInvoice(store, invoice.id, step, by.id, new Date())
    if (!r.ok) return { error: tr(lang, r.errors[0].message) }
    revalidatePath('/consola/facturi')
    return { done: true as const, message: t('fin.inv.approved', { title: by.title }) }
  })
}

/** The payment, written by Financiar (the treasurer). Nothing moves: a record and a decision. */
export async function payInvoiceAction(_: FinResult | null, data: FormData): Promise<FinResult> {
  const refused = await refuseUnless('organizator')
  if (refused) return refused
  const { lang, t } = await getT()
  return withStore((store) => {
    const by = financeApprover(store)
    if (!by) return { error: t('fin.inv.err.nopayer') }
    const r = payInvoice(store, text(data, 'id'), by.id, new Date())
    if (!r.ok) return { error: tr(lang, r.errors[0].message) }
    revalidatePath('/consola/facturi')
    return { done: true as const, message: t('fin.inv.recorded') }
  })
}
