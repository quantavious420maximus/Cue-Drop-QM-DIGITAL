import { claimLive } from '../teren/links'
import { postIdOf, type RoleClaim } from '../acces/token'
import { holderOf } from '../oameni/people'
import { oameniState } from '../oameni/state'
import type { Store } from '../store'
import { LEVEL_LABEL, type Level } from '../structura/types'
import { eventStore } from './scoped'

/** What somebody sees after entering through the invitation of a prepared event: the event and their own place in it, nothing of the demo event. */
export interface EventLanding {
  event: { id: string; name: string; starts_on: string; ends_on: string; venue: string }
  post: { id: string; title: string; level: Level; level_label: string; responsibility: string; work_point: string; department: string | null; department_id: string | null; reports_to: string }
  person: string | null
  /** When the invitation stops opening the door. */
  expires_at: string | null
}

/** The page of an invitee, or null when the link is not (or no longer) one of this event, or the post is not one of its posts. Reads only. */
export function eventLanding(real: Store, eventId: string, claim: Pick<RoleClaim, 'role' | 'sub'>, now: Date): EventLanding | null {
  const store = eventStore(real, eventId)
  const event = real.evenimente.get(eventId)
  if (!store || !event) return null
  const postId = postIdOf(claim)
  const post = postId ? store.posts.get(postId) : undefined
  if (!post || !claimLive(store, claim, now)) return null
  const state = oameniState(store)
  const person = holderOf(state, post.id)
  const inv = person ? state.invitations.find((i) => i.person_id === person.id && i.post_id === post.id && i.revoked_at === null) : undefined
  const boss = post.boss_id ? store.posts.get(post.boss_id) : undefined
  return {
    event: { id: event.id, name: event.name, starts_on: event.starts_on, ends_on: event.ends_on, venue: event.venue },
    post: { id: post.id, title: post.title, level: post.level, level_label: LEVEL_LABEL[post.level], responsibility: post.responsibility, work_point: store.workPoints.get(post.work_point_id)?.display_name ?? '', department: store.departments.get(post.department_id ?? '')?.name ?? null, department_id: store.departments.get(post.department_id ?? '')?.enabled ? post.department_id : null, reports_to: boss?.title ?? post.reports_to },
    person: person?.name ?? null,
    expires_at: inv?.expires_at ?? null,
  }
}

