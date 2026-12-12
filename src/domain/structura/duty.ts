import { deployedPosts } from '../control/deployments'
import type { Store } from '../store'
import { CENTRAL_ID } from './layout'
import { isOn } from './synthetic'
import type { Post } from './types'

/** Whether the department of a post is switched on. */
export const isActive = (store: Store, post: Post): boolean => post.department_id === null || store.departments.get(post.department_id)?.enabled !== false

/** The posts whose shift contains `now`, the posts of a department that is switched off left out. `birou` counts from 09:00 to 18:00. */
export function onDuty(store: Store, now: Date): Post[] {
  const out: Post[] = []
  for (const p of store.posts.values()) if (isOn(p.shift, now) && isActive(store, p)) out.push(p)
  return out
}

export interface PersonOnGround {
  post: Post
  work_point_id: string
  /** Set while the person walks to a place Event Control sent them to, or back: the place they set off from. */
  moving_from?: string
  /** ISO. When a walking person arrives. */
  arrives_at?: string
  /** ISO. When a walking person set off. */
  left_at?: string
}

/**
 * The people at work on the ground now: the posts on duty outside the command building, for the map, with the work point of each.
 * A post at Central never appears here. `department_id` keeps one department. A post Event Control sent elsewhere is reported at its
 * destination (with `moving_from` until it arrives) and at its own place again when it is back; `real_now` is the moment the
 * deployments are read at when it is not the one the shifts follow (the demo clock moves the shifts, not the walk).
 */
export function peopleOnGround(store: Store, now: Date, filter: { department_id?: string; real_now?: Date } = {}): PersonOnGround[] {
  const away = deployedPosts(store, filter.real_now ?? now)
  return onDuty(store, now)
    .map((post): PersonOnGround => {
      const sent = away.get(post.id)
      if (!sent) return { post, work_point_id: post.work_point_id }
      return { post, work_point_id: sent.work_point_id, ...(sent.moving_from ? { moving_from: sent.moving_from, ...(sent.arrives_at ? { arrives_at: sent.arrives_at } : {}), ...(sent.left_at ? { left_at: sent.left_at } : {}) } : {}) }
    })
    .filter((p) => p.work_point_id !== CENTRAL_ID && (filter.department_id === undefined || p.post.department_id === filter.department_id))
}
