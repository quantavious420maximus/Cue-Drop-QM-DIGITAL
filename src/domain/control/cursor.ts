import type { Store } from '../store'
import { dataSourceOf } from '../ingest/config'
import { DAY_FROM, DAY_TO } from './programme-constants'
import { festivalMinute } from './programme'
import { clockText } from './curves'
import { controlClock } from './state'
import { NOW_SNAP_MS, parseCursor } from './cursor-shared'

export { DEFAULT_SPEED, NOW_SNAP_MS, ANCHOR_HINT, PAST_REFUSAL, parseCursor, SPEEDS, type Speed } from './cursor-shared'

/**
 * The time cursor is view state: an instant the screen looks at. It lives in the address (`?t=` and `?viteza=`) and in the client, and moving
 * it never writes to the store and never moves the shared demo clock. Everything here is a pure function of its arguments.
 */

const MIN = 60_000

export interface DayBounds {
  /** 12:00 of the festival day the clock is in, as a real instant. */
  start: Date
  /** 06:00 of the next morning. */
  end: Date
}

/** The festival day the demo clock is in, as real instants: the cursor's whole range in the simulation. */
export function dayBounds(store: Store, now: Date): DayBounds {
  const u = festivalMinute(controlClock(store, now))
  const real = (minute: number): Date => new Date(now.getTime() + (minute - u) * MIN)
  return { start: real(DAY_FROM), end: real(DAY_TO) }
}

/** The `HH:MM` of the demo clock at a real instant (what the top bar says about the cursor). */
export const clockOf = (store: Store, at: Date): string => clockText(Math.round(festivalMinute(controlClock(store, at))))

export type CursorMode = 'now' | 'past' | 'future'

export interface Resolved {
  /** The instant the view is computed for. */
  at: Date
  mode: CursorMode
  /** The request was cut to what the source can give. */
  clamped: boolean
}

/**
 * The instant a request may look at. In the simulation any instant of the festival day (12:00 to 06:00). With the live source the past comes
 * from the stored aggregates and the future does not exist as data: the cursor cannot go past „acum” (the forecast overlay is what shows ahead).
 */
export function resolveCursor(store: Store, now: Date, raw: string | Date | null | undefined): Resolved {
  const asked = raw instanceof Date ? raw : parseCursor(raw, now)
  if (!asked) return { at: now, mode: 'now', clamped: false }
  const bounds = dayBounds(store, now)
  const live = dataSourceOf(store) === 'live'
  // 06:00 itself already belongs to the next festival day, so the last instant the cursor may look at is a minute before it
  const last = bounds.end.getTime() - MIN
  const hi = live ? Math.min(now.getTime(), last) : last
  const lo = bounds.start.getTime()
  const ms = Math.min(hi, Math.max(lo, asked.getTime()))
  const clamped = ms !== asked.getTime()
  if (Math.abs(ms - now.getTime()) <= NOW_SNAP_MS) return { at: now, mode: 'now', clamped }
  return { at: new Date(ms), mode: ms < now.getTime() ? 'past' : 'future', clamped }
}

/** What the view says about its cursor, for the screen. */
export interface CursorInfo {
  /** The real instant looked at (ISO). */
  at: string
  /** The real „acum” (ISO). */
  now: string
  mode: CursorMode
  /** `HH:MM` of the demo clock at the cursor. */
  clock: string
  /** The range the cursor may move in (ISO), and whether the future exists as data. */
  start: string
  end: string
  /** In Live only the past exists as data; ahead there is only the forecast. */
  future_allowed: boolean
  /** Actions are made only in the present. */
  can_act: boolean
}

export function cursorInfo(store: Store, now: Date, r: Resolved): CursorInfo {
  const b = dayBounds(store, now)
  const live = dataSourceOf(store) === 'live'
  return {
    at: r.at.toISOString(),
    now: now.toISOString(),
    mode: r.mode,
    clock: clockOf(store, r.at),
    start: b.start.toISOString(),
    end: (live ? new Date(Math.min(b.end.getTime(), now.getTime())) : b.end).toISOString(),
    future_allowed: !live,
    can_act: r.mode === 'now',
  }
}

