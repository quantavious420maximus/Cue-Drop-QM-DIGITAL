import type { Store } from '../store'
import { decisionsOf } from './decisions'
import type { Decision, Department, Direction, Post, Result, SubDepartment, WorkPoint } from './types'

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

export interface PostView {
  post: Post
  direction: Direction | null
  department: Department | null
  subdepartment: SubDepartment | null
  work_point: WorkPoint | null
  /** The post it answers to, then that post's boss, up to the general director. Never contains the post itself. */
  chain: Post[]
  /** The posts that answer to this one. */
  reports: Post[]
  /** What the post escalates, and to whom (the text of the document). */
  escalation: { situation: string; to: string; reports_when: string }
  /** The newest decisions the post proposed, took or was told about. */
  decisions: Decision[]
}

/** The chain of command above a post, nearest first. Stops at the general director, and at a loop if the data ever had one. */
export function chainOf(store: Store, post: Post): Post[] {
  const out: Post[] = []
  const seen = new Set<string>([post.id])
  let at: Post | undefined = post
  while (at && at.boss_id !== null) {
    const boss: Post | undefined = store.posts.get(at.boss_id)
    if (!boss || seen.has(boss.id)) break
    out.push(boss)
    seen.add(boss.id)
    at = boss
  }
  return out
}

/** The direct reports of a post, in the order of the document. */
export function reportsOf(store: Store, postId: string): Post[] {
  const out: Post[] = []
  for (const p of store.posts.values()) if (p.boss_id === postId) out.push(p)
  return out
}

/** One post, down to the single place it is: where it stands, who it answers to all the way up, who answers to it, what it escalates. */
export function postView(store: Store, id: string): Result<PostView> {
  const post = store.posts.get(id)
  if (!post) return fail('POST_NOT_FOUND', `Postul ${id} nu există.`)
  return {
    ok: true,
    value: {
      post,
      direction: store.directions.get(post.direction_id) ?? null,
      department: post.department_id ? (store.departments.get(post.department_id) ?? null) : null,
      subdepartment: post.subdepartment_id ? (store.subdepartments.get(post.subdepartment_id) ?? null) : null,
      work_point: store.workPoints.get(post.work_point_id) ?? null,
      chain: chainOf(store, post),
      reports: reportsOf(store, post.id),
      escalation: { situation: post.escalate_situation, to: post.escalate_to, reports_when: post.reports_when },
      decisions: decisionsOf(store, { post_id: post.id, limit: 10 }),
    },
  }
}
