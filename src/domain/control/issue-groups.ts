import { formatLei } from '../financiar/money'
import type { FinanceFacts, IssueKind } from './types'

/** The issue kinds of the accounts. Kept here, apart from the accounts' own module, so the browser can use it without pulling in the store. */
const FINANCE_KINDS: readonly IssueKind[] = ['factura_restanta', 'buget_depasit']
export const isFinanceKind = (kind: IssueKind): boolean => FINANCE_KINDS.includes(kind)

interface Listed {
  kind: IssueKind
  finance?: FinanceFacts
}

/** The list „Ce cere atenție” in two tabs: what happens on the ground, and the accounts. */
export type IssueTab = 'operational' | 'financiar'

/** The cards split into the two tabs, in the order they came. */
export function splitIssues<T extends Listed>(cards: readonly T[]): { operational: T[]; financiar: T[] } {
  const operational: T[] = []
  const financiar: T[] = []
  for (const c of cards) (isFinanceKind(c.kind) ? financiar : operational).push(c)
  return { operational, financiar }
}

export interface FinanceGroup<T> {
  department_id: string
  department: string
  /** The money behind the department's issues: late invoices and what a budget is over by, in integer bani. */
  total: number
  total_text: string
  cards: T[]
}

/** The accounts' issues filed under their department, the one with the most money first; a card with no department facts goes under „Altele”. */
export function financeGroups<T extends Listed>(cards: readonly T[]): FinanceGroup<T>[] {
  const groups = new Map<string, FinanceGroup<T>>()
  for (const c of cards) {
    const id = c.finance?.department_id ?? 'altele'
    const g = groups.get(id) ?? { department_id: id, department: c.finance?.department ?? 'Altele', total: 0, total_text: '', cards: [] }
    g.total += c.finance?.amount ?? 0
    g.cards.push(c)
    groups.set(id, g)
  }
  return [...groups.values()].map((g) => ({ ...g, total_text: formatLei(g.total) })).sort((a, b) => b.total - a.total || a.department.localeCompare(b.department, 'ro'))
}

/**
 * The number the „Probleme deschise” counter shows: just the count while the accounts raise nothing, else both
 * („3 operaționale · 13 financiare”) so thirteen finance lines do not read as thirteen emergencies on the ground.
 */
export function issueCountText(open: readonly Listed[]): string {
  const { operational, financiar } = splitIssues(open)
  return financiar.length === 0 ? String(operational.length) : `${operational.length} operaționale · ${financiar.length} financiare`
}
