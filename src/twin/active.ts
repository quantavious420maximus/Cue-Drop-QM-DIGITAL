import { cookies } from 'next/headers'
import type { Access } from '../domain/acces/access'
import { EVENT_COOKIE, resolveActive, type Active } from '../domain/evenimente/active'
import { mayManageEvents } from '../domain/evenimente/events'
import { eventStore } from '../domain/evenimente/scoped'
import type { EventRecord } from '../domain/evenimente/types'
import type { Store } from '../domain/store'
import { currentAccess } from '../lib/session'

/** The event the session works in, from its cookie: the demo event unless an organiser or the owner switched to a prepared one. */
export async function activeOf(real: Store): Promise<Active> {
  const jar = await cookies()
  return resolveActive(real, await currentAccess(), jar.get(EVENT_COOKIE)?.value)
}

/**
 * The store a page reads: the real store for the demo event, the view of the event for a prepared one. `event` is null for the demo event.
 * Pages written for one event or the other take this instead of `readStore()`; every other page reads the real store, which is the demo event.
 */
export async function pageStore(real: Store): Promise<{ store: Store; event: EventRecord | null }> {
  const active = await activeOf(real)
  if (active.kind === 'demo') return { store: real, event: null }
  const view = eventStore(real, active.event.id)
  return view ? { store: view, event: active.event } : { store: real, event: null }
}

/**
 * The store an action writes in. The page said which event it drew (`eventId`, null for the demo event): nothing is guessed from the cookie, so a
 * second tab that switched events meanwhile cannot make an import land in the wrong one. A prepared event is only open to who may prepare events.
 */
export function actionStore(real: Store, access: Access | null | undefined, eventId: string | null): Store | null {
  if (eventId === null) return real
  return mayManageEvents(access) ? eventStore(real, eventId) : null
}
