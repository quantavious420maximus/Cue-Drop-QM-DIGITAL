import type { Issue, IssueChain, IssueKind } from '../control/types'
import type { Store } from '../store'
import { findPost } from '../structura/roles'
import type { Post } from '../structura/types'
import { departmentApprover } from './invoices'
import { formatLei } from './money'
import { addDays } from './seed'
import { ALL_ACCOUNTS } from './access'
import { budgetRows, daysLate, invoiceRows } from './views'

/** The issue kinds the accounts raise. They sit at the command building, where Financiar works, and belong to Financiar. */
export const FINANCE_ISSUE_KINDS: readonly IssueKind[] = ['factura_restanta', 'buget_depasit']
export const isFinanceIssue = (kind: IssueKind): boolean => FINANCE_ISSUE_KINDS.includes(kind)

/** Severity of late invoices from how late the oldest one is. */
export const LATE_SEVERITY = { s2: 7, s3: 30 } as const

const unique = (posts: (Post | null)[]): Post[] => {
  const out: Post[] = []
  for (const p of posts) if (p && !out.some((x) => x.id === p.id)) out.push(p)
  return out
}

function chainOf(store: Store, departmentId: string, kind: 'factura_restanta' | 'buget_depasit'): IssueChain {
  const head = departmentApprover(store, departmentId)
  if (kind === 'factura_restanta') {
    const decides = findPost(store, 'Trezorier-șef')
    const noticed = findPost(store, 'Analist trezorerie')
    const first = findPost(store, 'Coordonator cash-flow')
    const taken = new Set([noticed?.id, first?.id, decides?.id])
    return { noticed_by: noticed, first_responder: first, decides, coordinates_with: unique([head, findPost(store, 'Manager contractori')]).filter((p) => !taken.has(p.id)), informed: unique([findPost(store, 'Director financiar')]).filter((p) => !taken.has(p.id)) }
  }
  const decides = findPost(store, 'Director financiar')
  const noticed = findPost(store, 'Analist buget')
  const first = findPost(store, 'Controller principal')
  const taken = new Set([noticed?.id, first?.id, decides?.id])
  return { noticed_by: noticed, first_responder: first, decides, coordinates_with: unique([head, findPost(store, 'Trezorier-șef')]).filter((p) => !taken.has(p.id)), informed: unique([findPost(store, 'Manager Event Control')]).filter((p) => !taken.has(p.id)) }
}

const plural = (n: number, one: string, many: string): string => (n === 1 ? one : many)

/**
 * What is wrong with the accounts at `now`, as issues of the same model as the ones of the ground: one for every department with invoices
 * past their due day, and one for every department that committed more than its budget. Worked out, never stored: an issue goes when the last
 * late invoice is paid or the budget is raised. Financiar owns them (its posts open the chain), the head of the department is told, and
 * only a session with one of those posts in its scope sees them. They have no field action: they are settled in the invoices and budgets pages.
 */
export function financeIssues(store: Store, now: Date): Issue[] {
  if (store.invoices.size === 0) return []
  const out: Issue[] = []
  const late = invoiceRows(store, ALL_ACCOUNTS, now).filter((r) => r.status === 'restanta')
  const byDepartment = new Map<string, typeof late>()
  for (const r of late) byDepartment.set(r.department_id, [...(byDepartment.get(r.department_id) ?? []), r])
  for (const [departmentId, rows] of byDepartment) {
    const oldest = rows.reduce((a, b) => (a.invoice.due <= b.invoice.due ? a : b))
    const days = daysLate(oldest.invoice, now)
    const total = rows.reduce((n, r) => n + r.invoice.amount, 0)
    const name = store.departments.get(departmentId)?.name ?? departmentId
    out.push({
      key: `factura_restanta:${departmentId}`,
      kind: 'factura_restanta',
      work_point_id: 'central',
      severity: days >= LATE_SEVERITY.s3 ? 3 : days >= LATE_SEVERITY.s2 ? 2 : 1,
      since: `${addDays(oldest.invoice.due, 1)}T00:00:00.000Z`,
      headline: `${name}: ${rows.length} ${plural(rows.length, 'factură restantă', 'facturi restante')}, ${formatLei(total)}, cea mai veche de ${days} ${plural(days, 'zi', 'zile')} (demo)`,
      chain: chainOf(store, departmentId, 'factura_restanta'),
      suggested_actions: [],
      procedure_id: null,
      finance: { department_id: departmentId, department: name, amount: total, count: rows.length },
    })
  }
  for (const b of budgetRows(store, ALL_ACCOUNTS).filter((x) => x.over)) {
    const over = b.committed - b.allocated
    const since = [...store.contracts.values()].filter((c) => c.department_id === b.department_id && c.kind === 'prestari' && c.status !== 'ciorna').map((c) => c.start).sort().pop() ?? addDays(now.toISOString().slice(0, 10), -1)
    out.push({
      key: `buget_depasit:${b.department_id}`,
      kind: 'buget_depasit',
      work_point_id: 'central',
      severity: over * 100 >= b.allocated * 15 ? 3 : 2,
      since: `${since}T00:00:00.000Z`,
      headline: `${b.department}: bugetul e depășit cu ${formatLei(over)} (angajat ${formatLei(b.committed)} din ${formatLei(b.allocated)}, demo)`,
      chain: chainOf(store, b.department_id, 'buget_depasit'),
      suggested_actions: [],
      procedure_id: null,
      finance: { department_id: b.department_id, department: b.department, amount: over, count: 1 },
    })
  }
  return out
}
