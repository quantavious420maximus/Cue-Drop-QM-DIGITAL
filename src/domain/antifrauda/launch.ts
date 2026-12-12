import { append } from '../journal'
import type { Store } from '../store'
import type { LaunchState, Result } from './types'

export const DEFAULT_ADMIT_PER_TICK = 10
const MAX_ADMIT_PER_TICK = 1000

export function getLaunch(store: Store): LaunchState {
  return store.launch.get('state') ?? { active: false, admit_per_tick: DEFAULT_ADMIT_PER_TICK, started_at: null }
}

export function launchActive(store: Store): boolean {
  return getLaunch(store).active
}

/**
 * Opens the launch with an empty queue. Called while a launch is on, it only changes the rate.
 * `admit_per_tick`: how many people from the normal queue one tick lets in.
 */
export function startLaunch(store: Store, input: { admit_per_tick?: number }, by: string, now: Date): Result<LaunchState> {
  const current = getLaunch(store)
  const rate = input.admit_per_tick ?? current.admit_per_tick
  if (!Number.isInteger(rate) || rate < 1 || rate > MAX_ADMIT_PER_TICK) {
    return { ok: false, errors: [{ code: 'BAD_RATE', message: `Ritmul de admitere trebuie să fie un număr întreg între 1 și ${MAX_ADMIT_PER_TICK}.` }] }
  }
  if (current.active) {
    const next = { ...current, admit_per_tick: rate }
    store.launch.set('state', next)
    return { ok: true, value: next }
  }
  for (const key of [...store.queue.entries()].map(([k]) => k)) store.queue.delete(key)
  store.counters.set('ticks', 0)
  store.counters.set('last_tick', 0)
  const next: LaunchState = { active: true, admit_per_tick: rate, started_at: now.toISOString() }
  store.launch.set('state', next)
  append(store, { type: 'launch.started', actor: by, subject: 'launch', data: { admit_per_tick: rate }, synthetic: true }, now)
  return { ok: true, value: next }
}

/** Closing the launch is safe to repeat. The queue stays as it was, so the console can still read it. */
export function stopLaunch(store: Store, by: string, now: Date): Result<LaunchState> {
  const current = getLaunch(store)
  if (!current.active) return { ok: true, value: current }
  const next: LaunchState = { ...current, active: false }
  store.launch.set('state', next)
  append(store, { type: 'launch.stopped', actor: by, subject: 'launch', data: {}, synthetic: true }, now)
  return { ok: true, value: next }
}
