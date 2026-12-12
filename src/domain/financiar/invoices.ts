import { append } from '../journal'
import type { Store } from '../store'
import { recordDecision } from '../structura/decisions'
import { findPost } from '../structura/roles'
import type { Post } from '../structura/types'
import { FINANCE_DEPARTMENTS } from './access'
import { financeNow } from './clock'
import { daysLate, directionOf, invoiceNumber } from './views'
import { formatLei } from './money'
import type { Approval, ContractStatus, Invoice, Result } from './types'

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

export type ApprovalStep = 'departament' | 'financiar'

/** Heads of the finance departments and the director of their direction: the people who give the second approval and pay. */
const isFinanceHead = (store: Store, post: Post): boolean => {
  if (post.level === 'sef_departament') return post.department_id !== null && FINANCE_DEPARTMENTS.includes(post.department_id)
  if (post.level === 'director_directie') return store.departments.get(FINANCE_DEPARTMENTS[0])?.direction_id === post.direction_id
  return false
}

/** The head of the department that owns the invoice, or the director of its direction: the people who give the first approval. */
const isDepartmentHead = (store: Store, post: Post, departmentId: string): boolean => {
  if (post.level === 'sef_departament') return post.department_id === departmentId
  if (post.level === 'director_directie') return store.departments.get(departmentId)?.direction_id === post.direction_id
  return false
}

const context = (store: Store, invoice: Invoice) => {
  const contract = store.contracts.get(invoice.contract_id)
  const firm = contract ? store.firms.get(contract.firm_id) : undefined
  return contract && firm ? { contract, firm } : null
}

/** The post that gives the first approval for a department: its head. */
export const departmentApprover = (store: Store, departmentId: string): Post | null => [...store.posts.values()].find((p) => p.department_id === departmentId && p.level === 'sef_departament') ?? null

/** The post that gives the second approval and pays: the treasurer, else the finance director. */
export const financeApprover = (store: Store): Post | null => findPost(store, 'Trezorier-șef') ?? findPost(store, 'Director financiar')

/**
 * One of the two approvals of an invoice. The first is the head of the department the contract belongs to, the second is Financiar and only
 * comes after the first. Each is written as a decision in the registry (what, where, who proposed, who decided, why), and the invoice keeps its id.
 * Refused for a post that is not entitled to that step, for a step out of order, for an invoice that is already paid.
 */
export function approveInvoice(store: Store, invoiceId: string, step: ApprovalStep, byPostId: string, now: Date): Result<Invoice> {
  const invoice = store.invoices.get(invoiceId)
  if (!invoice) return fail('INVOICE_NOT_FOUND', 'Factura nu există.')
  const ctx = context(store, invoice)
  if (!ctx) return fail('CONTRACT_NOT_FOUND', 'Factura nu are un contract valid.')
  const by = store.posts.get(byPostId)
  if (!by) return fail('POST_NOT_FOUND', `Postul ${byPostId} nu există.`)
  if (invoice.status === 'platita') return fail('ALREADY_PAID', 'Factura e plătită: nu se mai aprobă.')
  const owner = store.posts.get(ctx.contract.owner_post_id)
  if (step === 'departament') {
    if (invoice.approval_department) return fail('ALREADY_APPROVED', 'Șeful departamentului a aprobat deja factura.')
    if (!isDepartmentHead(store, by, ctx.contract.department_id)) return fail('NOT_ENTITLED', 'Prima aprobare e a șefului departamentului căruia îi aparține contractul.')
  } else {
    if (!invoice.approval_department) return fail('STEP_ORDER', 'Financiar aprobă abia după șeful departamentului.')
    if (invoice.approval_finance) return fail('ALREADY_APPROVED', 'Financiar a aprobat deja factura.')
    if (!isFinanceHead(store, by)) return fail('NOT_ENTITLED', 'A doua aprobare e a Financiarului: șeful unui departament financiar sau directorul direcției.')
    if (invoice.approval_department.by_post_id === byPostId) return fail('SELF_APPROVAL', 'Cele două aprobări sunt ale a doi oameni diferiți.')
  }
  const proposer = step === 'departament' ? owner : store.posts.get(invoice.approval_department?.by_post_id ?? '')
  if (!proposer || proposer.id === by.id) return fail('SELF_APPROVAL', 'Cine propune nu poate și hotărî.')
  const label = step === 'departament' ? 'Aprobă, pasul 1 din 2' : 'Aprobă, pasul 2 din 2'
  const decision = recordDecision(
    store,
    {
      what: `Aprobarea facturii ${invoiceNumber(invoice)} a ${ctx.firm.name}, ${formatLei(invoice.amount)}, pasul ${step === 'departament' ? '1 din 2, șeful departamentului' : '2 din 2, Financiar'}`,
      where_work_point_id: store.workPoints.has(ctx.contract.work_point_id) ? ctx.contract.work_point_id : 'central',
      proposed_by_post_id: proposer.id,
      based_on: `Contractul ${ctx.contract.id}, „${ctx.contract.subject}”, scadența ${invoice.due} (valori de demo).`,
      options: [{ label, consequence: step === 'departament' ? 'Factura merge la Financiar.' : 'Factura poate fi plătită.' }, { label: 'Nu aprobă', consequence: 'Factura rămâne cum e.' }],
      decided_by_post_id: by.id,
      chosen: label,
      why: step === 'departament' ? 'Prestația e confirmată de departament.' : 'Verificată de Financiar, se poate plăti.',
      changed: step === 'departament' ? 'prima aprobare dată' : 'a doua aprobare dată',
      source: 'factura',
      by: `organizator:${step}`,
    },
    now,
  )
  const approval: Approval = { by_post_id: by.id, at: now.toISOString(), decision_id: decision.id }
  const next: Invoice = step === 'departament' ? { ...invoice, approval_department: approval } : { ...invoice, approval_finance: approval, status: 'aprobata' }
  store.invoices.set(invoice.id, next)
  append(store, { type: 'financiar.invoice_approved', actor: by.id, subject: `invoice:${invoice.id}`, data: { invoice_id: invoice.id, step, decision_id: decision.id, work_point_id: ctx.contract.work_point_id, department_id: ctx.contract.department_id }, synthetic: true }, now)
  return { ok: true, value: next }
}

/**
 * Marks an approved invoice as paid (or, for one the organiser collects, as received). Financiar only, and only after both approvals. In the demo
 * no money moves anywhere: this writes a record and a decision, nothing else.
 */
export function payInvoice(store: Store, invoiceId: string, byPostId: string, now: Date): Result<Invoice> {
  const invoice = store.invoices.get(invoiceId)
  if (!invoice) return fail('INVOICE_NOT_FOUND', 'Factura nu există.')
  const ctx = context(store, invoice)
  if (!ctx) return fail('CONTRACT_NOT_FOUND', 'Factura nu are un contract valid.')
  const by = store.posts.get(byPostId)
  if (!by) return fail('POST_NOT_FOUND', `Postul ${byPostId} nu există.`)
  if (invoice.status === 'platita') return fail('ALREADY_PAID', 'Factura e deja plătită.')
  if (!invoice.approval_department || !invoice.approval_finance) return fail('NOT_APPROVED', 'Factura nu are cele două aprobări.')
  if (!isFinanceHead(store, by)) return fail('NOT_ENTITLED', 'Plata o înregistrează Financiar.')
  const incoming = directionOf(ctx.contract) === 'de_incasat'
  // how late it is, on the accounts' calendar: the simulated instant, not the real date
  const late = daysLate(invoice, financeNow(store, now))
  const proposer = store.posts.get(invoice.approval_department.by_post_id)
  if (!proposer || proposer.id === by.id) return fail('SELF_APPROVAL', 'Cine propune nu poate și hotărî.')
  const label = incoming ? 'Marchează încasată' : 'Marchează plătită'
  const decision = recordDecision(
    store,
    {
      what: `${incoming ? 'Încasarea' : 'Plata'} facturii ${invoiceNumber(invoice)} a ${ctx.firm.name}, ${formatLei(invoice.amount)}${late > 0 ? `, restantă de ${late} de zile` : ''}`,
      where_work_point_id: store.workPoints.has(ctx.contract.work_point_id) ? ctx.contract.work_point_id : 'central',
      proposed_by_post_id: proposer.id,
      based_on: `Contractul ${ctx.contract.id}, ambele aprobări date. Înregistrare de demo: nu se mișcă bani.`,
      options: [{ label, consequence: 'Factura trece în „plătită”.' }, { label: 'Nu acum', consequence: 'Factura rămâne aprobată.' }],
      decided_by_post_id: by.id,
      chosen: label,
      why: 'Cele două aprobări sunt date.',
      changed: 'factura e plătită',
      source: 'factura',
      by: 'organizator:plata',
    },
    now,
  )
  const next: Invoice = { ...invoice, status: 'platita', paid_at: now.toISOString(), paid_decision_id: decision.id }
  store.invoices.set(invoice.id, next)
  append(store, { type: 'financiar.invoice_paid', actor: by.id, subject: `invoice:${invoice.id}`, data: { invoice_id: invoice.id, decision_id: decision.id, work_point_id: ctx.contract.work_point_id, department_id: ctx.contract.department_id }, synthetic: true }, now)
  return { ok: true, value: next }
}

const NEXT: Partial<Record<ContractStatus, ContractStatus>> = { ciorna: 'semnat', semnat: 'in_derulare', in_derulare: 'incheiat' }

/** Moves a contract one state forward (draft, signed, running, ended). Only its department's head or Financiar; the state is written in the journal. */
export function advanceContract(store: Store, contractId: string, byPostId: string, now: Date): Result<ContractStatus> {
  const contract = store.contracts.get(contractId)
  if (!contract) return fail('CONTRACT_NOT_FOUND', 'Contractul nu există.')
  const by = store.posts.get(byPostId)
  if (!by) return fail('POST_NOT_FOUND', `Postul ${byPostId} nu există.`)
  if (!isDepartmentHead(store, by, contract.department_id) && !isFinanceHead(store, by)) return fail('NOT_ENTITLED', 'Starea unui contract o schimbă șeful departamentului lui sau Financiar.')
  const next = NEXT[contract.status]
  if (!next) return fail('ALREADY_ENDED', 'Contractul e încheiat.')
  store.contracts.set(contract.id, { ...contract, status: next })
  append(store, { type: 'financiar.contract_status', actor: by.id, subject: `contract:${contract.id}`, data: { contract_id: contract.id, from: contract.status, to: next, work_point_id: contract.work_point_id, department_id: contract.department_id }, synthetic: true }, now)
  return { ok: true, value: next }
}
