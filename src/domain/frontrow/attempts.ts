import type { AttemptWindow } from './state'

/** Limits on wrong entry codes. Per session: a few tries in ten minutes. For the whole app: a few dozen in a minute, whatever the cookies say. */
export interface AttemptLimit {
  windowMs: number
  max: number
}

export const SESSION_LIMIT: AttemptLimit = { windowMs: 10 * 60_000, max: 5 }
export const GLOBAL_LIMIT: AttemptLimit = { windowMs: 60_000, max: 30 }

const live = (w: AttemptWindow, now: number, limit: AttemptLimit): AttemptWindow => (w.count > 0 && now - w.start < limit.windowMs ? w : { start: now, count: 0 })

export function isBlocked(w: AttemptWindow, now: Date, limit: AttemptLimit): boolean {
  return live(w, now.getTime(), limit).count >= limit.max
}

/** Seconds until the window of a blocked counter ends; 0 when it is not blocked. */
export function retryAfterSeconds(w: AttemptWindow, now: Date, limit: AttemptLimit): number {
  if (!isBlocked(w, now, limit)) return 0
  return Math.max(1, Math.ceil((w.start + limit.windowMs - now.getTime()) / 1000))
}

/** One more failure in the window. */
export function recordFailure(w: AttemptWindow, now: Date, limit: AttemptLimit): AttemptWindow {
  const cur = live(w, now.getTime(), limit)
  return { start: cur.count === 0 ? now.getTime() : cur.start, count: cur.count + 1 }
}
