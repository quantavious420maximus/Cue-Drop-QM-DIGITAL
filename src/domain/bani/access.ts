import type { Scope } from '../control/scope'
import { isAll } from '../control/scope'
import { FINANCE_DEPARTMENTS } from '../financiar/access'

/**
 * Who may open the money pages (Venituri, Parteneri, Raport, their exports and the report's summary): the owner and the organiser (the whole
 * scope) and the head of a finance department, or a director whose direction holds one. A team lead, a person at a place or any other head
 * gets nothing, and neither does a client, an artist or the team.
 */
export function moneyScope(scope: Scope | null): boolean {
  if (!scope) return false
  if (isAll(scope)) return true
  return (scope.kind === 'department' || scope.kind === 'direction') && FINANCE_DEPARTMENTS.some((d) => scope.department_ids.has(d))
}
