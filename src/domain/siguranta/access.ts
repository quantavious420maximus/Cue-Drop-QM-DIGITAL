import type { Access } from '../acces/access'
import { postIdOf } from '../acces/token'
import type { Store } from '../store'
import { claimLive } from '../teren/links'
import { CROWD_DEPARTMENT, SECURITY_DEPARTMENT } from './plan'

/** Who may start or end an evacuation besides the owner and the organiser: the head of Securitate și pază, the head of Crowd management and the director of the safety direction. A field post, a team lead or any other head never. */
export function isSafetyHead(store: Store, postId: string | null | undefined): boolean {
  const post = postId ? store.posts.get(postId) : undefined
  if (!post) return false
  const safetyDirection = store.departments.get(SECURITY_DEPARTMENT)?.direction_id
  if (post.level === 'sef_departament') return post.department_id === SECURITY_DEPARTMENT || post.department_id === CROWD_DEPARTMENT
  if (post.level === 'director_directie') return !!safetyDirection && post.direction_id === safetyDirection
  return false
}

/** The one rule for starting and ending an evacuation: the owner, the organiser, or a safety head on a live session. */
export function mayEvacuate(store: Store, access: Access | null | undefined, now: Date): boolean {
  if (!access) return false
  if (access.kind === 'owner') return true
  const { role } = access.claim
  if (role === 'organizator') return true
  if (role !== 'post' || !claimLive(store, access.claim, now)) return false
  return isSafetyHead(store, postIdOf(access.claim))
}

/** The same rule for the control view, which knows the post and the scope but not the session: no post means the owner or the organiser. */
export const mayEvacuateAs = (store: Store, sessionPostId: string | null, wholeScope: boolean): boolean => (sessionPostId === null ? wholeScope : isSafetyHead(store, sessionPostId))

/** `owner` or `<role>:<sub>`, as the confirmation tokens name a session. */
export const whoOf = (access: Access): string => (access.kind === 'owner' ? 'owner' : `${access.claim.role}:${access.claim.sub}`)
