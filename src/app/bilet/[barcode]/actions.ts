'use server'

import { revalidatePath } from 'next/cache'
import { payInstallmentForTicket, planAmounts } from '../../../domain/installment-pay'
import { markRead } from '../../../domain/logistica/notify'
import { answerQuestionVia } from '../../../domain/suport/answer'
import { lazySupportDeps } from '../../../domain/suport/writer'
import type { Fact } from '../../../domain/suport/types'
import { getLang } from '../../../lib/i18n/server'
import { trShop } from '../../../lib/i18n/glossary-shop'
import { modelNote, withModelTrace } from '../../../lib/claude'
import { LIMIT_TEXT, takeModelRequest } from '../../../lib/model-limits'
import { callerKey, currentAccess } from '../../../lib/session'
import { withStore } from '../../../twin/request'
import { ticketing } from '../../../domain/platform'

export type AnswerView = {
  text: string
  facts: Fact[]
  escalated: boolean
  reason: 'conflict' | 'no_rule' | 'needs_human' | null
  /** Said when the answer came from the rules because the model was off, late or failed; null when nothing needs saying. */
  note: string | null
}

export type AskState = { answer: AnswerView } | { error: string }

/**
 * „Întreabă”: the classifier and the writer may be the model, so they are waited on between short store jobs and never inside one. One session may ask 10 questions on a ticket in
 * 10 minutes. When the model is off, late or failed, the rules answer alone and the card says so.
 */
export async function askAction(barcode: string, question: string): Promise<AskState> {
  const lang = await getLang()
  if (!takeModelRequest('ask', `${await callerKey()}|${barcode}`)) return { error: LIMIT_TEXT[lang] }
  const { value: r, trace } = await withModelTrace(() => answerQuestionVia((job) => withStore(job), { barcode, question, lang }, lazySupportDeps(), new Date()))
  if (!r.ok) return { error: r.errors[0].message }
  revalidatePath('/consola/suport')
  const { text, facts, escalated, escalation_reason } = r.value
  return { answer: { text, facts, escalated, reason: escalation_reason, note: trace.failed ? modelNote(lang, trace.failed) : null } }
}

/** „Am înțeles” on a schedule notice. */
export async function readNoticeAction(formData: FormData): Promise<void> {
  return withStore(async (store) => {
    const id = String(formData.get('id') ?? '')
    const r = markRead(store, id, new Date())
    if (r.ok) revalidatePath(`/bilet/${r.value.barcode}`)
  })
}

export type PayInstallmentState = { paid: { number: number; paid: number; left: number; complete: boolean } } | { error: string }

/** „Plătește rata”: the simulated payment of the next instalment of this ticket's order. Only the ticket's buyer (or the owner) may; nothing is charged. */
export async function payInstallmentAction(barcode: string): Promise<PayInstallmentState> {
  const lang = await getLang()
  return withStore(async (store) => {
    const before = ticketing(store).ticket(barcode)
    const plan = before ? ticketing(store).installmentPlan(`PLAN-${before.order_increment_id}`) : undefined
    const wasNext = plan?.payments.find((p) => p.status !== 'paid')
    const r = payInstallmentForTicket(store, await currentAccess(), barcode, new Date())
    if (!r.ok) return { error: trShop(lang, r.errors[0].message) }
    revalidatePath(`/bilet/${barcode}`)
    revalidatePath('/bilete')
    const { paid, left } = planAmounts(r.value)
    return { paid: { number: wasNext?.installment_number ?? r.value.paid_count, paid, left, complete: r.value.status === 'completed' } }
  })
}
