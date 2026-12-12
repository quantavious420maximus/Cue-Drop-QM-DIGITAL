import { linkIdOf, postIdOf, type RoleClaim } from '../acces/token'
import { roleHome } from '../acces/paths'
import { eventOfLink } from '../evenimente/link'
import { eventStore } from '../evenimente/scoped'
import type { Store } from '../store'

/** The address of the home of a department. */
export const departmentPath = (departmentId: string): string => `/consola/departament/${encodeURIComponent(departmentId)}`

/**
 * Where a role lands after entering. A person who enters through a post of the demo event (a link of `/qr`, an invitation of the People page, an older code of a post)
 * arrives at the home of their department, whatever their level; the invitee of a prepared event arrives at the home of their department in that event. A post that
 * belongs to no department (the directors of directions), a post that is not in the store, a department that is switched off and the link of an event that is
 * not there keep the landing they had (for a prepared event, its page for the phone). Every other role lands where it did.
 */
export function landingOf(store: Store, claim: RoleClaim): string {
  const fallback = roleHome(claim)
  if (claim.role !== 'post') return fallback
  const link = linkIdOf(claim)
  const eventId = link ? eventOfLink(link) : null
  // the invitee of a prepared event lands in the home of their department in that event; the posts and departments are read in the event's own structure
  const view = eventId ? eventStore(store, eventId) : null
  if (eventId && !view) return fallback
  const where = view ?? store
  const post = where.posts.get(postIdOf(claim) ?? '')
  const department = post?.department_id ? where.departments.get(post.department_id) : undefined
  return department?.enabled ? departmentPath(department.id) : fallback
}
