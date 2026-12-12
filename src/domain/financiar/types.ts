import type { Bani } from '../types'

export type { Bani }

/** What a contractor does. Every name in the seed is invented and says „Demo”. */
export const FIRM_KINDS = ['paza', 'curatenie', 'catering', 'tehnic', 'medical', 'transport'] as const
export type FirmKind = (typeof FIRM_KINDS)[number]

export const FIRM_KIND_LABEL: Record<FirmKind, string> = {
  paza: 'Pază',
  curatenie: 'Curățenie și sanitar',
  catering: 'Catering',
  tehnic: 'Tehnic',
  medical: 'Medical',
  transport: 'Transport',
}

/** A contractor firm. The tax number is a clearly fake one (`DEMO-0001`), never a real CUI. */
export interface Firm {
  id: string
  name: string
  kind: FirmKind
  /** `DEMO-` and four digits. */
  cui: string
  contact: { name: string; role: string; email: string; phone: string }
  /** The department that manages the firm. */
  department_id: string
  /** The places where the firm works. */
  work_point_ids: string[]
  synthetic: true
}

export const CONTRACT_STATUSES = ['ciorna', 'semnat', 'in_derulare', 'incheiat'] as const
export type ContractStatus = (typeof CONTRACT_STATUSES)[number]

export const CONTRACT_STATUS_LABEL: Record<ContractStatus, string> = {
  ciorna: 'Ciornă',
  semnat: 'Semnat',
  in_derulare: 'În derulare',
  incheiat: 'Încheiat',
}

/** `prestari`: the firm works for the organiser and the organiser pays. `concesiune`: the firm pays the organiser for a place (a stand). */
export type ContractKind = 'prestari' | 'concesiune'

export interface ContractTerm {
  label: string
  /** `YYYY-MM-DD`. */
  due: string
}

export interface Contract {
  id: string
  firm_id: string
  kind: ContractKind
  /** The department the contract belongs to: its part of the accounts. */
  department_id: string
  subject: string
  /** Integer bani, demo value. */
  value: Bani
  /** `YYYY-MM-DD`. */
  start: string
  end: string
  status: ContractStatus
  /** The post that answers for the contract. */
  owner_post_id: string
  work_point_id: string
  terms: ContractTerm[]
}

export const INVOICE_STATUSES = ['emisa', 'aprobata', 'platita', 'restanta'] as const
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number]

/** One of the two approvals. `decision_id` is null for the ones the starting data carries. */
export interface Approval {
  by_post_id: string
  at: string
  decision_id: string | null
}

/**
 * An invoice. `status` is what is written: `emisa`, `aprobata` (both approvals given) or `platita`. `restanta` is never written: it is
 * what an unpaid invoice past its due date is at a given moment (`statusAt`). The firm, the department and the direction (to pay or to
 * collect) come from the contract.
 */
export interface Invoice {
  id: string
  contract_id: string
  /** `YYYY-MM-DD`. */
  issued: string
  due: string
  amount: Bani
  status: 'emisa' | 'aprobata' | 'platita'
  /** First step: the head of the department. Second step: the finance department. */
  approval_department?: Approval
  approval_finance?: Approval
  paid_at?: string
  paid_decision_id?: string | null
}

/** What a department may spend: the rest (committed, paid, left) is worked out from the contracts and the invoices. */
export interface Budget {
  department_id: string
  /** Integer bani, demo value. */
  allocated: Bani
}

export const MOVE_KINDS = ['livrare', 'corectie', 'pierdere'] as const
export type MoveKind = (typeof MOVE_KINDS)[number]

/** A movement of stock at one place and one product, in units. A delivery has a future `at` until it arrives. */
export interface StockMove {
  id: string
  work_point_id: string
  sku: string
  at: string
  qty: number
  kind: MoveKind
  request_id: string | null
  by_post_id: string | null
}

export type RequestStatus = 'ceruta' | 'aprobata' | 'refuzata'

export interface RestockRequest {
  id: string
  work_point_id: string
  lines: { sku: string; qty: number }[]
  requested_by_post_id: string
  requested_at: string
  status: RequestStatus
  decision_id: string
  decided_by_post_id: string | null
  decided_at: string | null
  /** When the delivery arrives, for an approved request. */
  delivery_at: string | null
}

export type Result<T> = { ok: true; value: T } | { ok: false; errors: { code: string; message: string }[] }
