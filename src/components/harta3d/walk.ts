import type { Ground2 } from './coords'
import { pointAlong } from './routes'

/** One person who is away from their own place: where they set off from, where they go, and when (server time, milliseconds). */
export interface Walk {
  from: Ground2
  to: Ground2
  left_ms: number
  arrives_ms: number
}

const ease = (t: number): number => t * t * (3 - 2 * t)

/**
 * Where a walking person stands at a moment: a smooth walk along the ground from one place to the other (slow at both ends), and a small
 * sideways bend so a group does not walk in one line. Before they set off they are at the start, after they arrive at the end.
 */
export function walkAt(walk: Walk, nowMs: number, lane = 0): Ground2 & { walking: boolean } {
  const span = Math.max(1, walk.arrives_ms - walk.left_ms)
  const t = Math.min(1, Math.max(0, (nowMs - walk.left_ms) / span))
  const k = ease(t)
  const dx = walk.to.x - walk.from.x
  const dz = walk.to.z - walk.from.z
  const len = Math.hypot(dx, dz) || 1
  const bend = Math.sin(t * Math.PI) * lane
  return { x: walk.from.x + dx * k - (dz / len) * bend, z: walk.from.z + dz * k + (dx / len) * bend, walking: t > 0 && t < 1 }
}

/** The difference between the server's clock and this browser's, from one answer: add it to `Date.now()` to get server time. */
export const clockSkew = (serverIso: string, receivedMs: number): number => (Number.isNaN(Date.parse(serverIso)) ? 0 : Date.parse(serverIso) - receivedMs)

/** A fixed small offset for a person standing at a place, so those sent there do not stand in the same spot. */
export function standOffset(seed: number, radius = 2.6): Ground2 {
  const a = ((seed % 628) / 100) % (Math.PI * 2)
  const r = radius * (0.55 + ((seed >> 3) % 100) / 220)
  return { x: Math.cos(a) * r, z: Math.sin(a) * r }
}

/**
 * The same walk along a route (a list of points, as from `routeBetween`): the same timing and the same slow ends, but the person follows
 * the route, with the same small sideways bend of `lane` so a group does not walk in one line.
 */
export function walkAlong(route: readonly Ground2[], walk: Pick<Walk, 'left_ms' | 'arrives_ms'>, nowMs: number, lane = 0): Ground2 & { walking: boolean; /** How far the walk has got in time, 0 to 1. */ t: number } {
  const span = Math.max(1, walk.arrives_ms - walk.left_ms)
  const t = Math.min(1, Math.max(0, (nowMs - walk.left_ms) / span))
  const p = pointAlong(route, ease(t))
  const bend = Math.sin(t * Math.PI) * lane
  return { x: p.x - p.dz * bend, z: p.z + p.dx * bend, walking: t > 0 && t < 1, t }
}

/** What the domain says about someone who is away: when they set off and arrive (ISO) and whether the order was for the gravest issue. */
export interface AwayTimes {
  left_at: string
  arrives_at: string
  urgent?: boolean
}

/** The window of a walk in server milliseconds: an urgent order is walked faster (the map shows them arriving in 55% of the time). The one rule of the 3D map and the flat one. */
export function walkWindow(a: AwayTimes): Pick<Walk, 'left_ms' | 'arrives_ms'> {
  const left_ms = Date.parse(a.left_at)
  const arrives = Date.parse(a.arrives_at)
  return { left_ms, arrives_ms: a.urgent ? left_ms + (arrives - left_ms) * 0.55 : arrives }
}

/** The sideways bend of one person's walk, from their id: a group does not walk in one line. */
export const laneOf = (seed: number): number => ((seed % 5) - 2) * 0.7

/** One person's own route: their start spot, the alley route shared by the two places (without its two ends), their spot at the goal. */
export const ownRoute = (shared: readonly Ground2[], start: Ground2, goal: Ground2): Ground2[] => [start, ...shared.slice(1, -1), goal]

/** Where a walking person is at a server moment: along their own route, in the window of the walk, with their own bend. */
export const walkerAt = (route: readonly Ground2[], away: AwayTimes, nowMs: number, seed: number): ReturnType<typeof walkAlong> => walkAlong(route, walkWindow(away), nowMs, laneOf(seed))

/**
 * The moment a „reduce motion” map shows: the walk is cut into `steps` equal parts of time and the moment is rounded down to the start of
 * its part, so the marker stands still and jumps a few times from the start to the goal (it is at the goal from the arrival on).
 */
export function steppedNow(away: AwayTimes, nowMs: number, steps = 5): number {
  const w = walkWindow(away)
  const span = Math.max(1, w.arrives_ms - w.left_ms)
  const t = (nowMs - w.left_ms) / span
  if (t <= 0 || t >= 1) return nowMs
  return w.left_ms + (Math.floor(t * steps) / steps) * span
}
