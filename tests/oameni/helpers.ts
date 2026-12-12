import { OWNER, type Access } from '../../src/domain/acces/access'
import { postSub, type RoleClaim } from '../../src/domain/acces/token'
import { peopleScope, type PeopleScope } from '../../src/domain/oameni/scope'
import type { Store } from '../../src/domain/store'
import type { Post } from '../../src/domain/structura/types'
import { controlStore } from '../control/helpers'

export const NOW = new Date('2026-11-27T10:00:00Z')

export const ORGANIZER: Access = { kind: 'role', claim: { role: 'organizator', sub: '-' } }
export const roleAccess = (claim: RoleClaim): Access => ({ kind: 'role', claim })
export const postAccess = (postId: string): Access => roleAccess({ role: 'post', sub: postSub(postId) })

export interface World {
  store: Store
  /** The head of a department, its team lead, an execution post of the same department, and an execution post of another department. */
  head: Post
  lead: Post
  own: Post[]
  other: Post[]
  director: Post
  all: PeopleScope
  mine: PeopleScope
}

/** A seeded store and the posts the tests talk about: a department with a head, its posts, and the posts of another department. */
export function world(): World {
  const store = controlStore()
  const posts = [...store.posts.values()]
  const directors = posts.filter((p) => p.level === 'director_directie')
  const head = posts.find((p) => p.level === 'sef_departament' && directors.some((d) => d.direction_id === p.direction_id) && posts.filter((x) => x.department_id === p.department_id && x.level === 'executie').length >= 6)!
  const own = posts.filter((p) => p.department_id === head.department_id && p.level === 'executie')
  const lead = posts.find((p) => p.department_id === head.department_id && p.level === 'sef_echipa')!
  const other = posts.filter((p) => p.department_id !== head.department_id && p.department_id !== null && p.level === 'executie')
  const director = posts.find((p) => p.level === 'director_directie' && p.direction_id === head.direction_id)!
  const all = peopleScope(store, OWNER, NOW)!
  const mine = peopleScope(store, postAccess(head.id), NOW)!
  return { store, head, lead, own, other, director, all, mine }
}

export { OWNER }
