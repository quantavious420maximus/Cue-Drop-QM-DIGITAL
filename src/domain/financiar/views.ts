import type { Store } from '../store'
import type { FinView } from './access'
import { mayAccount } from './access'
import type { Bani, Budget, Contract, Firm, Invoice, InvoiceStatus } from './types'

/** The calendar day of an instant (UTC fields are the wall clock, as everywhere in the app). */
export const dayOf = (at: Date): string => at.toISOString().slice(0, 10)

const DAY = 86_400_000
const daysBetween = (from: string, to: string): number => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY)

/** What an invoice is at a moment: paid, or unpaid and past its due day (`restanta`), or what is written. */
export function statusAt(invoice: Invoice, now: Date): InvoiceStatus {
  if (invoice.status === 'platita') return 'platita'
  return invoice.due < dayOf(now) ? 'restanta' : invoice.status
}

/** Days an unpaid invoice is late at a moment, 0 when it is not. */
export const daysLate = (invoice: Invoice, now: Date): number => (invoice.status !== 'platita' && invoice.due < dayOf(now) ? daysBetween(invoice.due, dayOf(now)) : 0)

export const invoiceNumber = (invoice: Pick<Invoice, 'id'>): string => `DEMO-${invoice.id.replace('fct-', '')}`

/** Whether the invoice is money the organiser pays out (`de_platit`) or money it collects (`de_incasat`). */
export const directionOf = (contract: Pick<Contract, 'kind'>): 'de_platit' | 'de_incasat' => (contract.kind === 'concesiune' ? 'de_incasat' : 'de_platit')

export interface FirmRow {
  firm: Firm
  department: string
  contracts: number
  /** Value of the contracts that are not drafts, in bani. */
  value: Bani
  /** The posts of the structure whose „Angajator” is this firm. */
  people: number
}

export interface ContractRow {
  contract: Contract
  firm: string
  department: string
  owner: string
  place: string
  invoiced: Bani
  paid: Bani
}

export interface InvoiceRow {
  invoice: Invoice
  number: string
  status: InvoiceStatus
  direction: 'de_platit' | 'de_incasat'
  firm: string
  department_id: string
  department: string
  contract_subject: string
  work_point_id: string
  days_late: number
  /** Where the invoice stands in the two approvals, in words. */
  step: string
}

export interface BudgetRow {
  department_id: string
  department: string
  allocated: Bani
  committed: Bani
  paid: Bani
  /** `allocated - committed`: negative when the department committed more than it was given. */
  left: Bani
  over: boolean
}

const departmentName = (store: Store, id: string): string => store.departments.get(id)?.name ?? id
const placeName = (store: Store, id: string): string => store.workPoints.get(id)?.display_name ?? id

/** The contracts a view may see, by id. */
export function contractsOf(store: Store, view: FinView): Contract[] {
  return [...store.contracts.values()].filter((c) => mayAccount(view, c.department_id)).sort((a, b) => a.id.localeCompare(b.id))
}

export function contractRows(store: Store, view: FinView): ContractRow[] {
  const invoices = [...store.invoices.values()]
  return contractsOf(store, view).map((contract) => {
    const mine = invoices.filter((i) => i.contract_id === contract.id)
    return {
      contract,
      firm: store.firms.get(contract.firm_id)?.name ?? contract.firm_id,
      department: departmentName(store, contract.department_id),
      owner: store.posts.get(contract.owner_post_id)?.title ?? contract.owner_post_id,
      place: placeName(store, contract.work_point_id),
      invoiced: mine.reduce((n, i) => n + i.amount, 0),
      paid: mine.filter((i) => i.status === 'platita').reduce((n, i) => n + i.amount, 0),
    }
  })
}

export function firmRows(store: Store, view: FinView): FirmRow[] {
  const contracts = contractsOf(store, view)
  const employers = new Map<string, number>()
  for (const p of store.posts.values()) employers.set(p.employer, (employers.get(p.employer) ?? 0) + 1)
  return [...store.firms.values()]
    .map((firm): FirmRow => {
      const own = contracts.filter((c) => c.firm_id === firm.id)
      return { firm, department: departmentName(store, firm.department_id), contracts: own.length, value: own.filter((c) => c.status !== 'ciorna').reduce((n, c) => n + c.value, 0), people: employers.get(firm.name) ?? 0 }
    })
    .filter((r) => mayAccount(view, r.firm.department_id) || r.contracts > 0)
    .sort((a, b) => a.firm.id.localeCompare(b.firm.id))
}

export function invoiceRows(store: Store, view: FinView, now: Date): InvoiceRow[] {
  const out: InvoiceRow[] = []
  for (const invoice of store.invoices.values()) {
    const contract = store.contracts.get(invoice.contract_id)
    if (!contract || !mayAccount(view, contract.department_id)) continue
    const status = statusAt(invoice, now)
    const step = invoice.status === 'platita' ? 'plătită' : invoice.approval_finance ? 'aprobată de Financiar' : invoice.approval_department ? 'aprobată de șeful departamentului, urmează Financiar' : 'așteaptă șeful departamentului'
    out.push({
      invoice,
      number: invoiceNumber(invoice),
      status,
      direction: directionOf(contract),
      firm: store.firms.get(contract.firm_id)?.name ?? contract.firm_id,
      department_id: contract.department_id,
      department: departmentName(store, contract.department_id),
      contract_subject: contract.subject,
      work_point_id: contract.work_point_id,
      days_late: daysLate(invoice, now),
      step,
    })
  }
  return out.sort((a, b) => b.days_late - a.days_late || a.invoice.due.localeCompare(b.invoice.due) || a.invoice.id.localeCompare(b.invoice.id))
}

/** The budgets a view may see: what is allocated, what the contracts commit (everything but drafts), what the paid invoices of those contracts add up to, and what is left. */
export function budgetRows(store: Store, view: FinView): BudgetRow[] {
  const contracts = [...store.contracts.values()].filter((c) => c.kind === 'prestari')
  const invoices = [...store.invoices.values()]
  return [...store.budgets.values()]
    .filter((b: Budget) => mayAccount(view, b.department_id))
    .map((b): BudgetRow => {
      const mine = contracts.filter((c) => c.department_id === b.department_id)
      const committed = mine.filter((c) => c.status !== 'ciorna').reduce((n, c) => n + c.value, 0)
      const ids = new Set(mine.map((c) => c.id))
      const paid = invoices.filter((i) => ids.has(i.contract_id) && i.status === 'platita').reduce((n, i) => n + i.amount, 0)
      return { department_id: b.department_id, department: departmentName(store, b.department_id), allocated: b.allocated, committed, paid, left: b.allocated - committed, over: committed > b.allocated }
    })
    .sort((a, b) => a.department_id.localeCompare(b.department_id, 'en', { numeric: true }))
}
