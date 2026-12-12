import { isAll, type Scope } from '../control/scope'
import type { Store } from '../store'
import { headOf } from '../structura/builder/model'
import type { Post } from '../structura/types'

/** The head of a department: its post of level „șef de departament” (the general director for the general direction's own department). Null when it has none. */
export const headPostOf = (store: Store, departmentId: string): Post | null => headOf(store.posts, departmentId)

/** Whether a post is the head of its department. */
export const isHeadPost = (store: Store, post: Post): boolean => post.department_id !== null && headPostOf(store, post.department_id)?.id === post.id

/**
 * The one rule for „may this session open the home of this department”. The owner and the organiser open every department that exists. A session bound
 * to a post opens its own department (a head, a team lead or a plain post alike) and, for a director of a direction, the departments of the direction.
 * Any other department does not exist for it. Used by the page, the landing and the matrix.
 */
export function mayOpenDepartment(store: Store, scope: Scope | null, departmentId: string): boolean {
  if (!scope || !store.departments.has(departmentId)) return false
  if (isAll(scope)) return true
  const own = scope.post_id ? store.posts.get(scope.post_id)?.department_id : null
  return own === departmentId || scope.department_ids.has(departmentId)
}
