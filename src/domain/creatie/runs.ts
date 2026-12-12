import { allRuns, getRun, putRun } from './store'
import type { Store } from '../store'
import type { CreatieRun, CreatieViewer, RunOutput, RunState } from './types'

/** After the last activity on the pod, how long it stays on before it stops by itself. */
export const IDLE_MS = 10 * 60 * 1000
/** How many times the sweep (once a minute) tries to save a finished run before it gives up: about half an hour in which the pod stays up and the files are still on it, time enough to fix storage. */
export const MAX_SAVE_FAILS = 30

/** The part of a pod history entry we read (Freefield `server/history.ts`). */
export interface PodEntry {
  id: string
  app: string
  status: string
  finished?: string | null
  seconds?: number | null
  total?: number | null
  outputs?: RunOutput[]
}

const TERMINAL_OK = 'succeeded'
const TERMINAL = new Set(['succeeded', 'failed', 'canceled', 'expired', 'lost'])

export function stateOf(status: string): RunState {
  if (status === TERMINAL_OK) return 'reusit'
  return TERMINAL.has(status) ? 'esuat' : 'activ'
}

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null)
const outputsOf = (e: PodEntry): RunOutput[] =>
  (e.outputs ?? []).filter((o) => o && typeof o.file === 'string' && o.file && !o.file.includes('/') && !o.file.includes('..')).map((o) => ({ file: o.file, type: String(o.type ?? ''), name: String(o.name ?? o.file) }))

export interface PodContext {
  podId: string
  gpuId: string
  pricePerHour: number
}

/** A run the pod accepted (the answer to `POST apps/:id/run`): written once, with who made it and where it goes. */
export function recordRun(store: Store, entry: PodEntry, viewer: CreatieViewer, pod: PodContext, now: Date): CreatieRun | null {
  if (!viewer.gallery || typeof entry.id !== 'string' || !entry.id) return null
  const known = getRun(store, entry.id)
  if (known) return known
  const warm = allRuns(store).some((r) => r.podId === pod.podId && r.tool === entry.app && r.state === 'reusit')
  const run: CreatieRun = {
    id: entry.id, who: viewer.who, author: viewer.author, gallery: viewer.gallery, tool: String(entry.app ?? ''), gpuId: pod.gpuId, podId: pod.podId,
    startedAt: now.toISOString(), state: 'activ', finishedAt: null, seconds: null, total: null, warm, pricePerHour: pod.pricePerHour,
    outputs: [], savedAt: null, saveFails: 0, saveError: null,
  }
  putRun(store, run)
  return updateRun(store, entry, now)
}

/** What the pod says about a run now. A run already finished in our record does not change any more. Unknown runs are ignored. */
export function updateRun(store: Store, entry: PodEntry, now: Date): CreatieRun | null {
  const run = getRun(store, entry.id)
  if (!run || run.state !== 'activ') return run
  const state = stateOf(entry.status)
  if (state === 'activ') return run
  const next: CreatieRun = {
    ...run, state, finishedAt: entry.finished || now.toISOString(), seconds: num(entry.seconds), total: num(entry.total),
    outputs: state === 'reusit' ? outputsOf(entry) : [],
    // a failed run has nothing to save
    savedAt: state === 'reusit' && outputsOf(entry).length ? null : now.toISOString(),
  }
  putRun(store, next)
  return next
}

/** The pod lost a run (it answers 404, or the pod is gone): it is over, and nothing of it can be saved. */
export function loseRun(store: Store, id: string, now: Date): void {
  const run = getRun(store, id)
  if (!run || run.state !== 'activ') return
  putRun(store, { ...run, state: 'esuat', finishedAt: now.toISOString(), savedAt: now.toISOString(), saveError: 'Placa nu mai are rularea.' })
}

export const markSaved = (store: Store, id: string, now: Date): void => {
  const run = getRun(store, id)
  if (run) putRun(store, { ...run, savedAt: now.toISOString(), saveError: null })
}

export function markSaveFailed(store: Store, id: string, error: string): void {
  const run = getRun(store, id)
  if (run) putRun(store, { ...run, saveFails: run.saveFails + 1, saveError: error.slice(0, 200) })
}

/** Runs of this pod still going. */
export const activeRuns = (store: Store, podId: string): CreatieRun[] => allRuns(store).filter((r) => r.podId === podId && r.state === 'activ')
/** Finished runs whose files are not in the gallery yet and still worth trying. */
export const unsavedRuns = (store: Store): CreatieRun[] => allRuns(store).filter((r) => r.state === 'reusit' && !r.savedAt && r.saveFails < MAX_SAVE_FAILS)

export type StopDecision =
  | { stop: false; reason: 'activ' | 'salvare'; stopsAt: null }
  | { stop: false; reason: 'asteapta'; stopsAt: string }
  | { stop: true; reason: 'inactiv'; stopsAt: string }

/**
 * Whether the pod may stop now. Never while a run of it is going; never while a finished run still waits to be saved (until it failed
 * MAX_SAVE_FAILS times); otherwise IDLE_MS after the latest of: the pod coming up, a run starting, a run finishing.
 */
export function stopDecision(store: Store, pod: { id: string; since: string }, now: Date): StopDecision {
  const runs = allRuns(store).filter((r) => r.podId === pod.id)
  if (runs.some((r) => r.state === 'activ')) return { stop: false, reason: 'activ', stopsAt: null }
  if (unsavedRuns(store).length) return { stop: false, reason: 'salvare', stopsAt: null }
  const times = [pod.since, ...runs.map((r) => r.startedAt), ...runs.map((r) => r.finishedAt ?? '')].map((t) => Date.parse(t)).filter(Number.isFinite)
  const last = times.length ? Math.max(...times) : now.getTime()
  const at = new Date(last + IDLE_MS).toISOString()
  return now.getTime() >= last + IDLE_MS ? { stop: true, reason: 'inactiv', stopsAt: at } : { stop: false, reason: 'asteapta', stopsAt: at }
}
