import { REFERENCE_DAY } from '../financiar/seed'
import type { Contract, Invoice } from '../financiar/types'
import { invoiceNumber } from '../financiar/views'
import type { Store } from '../store'
import { intOf, shiftDay } from './seed'

/** Above this value (in bani, 700.000 lei) a contract is signed by the director of the direction, not by the head of the department alone. */
export const DIRECTOR_SIGNS_FROM = 70_000_000

/**
 * A commercial contract with what the starting data does not carry: the number, the day it was signed and who signed for each side. The organiser's
 * signatory is a person of the structure (the head of the contract's department, or the director of its direction for a large contract); the firm's is
 * the contact person the firm already has. Worked out from the contract, the same every time, never stored: a draft has a number and no signing day.
 */
export interface ContractRecord extends Contract {
  /** `CTR-2026-014`: the order of the contracts in the accounts. */
  number: string
  /** Null for a draft: it is not signed yet. */
  signed_at: string | null
  /** The post of the organiser's signatory (a person of the structure). */
  org_signatory_post_id: string
  org_signatory_name: string
  org_signatory_role: string
  firm_signatory_name: string
  firm_signatory_role: string
}

export interface InvoiceRecord extends Invoice {
  /** `DEMO-0001`, the number the invoices page shows. */
  number: string
  /** The commercial contract the invoice belongs to. */
  contract_number: string
  /** The department of that contract: whose accounts the invoice is in. */
  department_id: string
}

const seqOf = (c: Pick<Contract, 'id'>): number => Number(c.id.replace(/\D/g, '')) || 0

/** The number of a contract, from its id and the year it starts: stable even before it is signed. */
export const contractNumber = (c: Pick<Contract, 'id' | 'start'>): string => `CTR-${c.start.slice(0, 4)}-${String(seqOf(c)).padStart(3, '0')}`

/** The day a contract was signed: some weeks before it starts, never after the day the demo is built around. Null for a draft. */
export function signedAt(c: Pick<Contract, 'id' | 'start' | 'status'>): string | null {
  if (c.status === 'ciorna') return null
  const day = shiftDay(c.start, -intOf(`signed:${c.id}`, 14, 40))
  return day > REFERENCE_DAY ? shiftDay(REFERENCE_DAY, -intOf(`signed-late:${c.id}`, 1, 6)) : day
}

export function contractRecord(store: Store, c: Contract): ContractRecord {
  const dep = store.departments.get(c.department_id)
  const posts = [...store.posts.values()]
  const head = posts.find((p) => p.department_id === c.department_id && p.level === 'sef_departament')
  const director = dep ? posts.find((p) => p.level === 'director_directie' && p.direction_id === dep.direction_id) : undefined
  const signer = (c.value >= DIRECTOR_SIGNS_FROM ? director : undefined) ?? head ?? store.posts.get(c.owner_post_id)
  const firm = store.firms.get(c.firm_id)
  return {
    ...c,
    number: contractNumber(c),
    signed_at: signedAt(c),
    org_signatory_post_id: signer?.id ?? '',
    org_signatory_name: signer?.holder ?? '-',
    org_signatory_role: signer?.title ?? '-',
    firm_signatory_name: firm?.contact.name ?? '-',
    firm_signatory_role: firm?.contact.role ?? '-',
  }
}

export function invoiceRecord(store: Store, i: Invoice): InvoiceRecord {
  const c = store.contracts.get(i.contract_id)
  return { ...i, number: invoiceNumber(i), contract_number: c ? contractNumber(c) : '-', department_id: c?.department_id ?? '' }
}

export const contractRecords = (store: Store): ContractRecord[] => [...store.contracts.values()].sort((a, b) => a.id.localeCompare(b.id)).map((c) => contractRecord(store, c))
export const invoiceRecords = (store: Store): InvoiceRecord[] => [...store.invoices.values()].sort((a, b) => a.id.localeCompare(b.id)).map((i) => invoiceRecord(store, i))
