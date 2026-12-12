import type { Conflict } from '../juridic/conflicts'
import type { Bani, Benefit } from '../types'

/** One valid line of the ticket list. `fee_amount` is in RON, like `Product.fee_amount` for a fixed fee. */
export interface ProductDraft {
  /** 1-based line of the pasted text. */
  line: number
  name: string
  price: Bani
  fee_amount: number
  stock: number
  nr_of_days: number
  installments_max_count: number | null
  /** `YYYY-MM-DD`, the first day the ticket is valid. */
  starts_on: string
}

export interface BenefitDraft {
  line: number
  name: string
  kind: Benefit['kind']
  value: Bani
  stock: number
}

export interface LineError {
  line: number
  message: string
}

export interface ChecklistItem {
  key: 'rules' | 'conflicts' | 'lines' | 'products'
  label: string
  done: boolean
  detail: string
}

export type LaunchProduct = ProductDraft & { sku: string }

export interface LaunchDraft {
  id: string
  organizer: string
  event: string
  store_code: string
  products: LaunchProduct[]
  benefits: BenefitDraft[]
  /** Errors on the ticket list and on the product list; both stop publishing. */
  ticket_errors: LineError[]
  product_errors: LineError[]
  document_id: string
  document_name: string
  rule_ids: string[]
  /** Tickets per person. From a `tickets.limit` rule when the regulation has one, otherwise 6. */
  ticket_limit: number
  ticket_limit_source: 'regulament' | 'implicit'
  conflicts: Conflict[]
  checklist: ChecklistItem[]
  status: 'pregatit' | 'publicat'
  created_at: string
  published_at: string | null
}
