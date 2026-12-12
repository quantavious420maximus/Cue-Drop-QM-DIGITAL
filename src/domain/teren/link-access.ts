import type { Access } from '../acces/access'
import { postIdOf } from '../acces/token'
import { isAll, scopeForAccess, type Scope } from '../control/scope'
import type { Store } from '../store'

/**
 * Who may issue, list and revoke the links of a post: the owner and the organiser for every post, a head of department (or a director)
 * for the posts of their own department. A post of a lower level, a client, an artist, the team: nobody.
 */
export function linkScope(store: Store, access: Access | null, now: Date): { all: boolean; allowed: (postId: string) => boolean } | null {
  if (!access) return null
  const scope: Scope | null = scopeForAccess(store, access, now)
  if (!scope) return null
  if (isAll(scope)) return { all: true, allowed: (id) => store.posts.has(id) }
  if (access.kind !== 'role' || access.claim.role !== 'post') return null
  const me = postIdOf(access.claim)
  const level = me ? store.posts.get(me)?.level : null
  if (level !== 'sef_departament' && level !== 'director_directie') return null
  return { all: false, allowed: (id) => { const dep = store.posts.get(id)?.department_id; return !!dep && scope.department_ids.has(dep) } }
}
