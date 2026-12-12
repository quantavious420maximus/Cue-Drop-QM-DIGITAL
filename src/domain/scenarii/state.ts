import type { Store } from '../store'
import type { ScenarioRun } from './types'

export const RUN_KEY = 'current'

/** The run that is going on, or the last one that was. */
export const currentRun = (store: Store): ScenarioRun | null => store.scenarioRuns.get(RUN_KEY) ?? null

export const runningScenario = (store: Store): ScenarioRun | null => {
  const run = currentRun(store)
  return run?.status === 'in_curs' ? run : null
}

/** What an earlier step of the running scenario left for a later one. */
export const runData = (store: Store, key: string): string | undefined => currentRun(store)?.data?.[key]

export function setRunData(store: Store, key: string, value: string): void {
  const run = currentRun(store)
  if (run) store.scenarioRuns.set(RUN_KEY, { ...run, data: { ...run.data, [key]: value } })
}
