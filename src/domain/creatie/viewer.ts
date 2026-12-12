import type { Access } from '../acces/access'
import { postIdOf } from '../acces/token'
import { isHeadPost } from '../departament/access'
import type { Store } from '../store'
import { delegateOf } from './store'
import type { CreatieViewer } from './types'

const NONE = '-'
const nobody = (who: string): CreatieViewer => ({
  who, author: who, label: '', gallery: null, seesAll: false, canStart: false, teamMode: false, swapTools: false, departmentId: null, canRequest: false,
})

/** The gallery's name for people: a department's own name, the two team ones, and "personală" for a fan's. */
export function galleryLabel(store: Store, gallery: string): string {
  if (gallery === 'organizare') return 'Organizare'
  if (gallery === 'marketing') return 'Marketing'
  if (gallery.startsWith('dept:')) return store.departments.get(gallery.slice(5))?.name ?? 'Departament'
  return 'Galeria mea'
}

/**
 * Who is asking, for Creație. The owner and the organiser see every gallery and start the GPU. Marketing has its own gallery and asks the
 * organiser to start it. A department post (option A of the design) works in team mode without the swap tools, saves into its department's
 * gallery, and starts the GPU when it is the head of the department or the post the head chose; any other post asks. A director of a
 * direction (a post with no department) saves into the organisers' gallery and asks too. A fan has a gallery of their own only with a real
 * identity: a visitor, or a client without a buyer, may look but not generate.
 */
export function creatieViewer(access: Access | null | undefined, store: Store): CreatieViewer {
  if (!access) return nobody('anon')
  if (access.kind === 'owner') {
    return { who: 'owner', author: 'owner', label: 'Proprietar', gallery: 'organizare', seesAll: true, canStart: true, teamMode: true, swapTools: true, departmentId: null, canRequest: false }
  }
  const { role, sub } = access.claim
  const who = `${role}:${sub}`
  if (role === 'organizator') return { who, author: who, label: 'Organizator', gallery: 'organizare', seesAll: true, canStart: true, teamMode: true, swapTools: true, departmentId: null, canRequest: false }
  if (role === 'marketing') return { who, author: who, label: 'Marketing', gallery: 'marketing', seesAll: false, canStart: false, teamMode: true, swapTools: true, departmentId: null, canRequest: true }
  if (role === 'post') {
    const postId = postIdOf(access.claim)
    const post = postId ? store.posts.get(postId) : undefined
    if (!post) return nobody(who)
    const base = { who, author: `post:${post.id}`, label: post.title, seesAll: false, teamMode: true, swapTools: false }
    if (!post.department_id) return { ...base, gallery: 'organizare', canStart: false, departmentId: null, canRequest: true }
    const canStart = isHeadPost(store, post) || delegateOf(store, post.department_id)?.postId === post.id
    return { ...base, gallery: `dept:${post.department_id}`, canStart, departmentId: post.department_id, canRequest: !canStart }
  }
  if (!sub || sub === NONE) return nobody(who)
  return { ...nobody(who), label: 'Fan', gallery: `personal:${who}` }
}

/** Whether this viewer may decide a request: the organiser and owner any; a head or delegate those of their department; nobody the rest. */
export const mayDecide = (viewer: CreatieViewer, departmentId: string | null): boolean =>
  viewer.seesAll || (viewer.canStart && !!departmentId && viewer.departmentId === departmentId)
