import type { Store } from '../store'
import { EMPTY_SIGURANTA, type Evacuation, type SigurantaState } from './types'

const KEY = 'state'
const SEQ = 'siguranta_seq'

/** Reading never writes: a store without the state reads as the empty one. */
export const sigurantaState = (store: Store): SigurantaState => store.siguranta.get(KEY) ?? EMPTY_SIGURANTA

export const patchSiguranta = (store: Store, patch: Partial<SigurantaState>): SigurantaState => {
  const next = { ...sigurantaState(store), ...patch }
  store.siguranta.set(KEY, next)
  return next
}

export function nextId(store: Store, prefix: string): string {
  const n = (store.counters.get(SEQ) ?? 0) + 1
  store.counters.set(SEQ, n)
  return `${prefix}-${String(n).padStart(3, '0')}`
}

/** The evacuation in force at an instant (started, not yet ended), for the present or for a moment the time cursor looks at. */
export function evacuationAt(store: Store, at: Date): Evacuation | null {
  const t = at.getTime()
  return sigurantaState(store).evacuations.find((e) => Date.parse(e.started_at) <= t && (e.ended_at === null || Date.parse(e.ended_at) > t)) ?? null
}

/** The evacuation that has not ended, whatever the instant looked at. */
export const activeEvacuation = (store: Store): Evacuation | null => sigurantaState(store).evacuations.find((e) => e.ended_at === null) ?? null
