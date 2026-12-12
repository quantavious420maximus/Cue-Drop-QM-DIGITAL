/**
 * What a screen that polls may say about its own data, and nothing more. Four facts are kept: when the screen started, when the last poll
 * succeeded, whether the last poll failed, and whether the tab is hidden (a hidden tab does not poll: that is a pause, never an error).
 * From them and the time of the reading, `connView` says one of six states. It never says „actualizat” without a poll that succeeded, and it
 * stops saying it when that poll is old, whether the following ones failed or simply never came back.
 */

/**
 * Data older than this is said to be old, in a warning tone. The screens ask every 2 or 3 seconds and the slowest read in the app (the finance
 * panel) every 15, so on a working connection nothing drawn as current is ever older than 15 s; five to seven polls in a row have to be lost to
 * get here, which one slow answer on a venue network does not do. And 15 s is still shorter than anything a person acts on from these screens
 * (a request to a post waits for its answer far longer), so the warning comes before a decision is taken on a stale number.
 */
export const STALE_MS = 15_000
/** After the tab comes back, the first poll gets this long to answer before the age of the data is said. */
export const RESUME_GRACE_MS = 5_000
/** From here on the age is said in minutes. */
const MINUTES_FROM_S = 120

export interface Conn {
  /** When the screen started: its first data is at least this old until a poll succeeds. */
  startedAt: number
  /** The last poll that succeeded; null until the first one does. */
  lastOkAt: number | null
  /** The last poll failed. */
  failing: boolean
  /** The tab is hidden: nothing is asked. */
  hidden: boolean
  /** The tab came back at this instant and no poll has answered since. */
  resumedAt: number | null
}

export type ConnEvent = { type: 'ok' | 'fail' | 'hidden' | 'visible'; at: number }

export const connStart = (at: number): Conn => ({ startedAt: at, lastOkAt: null, failing: false, hidden: false, resumedAt: null })

export function connReduce(c: Conn, e: ConnEvent): Conn {
  if (e.type === 'ok') return { ...c, lastOkAt: e.at, failing: false, resumedAt: null }
  if (e.type === 'fail') return { ...c, failing: true, resumedAt: null }
  if (e.type === 'hidden') return c.hidden ? c : { ...c, hidden: true }
  return c.hidden ? { ...c, hidden: false, resumedAt: e.at } : c
}

/**
 * `connecting`: no poll has answered yet. `fresh`: the last poll succeeded, `seconds` ago. `refreshing`: the tab just came back and the poll is
 * on its way. `paused`: the tab is hidden. `reconnecting`: the last poll failed, the data is still recent. `stale`: the data is old.
 */
export type ConnState = 'connecting' | 'fresh' | 'refreshing' | 'paused' | 'reconnecting' | 'stale'

export interface ConnView {
  state: ConnState
  /** The age of the data on screen, in whole seconds: since the last poll that succeeded, or since the screen started. */
  seconds: number
}

export function connView(c: Conn, now: number): ConnView {
  const age = Math.max(0, now - (c.lastOkAt ?? c.startedAt))
  const seconds = Math.floor(age / 1000)
  const state = ((): ConnState => {
    if (c.hidden) return 'paused'
    if (c.resumedAt !== null && now - c.resumedAt < RESUME_GRACE_MS) return 'refreshing'
    if (age >= STALE_MS) return 'stale'
    if (c.failing) return 'reconnecting'
    return c.lastOkAt === null ? 'connecting' : 'fresh'
  })()
  return { state, seconds }
}

/** The states in which the screen may be read as current. */
export const connOk = (state: ConnState): boolean => state !== 'reconnecting' && state !== 'stale'

export type ConnTextKey = 'conn.connecting' | 'conn.fresh' | 'conn.refreshing' | 'conn.paused' | 'conn.reconnecting' | 'conn.stale.s' | 'conn.stale.min'

/** The words of a view: the dictionary key and its number. Minutes are whole and rounded down, so the age is never overstated or understated by more than one unit. */
export function connText(v: ConnView): { key: ConnTextKey; n: number } {
  if (v.state === 'fresh') return { key: 'conn.fresh', n: v.seconds }
  if (v.state === 'stale') return v.seconds < MINUTES_FROM_S ? { key: 'conn.stale.s', n: v.seconds } : { key: 'conn.stale.min', n: Math.floor(v.seconds / 60) }
  return { key: `conn.${v.state}` as ConnTextKey, n: v.seconds }
}
