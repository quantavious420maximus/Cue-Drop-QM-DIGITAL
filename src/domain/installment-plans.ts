import { append } from './journal'
import type { Store } from './store'
import type { InstallmentPlan, Order, Result } from './types'

export type { InstallmentPlan }

type Schedule = { installment_number: number; amount: number; due_date: string }[]

/** Creates the plan for an order paid in instalments. The first instalment is paid at checkout. */
export function createPlan(store: Store, order: Order, schedule: Schedule, now: Date): InstallmentPlan {
  const plan: InstallmentPlan = {
    plan_id: `PLAN-${order.order_number}`,
    order_increment_id: order.order_number,
    customer_email: order.email,
    total_amount: order.totals.grand_total,
    installments_count: schedule.length,
    paid_count: 1,
    status: 'active',
    payments: schedule.map((s) => ({
      payment_id: `${order.order_number}-R${s.installment_number}`,
      installment_number: s.installment_number,
      amount: s.amount,
      due_date: s.due_date,
      status: s.installment_number === 1 ? 'paid' : 'due',
      paid_at: s.installment_number === 1 ? now.toISOString() : null,
    })),
  }
  store.installmentPlans.set(plan.plan_id, plan)
  append(store, { type: 'installment.plan_created', actor: order.email, subject: `plan:${plan.plan_id}`, data: { order: order.order_number, count: plan.installments_count }, synthetic: true }, now)
  return plan
}

/** A plan as it reads on `now`: an unpaid instalment whose date has passed shows as overdue. */
function asOf(plan: InstallmentPlan, now: Date): InstallmentPlan {
  const today = now.toISOString().slice(0, 10)
  return {
    ...plan,
    payments: plan.payments.map((p) => ({ ...p, status: p.status === 'due' && p.due_date < today ? 'overdue' : p.status })),
  }
}

export function plansForCustomer(store: Store, email: string, now: Date): InstallmentPlan[] {
  const wanted = email.trim().toLowerCase()
  return [...store.installmentPlans.values()]
    .filter((p) => p.customer_email.toLowerCase() === wanted)
    .sort((a, b) => a.plan_id.localeCompare(b.plan_id))
    .map((p) => asOf(p, now))
}

export function planForOrder(store: Store, orderNumber: string, now: Date): InstallmentPlan | null {
  const plan = store.installmentPlans.get(`PLAN-${orderNumber}`)
  return plan ? asOf(plan, now) : null
}

/** Simulated payment of the next unpaid instalment. */
export function payInstallmentNow(store: Store, planId: string, now: Date): Result<InstallmentPlan> {
  const plan = store.installmentPlans.get(planId)
  if (!plan) return { ok: false, errors: [{ code: 'PLAN_NOT_FOUND', message: `Planul ${planId} nu există.` }] }
  if (plan.status !== 'active') return { ok: false, errors: [{ code: 'PLAN_NOT_ACTIVE', message: 'Planul de rate nu mai are rate de plătit.' }] }
  const next = plan.payments.find((p) => p.status !== 'paid')
  if (!next) return { ok: false, errors: [{ code: 'PLAN_NOT_ACTIVE', message: 'Planul de rate nu mai are rate de plătit.' }] }
  const payments = plan.payments.map((p) => (p === next ? { ...p, status: 'paid' as const, paid_at: now.toISOString() } : p))
  const paid_count = plan.paid_count + 1
  const updated: InstallmentPlan = { ...plan, payments, paid_count, status: paid_count >= plan.installments_count ? 'completed' : 'active' }
  store.installmentPlans.set(planId, updated)
  append(store, { type: 'installment.paid', actor: plan.customer_email, subject: `plan:${planId}`, data: { installment: next.installment_number, simulated: true }, synthetic: true }, now)
  return { ok: true, value: asOf(updated, now) }
}
