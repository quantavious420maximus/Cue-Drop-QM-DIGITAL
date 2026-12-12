import { isAll, issueAllowed, scopeAllows, type Scope } from '../control/scope'
import { finViewOf, mayAccount } from '../financiar/access'
import type { Store } from '../store'
import type { ObjectRef, Thread } from './types'

/** A box: everything one department, or one post, is in. */
export interface Box {
  kind: 'department' | 'post'
  id: string
}

/** Who is reading, for the seen record: a post, or the owner and the organiser (`all`), or a box looked at by the organiser. */
export const seenKey = (scope: Scope, box?: Box | null): string => (box ? `${box.kind}:${box.id}` : scope.post_id ? `post:${scope.post_id}` : 'all')

/**
 * The one rule for „may this session read this thread”. The owner and the organiser read all. A session bound to a post reads the threads that
 * name its post, or its department (its own, or one of those it owns whole: the head of a department, the director of a direction). Used by the
 * domain, the pages, the GraphQL resolvers and the matrix, so nothing is decided twice.
 */
export function threadVisible(store: Store, scope: Scope | null, thread: Thread): boolean {
  if (!scope) return false
  if (isAll(scope)) return true
  if (scope.post_id && thread.post_ids.includes(scope.post_id)) return true
  const own = scope.post_id ? store.posts.get(scope.post_id)?.department_id : null
  if (own && thread.department_ids.includes(own)) return true
  return thread.department_ids.some((d) => scope.department_ids.has(d))
}

/** Whether a thread is in a box: the department is in it, or the post is named in it. (What a session sees is `threadVisible`.) */
export function inBox(box: Box, thread: Thread): boolean {
  return box.kind === 'department' ? thread.department_ids.includes(box.id) : thread.post_ids.includes(box.id)
}

/** Whether a session may open a box: everybody's for the whole scope; for a post, its own box, and its department's. */
export function mayUseBox(store: Store, scope: Scope | null, box: Box): boolean {
  if (!scope) return false
  if (isAll(scope)) return box.kind === 'department' ? store.departments.has(box.id) : store.posts.has(box.id)
  if (box.kind === 'post') return scope.post_id === box.id
  const own = scope.post_id ? store.posts.get(scope.post_id)?.department_id : null
  return own === box.id || scope.department_ids.has(box.id)
}

/** Whether a thread may be started about this object: only an object the session may open itself (the same predicates the pages use). */
export function mayAttach(store: Store, scope: Scope | null, ref: ObjectRef, now: Date): boolean {
  if (!scope) return false
  switch (ref.kind) {
    case 'problema':
      return issueAllowed(store, scope, ref.id, now)
    case 'loc':
      return store.workPoints.has(ref.id) && scopeAllows(scope, 'workpoint', ref.id)
    case 'post':
      return store.posts.has(ref.id) && scopeAllows(scope, 'post', ref.id)
    case 'contract': {
      const c = store.contracts.get(ref.id)
      return !!c && mayAccount(finViewOf(scope), c.department_id)
    }
    case 'factura': {
      const c = store.contracts.get(store.invoices.get(ref.id)?.contract_id ?? '')
      return !!c && mayAccount(finViewOf(scope), c.department_id)
    }
  }
}

/** A plain-words name of an object, for a thread's title. */
export function objectLabel(store: Store, ref: ObjectRef): string {
  switch (ref.kind) {
    case 'problema': {
      const [kind, id = ''] = ref.id.split(':')
      const place = store.workPoints.get(id)?.display_name ?? store.departments.get(id)?.name ?? id
      return `Problemă: ${kind.replace(/_/g, ' ')}, ${place}`
    }
    case 'loc':
      return `Loc: ${store.workPoints.get(ref.id)?.display_name ?? ref.id}`
    case 'post':
      return `Post: ${store.posts.get(ref.id)?.title ?? ref.id}`
    case 'contract':
      return `Contract: ${store.contracts.get(ref.id)?.subject ?? ref.id}`
    case 'factura':
      return `Factură: DEMO-${ref.id.replace('fct-', '')}`
  }
}
