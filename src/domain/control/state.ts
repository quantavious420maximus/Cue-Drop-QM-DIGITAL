import type { Store } from '../store'
import type { ControlState } from './types'

export const CONTROL_KEY = 'state'
export const SEQ_KEY = 'control_seq'

/** The fixed seed of the day's variations. */
export const DEFAULT_SEED = 20261212

export const EMPTY: ControlState = Object.freeze({
  surges: [],
  deployments: [],
  levers: [],
  stock_refills: [],
  handled: [],
  clock_offset_min: 0,
  seed: DEFAULT_SEED,
}) as ControlState

/** The state of Event Control. Reading never writes: a store without one reads as the empty state. */
export const controlState = (store: Store): ControlState => store.control.get(CONTROL_KEY) ?? EMPTY

/** The scenario id the mark of a run begins with. The same as `HARD_EVENING_ID` (kept here so the journal and the registers can read the mark without the scenario). */
const EVENING_RUN = 'seara-grea'
export const eveningRunId = (startedAt: string): string => `${EVENING_RUN}:${startedAt}`

const RUN_OVERRIDE = new WeakMap<Store, string>()

/**
 * The simulation run that is on: the mark every record made now carries (`sim_run` on a decision, a task, a message; `run` on a journal line), or undefined
 * when no simulation runs. Reading never writes.
 */
export function simRunOf(store: Store): string | undefined {
  const forced = RUN_OVERRIDE.get(store)
  if (forced !== undefined) return forced
  const ev = controlState(store).evening
  return ev ? (ev.run_id ?? eveningRunId(ev.started_at)) : undefined
}

/** Does `job` with `run` as the run that is on: the start and the stop of a run write their own lines before its record exists and after it is gone. */
export function withSimRun<T>(store: Store, run: string, job: () => T): T {
  const before = RUN_OVERRIDE.get(store)
  RUN_OVERRIDE.set(store, run)
  try {
    return job()
  } finally {
    if (before === undefined) RUN_OVERRIDE.delete(store)
    else RUN_OVERRIDE.set(store, before)
  }
}

export const writeControl = (store: Store, next: ControlState): void => void store.control.set(CONTROL_KEY, next)

/** The next id of a surge, deployment, lever or refill (`control:1`, `control:2`...). */
export function nextControlId(store: Store, prefix: string): string {
  const n = (store.counters.get(SEQ_KEY) ?? 0) + 1
  store.counters.set(SEQ_KEY, n)
  return `${prefix}-${n}`
}

/**
 * The clock the day's curve follows: the real moment plus the demo offset, or, while the owner has paused the simulation clock (the `clock_paused`
 * switch), the instant it was paused at. Nothing that follows this clock moves while it is paused.
 */
export function controlClock(store: Store, now: Date): Date {
  const paused = store.ops.get('switch:clock_paused')
  if (paused?.on && typeof paused.frozen_ms === 'number') return new Date(paused.frozen_ms)
  return new Date(now.getTime() + controlState(store).clock_offset_min * 60_000)
}

const HOUR = 60 * 60_000

/** Drops what can no longer matter, so the state stays a few kilobytes. Surges and levers an hour after they ended, refills after a day. */
export function prune(state: ControlState, now: Date): ControlState {
  const t = now.getTime()
  const alive = (iso: string, extraMs: number): boolean => Date.parse(iso) + extraMs > t
  return {
    ...state,
    surges: state.surges.filter((s) => alive(s.started_at, 2 * HOUR)),
    deployments: state.deployments.filter((d) => alive(d.until, HOUR)),
    levers: state.levers.filter((l) => alive(l.until, HOUR)),
    stock_refills: state.stock_refills.filter((r) => alive(r.at, 24 * HOUR)),
    handled: state.handled.filter((h) => h.resolved_at === null || alive(h.resolved_at, 3 * HOUR)).slice(-60),
  }
}
