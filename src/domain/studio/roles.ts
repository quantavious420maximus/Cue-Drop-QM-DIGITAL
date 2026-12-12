import type { Access } from '../acces/access'
import { postIdOf } from '../acces/token'
import type { Store } from '../store'
import { actAs } from '../mesaje/views'
import { scopeForAccess } from '../control/scope'
import type { Post } from '../structura/types'
import { SOCIAL_DEPARTMENT_CODE } from './code'

/**
 * The posts Studio is bound to, all in the real structure (none is added):
 *  - Social Media, the head: „Head of Social”, the head of department 74 „Social și creatori”. It approves clips.
 *  - Content creation: there is no team called that in the structure, so the closest is the team „Creatori” of the same department
 *    (Creator Partnerships Lead, Agent creatori, Editor conținut live). Its posts make clips and send them for approval.
 */
export { SOCIAL_DEPARTMENT_CODE } from './code'
export const CREATORS_TEAM = 'Creatori'

const socialDepartmentId = (store: Store): string | null => [...store.departments.values()].find((d) => d.code === SOCIAL_DEPARTMENT_CODE)?.id ?? null

/** The head of Social Media: the head of department 74. */
export function socialHeadPost(store: Store): Post | null {
  const dep = socialDepartmentId(store)
  if (!dep) return null
  return [...store.posts.values()].find((p) => p.department_id === dep && p.level === 'sef_departament') ?? null
}

/** The posts of the creators team of department 74. */
export function creatorPosts(store: Store): Post[] {
  const dep = socialDepartmentId(store)
  if (!dep) return []
  const team = [...store.subdepartments.values()].find((s) => s.department_id === dep && s.name === CREATORS_TEAM)
  return team ? [...store.posts.values()].filter((p) => p.subdepartment_id === team.id) : []
}

/** The post a clip is handed to for approval: the head of Social Media. */
export const approverPost = socialHeadPost

/**
 * What a session may do in Studio. The owner (password) may do all of it, under the desk post of Event Control, so the whole flow can be shown by one
 * person; the organiser decides on scans and reads everything; a post may make clips if it is in the creators team and approve them if it is the head
 * of Social Media; the artist sees and acts for its own act only; anybody else has nothing.
 */
export interface StudioWho {
  kind: 'owner' | 'organizator' | 'post' | 'artist' | 'none'
  /** The post writes are made as: the session's own post, or the desk of Event Control for the owner and the organiser. */
  post_id: string | null
  /** How the session is named in the records. */
  label: string
  /** Decides on scans and reads every scan. */
  organizer: boolean
  /** Asks for clips and sends them for approval. */
  creator: boolean
  /** Approves, rejects and schedules clips. */
  head: boolean
  /** Reads the clips (the creators their own, the head all, the organiser all). */
  reads_clips: boolean
  /** The act of an artist session. */
  act: string | null
}

const NOBODY: StudioWho = { kind: 'none', post_id: null, label: '', organizer: false, creator: false, head: false, reads_clips: false, act: null }

/** The studio role of one post of the structure (also what the owner sees when it looks as that post). */
export function whoIsPost(store: Store, postId: string): StudioWho {
  const post = store.posts.get(postId)
  if (!post) return NOBODY
  const head = socialHeadPost(store)?.id === post.id
  const creator = creatorPosts(store).some((p) => p.id === post.id)
  return { kind: 'post', post_id: post.id, label: `${post.title}, ${post.holder}`, organizer: false, creator, head, reads_clips: creator || head, act: null }
}

export function studioWho(store: Store, access: Access | null | undefined, now: Date): StudioWho {
  if (!access) return NOBODY
  if (access.kind === 'owner') return { kind: 'owner', post_id: actAs(store, scopeForAccess(store, access, now)), label: 'Proprietar', organizer: true, creator: true, head: true, reads_clips: true, act: null }
  const { role, sub } = access.claim
  if (role === 'organizator') return { kind: 'organizator', post_id: actAs(store, scopeForAccess(store, access, now)), label: 'Organizator', organizer: true, creator: false, head: false, reads_clips: true, act: null }
  if (role === 'artist') return sub === '-' ? NOBODY : { ...NOBODY, kind: 'artist', label: 'Artist', act: sub }
  if (role === 'post') {
    const id = postIdOf(access.claim)
    return id ? whoIsPost(store, id) : NOBODY
  }
  return NOBODY
}

/** Whether the session opens Studio's console page at all. */
export const opensStudio = (who: StudioWho): boolean => who.organizer || who.creator || who.head
