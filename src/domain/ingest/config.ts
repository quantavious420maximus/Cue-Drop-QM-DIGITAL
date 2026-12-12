import { controlState, writeControl } from '../control/state'
import type { Store } from '../store'

export type DataSource = 'simulator' | 'live'
export const isDataSource = (v: unknown): v is DataSource => v === 'simulator' || v === 'live'

/** The demo emitter's place in the day. The only thing about it that is stored. */
export interface EmitterState {
  running: boolean
  /** Everything before this instant (ms) has been sent. */
  cursor_ms: number
  started_at: string | null
  last_tick_at: string | null
  /** Events sent since it started, counting a weighted one as one. */
  sent_total: number
  /** The last failure, in words, without any key or payload; null when the last tick went well. */
  last_error: string | null
  /** The epoch of the demo's events: a new one whenever the demo is started or its simulated clock moves. Screens count only the current one. */
  epoch: number
  /** The demo clock offset (minutes) the epoch was started under; a screen counts the epoch's events only while the clock is still at it. */
  clock_offset_min: number
}

export interface IngestConfig {
  source: DataSource
  emitter: EmitterState
}

export const IDLE_EMITTER: EmitterState = { running: false, cursor_ms: 0, started_at: null, last_tick_at: null, sent_total: 0, last_error: null, epoch: 0, clock_offset_min: 0 }
export const DEFAULT_INGEST: IngestConfig = { source: 'simulator', emitter: IDLE_EMITTER }

/** The configuration, or the default (the simulation, emitter off). Reading never writes. */
export const ingestConfig = (store: Store): IngestConfig => controlState(store).ingest ?? DEFAULT_INGEST
export const dataSourceOf = (store: Store): DataSource => ingestConfig(store).source

export function writeIngest(store: Store, patch: Partial<IngestConfig>): IngestConfig {
  const next: IngestConfig = { ...ingestConfig(store), ...patch }
  writeControl(store, { ...controlState(store), ingest: next })
  return next
}

/**
 * Writes the emitter's state. With `now`, a cursor that lies in the future is a bug that would stall the emitter for good (nothing is ever
 * "since the cursor"): it is put back to `now` and the fact is recorded in `last_error`, so it cannot go unseen.
 */
export function writeEmitter(store: Store, patch: Partial<EmitterState>, now?: Date): IngestConfig {
  const cur = ingestConfig(store)
  const next: EmitterState = { ...cur.emitter, ...patch }
  if (now && next.cursor_ms > now.getTime()) {
    next.cursor_ms = now.getTime()
    next.last_error = 'Cursorul emițătorului era în viitor și a fost adus la ora de acum.'
  }
  return writeIngest(store, { emitter: next })
}

/**
 * The epoch of the demo's events a screen counts besides every real producer's: the emitter's current one, while the demo clock is where it
 * was when that epoch began. After the clock moves, no demo event counts (-1) until the emitter starts a new epoch, so Live never mixes periods.
 */
export function demoEpoch(store: Store): number {
  const e = ingestConfig(store).emitter
  return e.epoch > 0 && e.clock_offset_min === controlState(store).clock_offset_min ? e.epoch : -1
}

/** How long without an event before a live screen says so: two minutes. `SCENA_LIVE_STALE_SECONDS` shortens it for a check on a screen. */
export function staleAfterSeconds(env: Record<string, string | undefined> = process.env): number {
  const n = Number((env.SCENA_LIVE_STALE_SECONDS ?? '').trim())
  return Number.isFinite(n) && n >= 5 && n <= 3600 ? Math.floor(n) : 120
}
