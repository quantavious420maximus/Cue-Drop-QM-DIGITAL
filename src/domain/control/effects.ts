import { clamp01 } from './curves'
import type { Deployment, GateJam, Lever, LeverKind, Surge } from './types'

/**
 * Every number that says how much a modifier changes, in one table. Fill points are shares of a sector's capacity (0.1 is ten points).
 * Rising takes `ramp` minutes; the effect holds until the modifier ends, then fades over `fade` minutes.
 */
export const EFFECTS = {
  surge: { ramp: 4, hold: 45, fade: 10 },
  deployment: { per_post: 0.025, max: 0.12, ramp: 6, fade: 10, minutes: 40, max_people: 4 },
  anunt: { points: 0.06, ramp: 3, minutes: 15, fade: 10 },
  volum_redus: { points: 0.05, ramp: 5, minutes: 15, fade: 10 },
  deschide_trecere: { points: 0.1, ramp: 4, minutes: 30, fade: 10 },
  deschide_culoar: { capacity_bonus: 0.4, minutes: 30 },
  reaprovizionare: { amount: 0.6, minutes: 5 },
  service: { fixed_minutes: 8 },
} as const

const MIN = 60_000

/** 0 before the start, climbing to 1 over `ramp` minutes, 1 while it holds, falling to 0 over `fade` minutes after `holdMinutes`. */
export function envelope(elapsedMin: number, ramp: number, holdMinutes: number, fade: number): number {
  if (elapsedMin <= 0) return 0
  const up = ramp <= 0 ? 1 : clamp01(elapsedMin / ramp)
  const over = elapsedMin - holdMinutes
  if (over <= 0) return up
  return fade <= 0 ? 0 : up * clamp01(1 - over / fade)
}

const minutesBetween = (fromIso: string, toMs: number): number => (toMs - Date.parse(fromIso)) / MIN

/** The share of a sector's capacity a surge adds at a moment (positive). */
export function surgeShare(s: Surge, atMs: number): number {
  return s.strength * envelope(minutesBetween(s.started_at, atMs), EFFECTS.surge.ramp, EFFECTS.surge.hold, EFFECTS.surge.fade)
}

/** The share a deployment takes off its destination sector (positive number to subtract). */
export function deploymentShare(d: Deployment, atMs: number): number {
  const hold = (Date.parse(d.until) - Date.parse(d.started_at)) / MIN
  const full = Math.min(EFFECTS.deployment.max, EFFECTS.deployment.per_post * d.post_ids.length)
  return full * envelope(minutesBetween(d.started_at, atMs), EFFECTS.deployment.ramp, hold, EFFECTS.deployment.fade)
}

const LEVER_TABLE: Partial<Record<LeverKind, { points: number; ramp: number; fade: number }>> = {
  anunt: { points: EFFECTS.anunt.points, ramp: EFFECTS.anunt.ramp, fade: EFFECTS.anunt.fade },
  volum_redus: { points: EFFECTS.volum_redus.points, ramp: EFFECTS.volum_redus.ramp, fade: EFFECTS.volum_redus.fade },
  deschide_trecere: { points: EFFECTS.deschide_trecere.points, ramp: EFFECTS.deschide_trecere.ramp, fade: EFFECTS.deschide_trecere.fade },
}

/** The share a lever takes off a sector's fill (positive number to subtract); 0 for the levers that do not act on fill. */
export function leverShare(l: Lever, atMs: number): number {
  const row = LEVER_TABLE[l.kind]
  if (!row) return 0
  const hold = (Date.parse(l.until) - Date.parse(l.started_at)) / MIN
  return row.points * envelope(minutesBetween(l.started_at, atMs), row.ramp, hold, row.fade)
}

/** Whether a lever is in force at a moment (between its start and its end). */
export const leverActive = (l: Lever, atMs: number): boolean => atMs >= Date.parse(l.started_at) && atMs < Date.parse(l.until)

/** How much more a gate lets through while an extra lane is open: a multiplier of 1 or more. */
export function gateCapacityFactor(levers: readonly Lever[], gateId: string, atMs: number): number {
  const on = levers.some((l) => l.kind === 'deschide_culoar' && l.work_point_id === gateId && leverActive(l, atMs))
  return on ? 1 + EFFECTS.deschide_culoar.capacity_bonus : 1
}

/** Seconds a person needs to walk `units` of the ground layout (the demo walks fast: a few seconds to tens of seconds). */
export const travelSeconds = (units: number): number => 6 + 0.5 * units

/** A gate that is held up, at one moment: how many wait, how many people scan (the one of the gate and those who came to help), how many pass a minute. */
export interface JamReading {
  queue: number
  scanners: number
  per_minute: number
}

/**
 * The queue of a held-up gate at a moment. `arrivals` are the moments (ms) from which each helper scans, and until when: a helper counts from its
 * arrival to the end of its stay. The queue gathers over the ramp, holds while only the gate's own scanner works, and falls by `per_scanner` a
 * minute for every helper there. Never below zero; once it is empty the gate is back to what the day gives it.
 */
export function jamReading(jam: GateJam, helpers: readonly { from: number; until: number }[], atMs: number): JamReading | null {
  const start = Date.parse(jam.started_at)
  if (atMs < start) return null
  const gathered = jam.queue * (jam.ramp_min <= 0 ? 1 : clamp01((atMs - start) / (jam.ramp_min * MIN)))
  const worked = helpers.reduce((n, h) => n + Math.max(0, Math.min(atMs, h.until) - Math.max(h.from, start)) / MIN, 0)
  const queue = Math.max(0, gathered - jam.per_scanner * worked)
  const here = helpers.filter((h) => atMs >= h.from && atMs < h.until).length
  if (queue <= 0 && worked > 0) return { queue: 0, scanners: 1 + here, per_minute: 0 }
  return { queue, scanners: 1 + here, per_minute: jam.per_scanner * (1 + here) }
}
