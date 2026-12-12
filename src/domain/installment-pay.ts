import { NOT_AUTHORIZED, ownsTicket, type Access } from './acces/access'
import { payInstallmentNow, planForOrder } from './installment-plans'
import type { Store } from './store'
import type { Bani, InstallmentPlan, Result } from './types'

/** What a plan has taken in so far and what is left, in bani. The two always add up to the plan's total. */
export function planAmounts(plan: InstallmentPlan): { paid: Bani; left: Bani } {
  const paid = plan.payments.reduce((n, p) => (p.status === 'paid' ? n + p.amount : n), 0)
  return { paid, left: plan.total_amount - paid }
}

/** The first instalment not paid yet, which reads as overdue once its date has passed; null when the plan is complete. */
export const nextInstallment = (plan: InstallmentPlan) => plan.payments.find((p) => p.status !== 'paid') ?? null

/**
 * „Plătește rata” on a ticket's page: the simulated payment of the next instalment of the plan of the ticket's order. Nothing is charged.
 * Only the ticket's buyer (a client session made for that e-mail) or the owner may do it; the plan is found from the ticket, never from an id sent by the page.
 * A late instalment is paid like any other (the domain keeps no late fee); a plan that is already complete answers `PLAN_NOT_ACTIVE`.
 */
export function payInstallmentForTicket(store: Store, access: Access | null, barcode: string, now: Date): Result<InstallmentPlan> {
  if (!ownsTicket(store, access, barcode)) return { ok: false, errors: [NOT_AUTHORIZED] }
  const ticket = store.tickets.get(barcode)
  const plan = ticket ? planForOrder(store, ticket.order_increment_id, now) : null
  if (!plan) return { ok: false, errors: [{ code: 'PLAN_NOT_FOUND', message: 'Comanda aceasta nu este plătită în rate.' }] }
  return payInstallmentNow(store, plan.plan_id, now)
}
