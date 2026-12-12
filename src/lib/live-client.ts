import type { LiveEvent, LiveResult } from '../domain/live/types'

/** How often an open screen asks what is new. */
export const POLL_MS = 2000
/** A notification stays on screen this long. */
export const TOAST_MS = 8000
/** At most this many are on screen at once; the older ones make room. */
export const MAX_TOASTS = 3

export const LIVE_QUERY = 'query ScenaLive($since: Int!, $role: String!, $subject: String) { scena_live(since: $since, role: $role, subject: $subject) { seq changed error events { seq at type title detail href work_point_id work_point_ids } } }'

export function liveRequest(role: string, subject: string | undefined, since: number): { query: string; variables: { since: number; role: string; subject: string | null } } {
  return { query: LIVE_QUERY, variables: { since, role, subject: subject ?? null } }
}

const isEvent = (x: unknown): x is LiveEvent => {
  if (typeof x !== 'object' || x === null) return false
  const o = x as Record<string, unknown>
  return typeof o.seq === 'number' && typeof o.title === 'string' && typeof o.detail === 'string' && typeof o.href === 'string' && typeof o.at === 'string' && typeof o.type === 'string'
}

/** The poll's answer, or null when it is anything else (an error, an empty body): a missed poll is not an error. */
export function parseLive(body: unknown): LiveResult | null {
  const data = (body as { data?: { scena_live?: unknown } } | null)?.data?.scena_live as { seq?: unknown; changed?: unknown; events?: unknown; error?: unknown } | undefined
  if (!data || typeof data.error === 'string' || typeof data.seq !== 'number' || !Array.isArray(data.events)) return null
  return { seq: data.seq, changed: data.changed === true, events: data.events.filter(isEvent) }
}

/** `2026-11-26T12:03:00.000Z` as `14:03`, in Bucharest time. */
export function clockLabel(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return new Intl.DateTimeFormat('ro-RO', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Europe/Bucharest' }).format(d)
}

const BUCHAREST = 'Europe/Bucharest'

/** The calendar day in Bucharest, `2026-11-26`. */
const dayKey = (d: Date): string => new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: BUCHAREST }).format(d)

/**
 * `14:03` for a moment of the same Bucharest day as `refIso`, `26.11 14:03` for one of another day. A list of latest events holds moments of
 * several days (the seeded history is days old); a bare clock time on those would look out of order.
 */
export function stampLabel(iso: string, refIso: string): string {
  const d = new Date(iso)
  const clock = clockLabel(iso)
  const ref = new Date(refIso)
  if (clock === '' || Number.isNaN(ref.getTime()) || dayKey(d) === dayKey(ref)) return clock
  const [, month, day] = dayKey(d).split('-')
  return `${day}.${month} ${clock}`
}

/** Adds new notifications to the ones on screen and keeps the newest `MAX_TOASTS`. */
export function pushToasts(current: LiveEvent[], incoming: LiveEvent[]): LiveEvent[] {
  const known = new Set(current.map((t) => t.seq))
  return [...current, ...incoming.filter((e) => !known.has(e.seq))].slice(-MAX_TOASTS)
}

/** The name of the browser event the live hook raises, with the notifications of each poll, so a page can react without asking again. */
export const LIVE_BROWSER_EVENT = 'scena:live'

/** The work points the notifications are about, each once. */
export function workPointsOf(events: LiveEvent[]): string[] {
  return [...new Set(events.flatMap((e) => [e.work_point_id, ...(e.work_point_ids ?? [])]).filter((p): p is string => typeof p === 'string' && p !== ''))]
}
