import type { Scope } from '../control/scope'

/** The departments that are „Financiar”: finance and controlling, treasury and payments, billing and collections, accounting and tax. */
export const FINANCE_DEPARTMENTS: readonly string[] = ['dep-13', 'dep-14', 'dep-15', 'dep-16']

/**
 * What part of the accounts a session may see. `all`: the owner, the organiser and Financiar see every contract, invoice and budget.
 * Anybody else sees the accounts of the departments whose scope they own whole, and no others: a team lead or a person at a place owns no department.
 */
export interface FinView {
  all: boolean
  departments: ReadonlySet<string>
}

export const ALL_ACCOUNTS: FinView = { all: true, departments: new Set() }
export const NO_ACCOUNTS: FinView = { all: false, departments: new Set() }

/** The accounts a scope may see: the same scope the rest of Event Control uses, so nothing is decided twice. */
export function finViewOf(scope: Scope | null): FinView {
  if (!scope) return NO_ACCOUNTS
  if (scope.kind === 'all' || FINANCE_DEPARTMENTS.some((d) => scope.department_ids.has(d))) return ALL_ACCOUNTS
  return { all: false, departments: scope.department_ids }
}

/** The accounts of one department, as the department's own page shows them. */
export const accountsOf = (departmentId: string): FinView => ({ all: false, departments: new Set([departmentId]) })

export const mayAccount = (view: FinView, departmentId: string): boolean => view.all || view.departments.has(departmentId)
