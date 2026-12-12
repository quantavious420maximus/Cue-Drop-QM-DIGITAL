import type { Access } from '../../acces/access'
import { postIdOf } from '../../acces/token'
import type { Store } from '../../store'
import type { Editor } from './model'

/**
 * Who may open the builder and how far their edits reach. The owner and the organiser: everything. A session bound to the head of a department: that
 * department. Any other session, and a post that is not a department head (or no longer exists): nothing.
 */
export function editorFor(store: Pick<Store, 'posts'>, access: Access | null | undefined): Editor | null {
  if (!access) return null
  if (access.kind === 'owner') return { by: 'owner', label: 'Proprietar', scope: 'all' }
  const { role } = access.claim
  if (role === 'organizator') return { by: 'organizator', label: 'Organizator', scope: 'all' }
  if (role !== 'post') return null
  const id = postIdOf(access.claim)
  const post = id ? store.posts.get(id) : undefined
  if (!post || post.level !== 'sef_departament' || post.department_id === null) return null
  return { by: `post:${post.id}`, label: `${post.title}, ${post.holder}`, scope: { department_id: post.department_id } }
}
