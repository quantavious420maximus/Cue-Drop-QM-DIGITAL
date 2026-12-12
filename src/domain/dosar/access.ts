import { isAll, type Scope } from '../control/scope'
import { finViewOf, mayAccount } from '../financiar/access'
import type { Store } from '../store'
import type { FieldClass, EntityName } from './registry'

/**
 * Who may know what about a record, decided on the server, record by record, from the same scope the rest of Event Control uses. The pages and QM
 * both ask here, so QM never knows more than a page shows to the same session.
 *
 * - The owner and the organiser (the whole scope): every field of every record.
 * - A head of department, or a director of a direction: the people of their own part (names, posts, shifts, and work data: work phone and e-mail,
 *   hire date, type of employment, manager, the details of the employment contract), but not the date of birth and not the pay. The accounts of
 *   their own departments, as the department's page shows them.
 * - Financiar (a finance department's head): every contract, invoice and budget, like the accounts pages. No more about people than any other head.
 * - Any other post (a team lead, a person at a place): the public fields of the records of their own team or place, and nothing about another
 *   person's work, contract, birth date or pay.
 */

export type Verdict = 'ok' | 'out' | 'class'

/** The people of a head's or a director's own part: only these may be asked about beyond the public fields. */
export function isHead(store: Store, scope: Scope): boolean {
  const level = scope.post_id ? store.posts.get(scope.post_id)?.level : undefined
  return level === 'sef_departament' || level === 'director_directie'
}

const departmentSeen = (store: Store, scope: Scope, id: string): boolean => isAll(scope) || scope.department_ids.has(id) || [...store.posts.values()].some((p) => p.department_id === id && scope.post_ids.has(p.id))

/** Whether the session may know the record at all (its public fields). */
export function inScope(store: Store, scope: Scope, entity: EntityName, r: Record<string, unknown>): boolean {
  if (isAll(scope)) return true
  const view = finViewOf(scope)
  switch (entity) {
    case 'person':
    case 'post':
    case 'payroll':
      return scope.post_ids.has(String(r.post_id ?? r.id))
    case 'department':
      return departmentSeen(store, scope, String(r.id))
    case 'subdepartment':
      return scope.subdepartment_ids.has(String(r.id)) || departmentSeen(store, scope, String(r.department_id))
    case 'direction':
      return scope.direction_ids.has(String(r.id)) || [...store.departments.values()].some((d) => d.direction_id === r.id && departmentSeen(store, scope, d.id))
    case 'firm':
      return mayAccount(view, String(r.department_id)) || [...store.contracts.values()].some((c) => c.firm_id === r.id && mayAccount(view, c.department_id))
    case 'contract':
    case 'invoice':
      return mayAccount(view, String(r.department_id))
    case 'budget':
      return mayAccount(view, String(r.department_id))
    case 'stock':
      return scope.work_point_ids.has(String(r.work_point_id))
    case 'legal':
    case 'support':
    case 'transport':
      return false
  }
}

/** What the session may know of one field of a record. */
export function verdict(store: Store, scope: Scope, entity: EntityName, r: Record<string, unknown>, cls: FieldClass): Verdict {
  if (isAll(scope)) return 'ok'
  if (!inScope(store, scope, entity, r)) return 'out'
  switch (cls) {
    case 'public':
    case 'accounts':
      return 'ok'
    case 'work':
    case 'contract':
      return isHead(store, scope) ? 'ok' : 'class'
    case 'personal':
    case 'pay':
      return 'class'
  }
}
