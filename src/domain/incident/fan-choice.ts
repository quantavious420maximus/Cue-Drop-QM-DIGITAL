import { append } from '../journal'
import { COMPENSATION_PREFIX } from '../logistica/seed'
import { listSlots } from '../logistica/program'
import { ticketDay } from '../logistica/move'
import type { Notification } from '../logistica/types'
import type { Store } from '../store'
import type { SupportCase } from '../types'
import { choiceConfirmation } from './texts'
import { FAN_CHOICES, type FanChoice, type FanChoiceKind, type Result } from './types'
import { ticketing } from '../platform'

type Err = { code: string; message: string }
const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message } as Err] })

const key = (reportId: string, barcode: string) => `${reportId}|${barcode}`
const MAX_DETAIL = 300

/** The notice that offered this ticket a choice, newest first. */
export function offeredChoice(store: Store, barcode: string): Notification | null {
  return (
    [...store.notifications.values()]
      .filter((n) => n.barcode === barcode && n.incident)
      .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id))[0] ?? null
  )
}

export const choiceOf = (store: Store, reportId: string, barcode: string): FanChoice | null => store.choices.get(key(reportId, barcode)) ?? null

/** The benefits an organiser may give for a changed programme that still have stock. */
export const compensationBenefits = (store: Store) => [...store.benefits.values()].filter((b) => b.id.startsWith(COMPENSATION_PREFIX) && b.stock > 0)

/** The days of the programme a ticket could move to: every day but the one it has. */
export function otherDays(store: Store, barcode: string): string[] {
  const ticket = ticketing(store).ticket(barcode)
  const current = ticket ? ticketDay(store, ticket) : null
  return [...new Set(listSlots(store).filter((s) => s.change?.kind !== 'anulat').map((s) => s.day))].filter((d) => d !== current).sort()
}

/**
 * What the ticket's owner picked from the notice. One choice per ticket and notice.
 * `alta_zi`: `detail` is a day of the programme and the ticket becomes valid on it. `beneficiu`: `detail` is a benefit
 * with stock, which goes down by one. `rambursare`: opens a support case for a person (reason `needs_human`) and nothing
 * else: no money moves and nothing promises it.
 */
export function chooseFanOption(store: Store, barcode: string, choice: string, detail: string, now: Date): Result<FanChoice> {
  const ticket = ticketing(store).ticket(barcode)
  if (!ticket) return fail('TICKET_NOT_FOUND', 'Nu am găsit biletul cu acest cod.')
  const notice = offeredChoice(store, barcode)
  if (!notice?.incident) return fail('NO_CHOICE_OFFERED', 'Pentru biletul acesta nu e nicio alegere de făcut.')
  if (!(FAN_CHOICES as readonly string[]).includes(choice)) return fail('BAD_CHOICE', 'Alege una dintre variantele de pe bilet.')
  const kind = choice as FanChoiceKind
  if (!notice.incident.choices.includes(kind)) return fail('CHOICE_NOT_OFFERED', 'Varianta aceasta nu e printre cele oferite pentru biletul tău.')
  const reportId = notice.incident.report_id
  if (store.choices.has(key(reportId, barcode))) return fail('ALREADY_CHOSEN', 'Ai ales deja pentru acest bilet. Alegerea nu se mai schimbă aici.')
  const text = detail.trim()
  if (text.length > MAX_DETAIL) return fail('DETAIL_TOO_LONG', `Textul poate avea cel mult ${MAX_DETAIL} de caractere.`)

  let case_id: string | null = null

  if (kind === 'alta_zi') {
    if (!otherDays(store, barcode).includes(text)) return fail('BAD_DAY', 'Alege o zi din program, alta decât cea de acum.')
    store.tickets.set(barcode, { ...ticket, valid_day: text })
  } else if (kind === 'beneficiu') {
    const benefit = store.benefits.get(text)
    if (!benefit || !benefit.id.startsWith(COMPENSATION_PREFIX)) return fail('BAD_BENEFIT', 'Alege unul dintre beneficiile din listă.')
    if (benefit.stock <= 0) return fail('OUT_OF_STOCK', `Nu mai e stoc pentru ${benefit.name}.`)
    store.benefits.set(benefit.id, { ...benefit, stock: benefit.stock - 1 })
  } else {
    const report = store.reports.get(reportId)
    const created: SupportCase = {
      id: crypto.randomUUID(),
      barcode,
      question: `Cerere de rambursare după schimbarea programului${report ? ` („${report.act_name}”)` : ''}.${text ? ` Nota fanului: ${text}` : ''}`,
      intent: 'refund',
      facts: [{ label: 'Bilet', value: ticket.name, source: { ticket_field: 'name' } }],
      status: 'open',
      reason: 'needs_human',
      created_at: now.toISOString(),
      closed_at: null,
    }
    store.cases.set(created.id, created)
    case_id = created.id
    append(store, { type: 'support.escalated', actor: null, subject: `case:${created.id}`, data: { intent: 'refund', reason: 'needs_human', barcode }, synthetic: true }, now)
  }

  const saved: FanChoice = { report_id: reportId, barcode, choice: kind, detail: text, at: now.toISOString(), case_id }
  store.choices.set(key(reportId, barcode), saved)
  append(store, { type: 'fan.chose', actor: ticket.customer_email, subject: `ticket:${barcode}`, data: { report_id: reportId, choice: kind, detail: kind === 'rambursare' ? '' : text }, synthetic: true }, now)
  return { ok: true, value: saved }
}

/** What the ticket says after the choice. */
export function confirmationFor(store: Store, c: FanChoice): string {
  return choiceConfirmation(c.choice, c.detail, c.choice === 'beneficiu' ? store.benefits.get(c.detail)?.name : undefined)
}

/** How many tickets were told and what they chose, for the console. */
export function fanChoiceCounts(store: Store, reportId: string): { notified: number; alta_zi: number; beneficiu: number; rambursare: number; fara_alegere: number } {
  const notified = new Set([...store.notifications.values()].filter((n) => n.incident?.report_id === reportId).map((n) => n.barcode)).size
  const mine = [...store.choices.values()].filter((c) => c.report_id === reportId)
  const count = (k: FanChoiceKind) => mine.filter((c) => c.choice === k).length
  return { notified, alta_zi: count('alta_zi'), beneficiu: count('beneficiu'), rambursare: count('rambursare'), fara_alegere: Math.max(0, notified - mine.length) }
}
