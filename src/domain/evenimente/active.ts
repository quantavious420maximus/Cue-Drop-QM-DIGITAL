import type { Access } from '../acces/access'
import type { Store } from '../store'
import { mayManageEvents } from './events'
import type { EventRecord } from './types'

/** The cookie that says which event an organiser is working in. Absent: the demo event, which is the default. */
export const EVENT_COOKIE = 'scena_eveniment'

/** The id the cookie may hold: the id of an event, or nothing. */
export const eventIdText = (v: unknown): string | null => (typeof v === 'string' && /^ev\d{1,4}$/.test(v) ? v : null)

export type Active = { kind: 'demo' } | { kind: 'event'; event: EventRecord }

/**
 * The event this session works in. The demo event unless the cookie names an event that exists AND the session may prepare events (the owner or the
 * organiser): any other session, and a cookie that names nothing real, read as the demo event. Reads only.
 */
export function resolveActive(store: Store, access: Access | null | undefined, cookie: unknown): Active {
  const id = eventIdText(cookie)
  if (!id || !mayManageEvents(access)) return { kind: 'demo' }
  const event = store.evenimente.get(id)
  return event ? { kind: 'event', event } : { kind: 'demo' }
}

/** The pages that read the event the session works in: the people, the accreditations, the events themselves and the home of a department (which says plainly what a prepared event does not have yet). Every other page of the console shows the demo event only. */
const AWARE = ['/consola/profil', '/consola/oameni', '/consola/acreditari', '/consola/evenimente', '/consola/departament'] as const

const under = (path: string, base: string): boolean => path === base || path.startsWith(`${base}/`)

/** Whether a page may be shown while another event than the demo one is active. The others say plainly that they hold the demo event's data. */
export function eventAwarePath(pathname: string): boolean {
  let path: string
  try {
    path = decodeURIComponent(pathname).replace(/\/+$/, '') || '/'
  } catch {
    return false
  }
  return AWARE.some((b) => under(path, b))
}

/** A path inside this site to send a person to after a switch: letters, digits and `/ - _ .` only, never `//`, never `..`. Anything else is `fallback`. */
export const safePath = (v: unknown, fallback: string): string => (typeof v === 'string' && /^\/[A-Za-z0-9/_.-]*$/.test(v) && !v.includes('//') && !v.includes('..') ? v : fallback)
