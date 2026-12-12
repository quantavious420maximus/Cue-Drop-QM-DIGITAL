import type { Access } from '../acces/access'
import { postIdOf } from '../acces/token'
import { isAll, scopeForAccess } from '../control/scope'
import type { Store } from '../store'
import type { Person } from './types'

/**
 * What a session may do with people. The owner and the organiser: everyone. The head of a department: the people of that department. A director of a
 * direction: the people of the departments of the direction. Any other post (a team lead, an execution post), a client, an artist, the team, nobody.
 */
export interface PeopleScope {
  all: boolean
  /** Who acts, for the journal and for „cine a invitat pe cine”: `proprietar`, `organizator` or `post:<id>`. */
  by: string
  post_id: string | null
  department_ids: ReadonlySet<string>
  post_ids: ReadonlySet<string>
}

const NONE: ReadonlySet<string> = new Set()

export function peopleScope(store: Store, access: Access | null | undefined, now: Date): PeopleScope | null {
  if (!access) return null
  const scope = scopeForAccess(store, access, now)
  if (!scope) return null
  const by = access.kind === 'owner' ? 'proprietar' : access.claim.role === 'organizator' ? 'organizator' : `post:${scope.post_id ?? ''}`
  if (isAll(scope)) return { all: true, by, post_id: scope.post_id, department_ids: NONE, post_ids: NONE }
  if (access.kind !== 'role' || access.claim.role !== 'post') return null
  const me = postIdOf(access.claim)
  const level = me ? store.posts.get(me)?.level : null
  if (level !== 'sef_departament' && level !== 'director_directie') return null
  return { all: false, by, post_id: me, department_ids: scope.department_ids, post_ids: scope.post_ids }
}

/** Whether the scope may put people on a post, move them there or invite them to it. */
export function allowsPost(store: Store, scope: PeopleScope, postId: string): boolean {
  if (!store.posts.has(postId)) return false
  return scope.all || scope.post_ids.has(postId)
}

/** Whether the scope may see and change this person: by their post when they have one, else by the department that brought them in. */
export function allowsPerson(store: Store, scope: PeopleScope, person: Pick<Person, 'post_id' | 'department_id'>): boolean {
  if (scope.all) return true
  if (person.post_id) return allowsPost(store, scope, person.post_id)
  return person.department_id !== null && scope.department_ids.has(person.department_id)
}

/** The department a person with no post is attached to when this scope adds them: the one department of a head. Null for the organiser, and for a director of several. */
export const homeDepartment = (scope: PeopleScope): string | null => (scope.all || scope.department_ids.size !== 1 ? null : [...scope.department_ids][0])
