import { advanceScenarios, currentRun, startScenario } from '../../src/domain/scenarii/engine'
import type { Store } from '../../src/domain/store'

export const T0 = new Date('2026-11-26T12:00:00Z')
export const at = (seconds: number): Date => new Date(T0.getTime() + seconds * 1000)

/** Starts a scenario at T0 and lets a simulated clock tick once a second until it finishes (or `limit` seconds pass). */
export async function runAuto(store: Store, id: string, until = 200): Promise<number> {
  const started = startScenario(store, id, 'automat', T0)
  if (!started.ok) throw new Error(started.errors[0].message)
  let t = 0
  for (; t <= until; t++) {
    await advanceScenarios(store, at(t))
    if (currentRun(store)?.status !== 'in_curs') break
  }
  return t
}

export const countOf = (store: Store, type: string): number => store.journal.all().filter((e) => e.type === type).length
