import type { Access } from '../acces/access'
import { linkIdOf } from '../acces/token'
import type { Store } from '../store'
import { eventOfLink } from './link'
import { eventStore } from './scoped'
import type { EventRecord } from './types'

/**
 * The event a session belongs to because it came in through the invitation of a prepared event: the view of that event's store and its record. Null for
 * the owner, the organiser, every other role and every session that came in for the demo event. The event comes from the link in the session, never from a
 * cookie or an argument, so nobody reads an event that is not theirs. Reads only.
 */
export function inviteeView(real: Store, access: Access | null | undefined): { store: Store; event: EventRecord } | null {
  if (!access || access.kind !== 'role' || access.claim.role !== 'post') return null
  const link = linkIdOf(access.claim)
  const id = link ? eventOfLink(link) : null
  if (!id) return null
  const store = eventStore(real, id)
  const event = real.evenimente.get(id)
  return store && event ? { store, event } : null
}
