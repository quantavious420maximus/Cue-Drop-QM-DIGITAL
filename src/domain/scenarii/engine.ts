import { append } from '../journal'
import type { Store } from '../store'
import type { Result } from '../types'
import { ALL_SCENARIOS } from './catalog'
import { currentRun, RUN_KEY, runningScenario } from './state'
import type { Scenario, ScenarioRun } from './types'

export { currentRun, runData, runningScenario, setRunData } from './state'

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

export const getScenario = (id: string): Scenario | null => ALL_SCENARIOS.find((s) => s.id === id) ?? null

/** Starts a scenario. Only one run at a time: while one is going on, another is refused. */
export function startScenario(store: Store, id: string, mode: 'automat' | 'manual', now: Date): Result<ScenarioRun> {
  const scenario = getScenario(id)
  if (!scenario) return fail('SCENARIO_NOT_FOUND', 'Scenariul nu există.')
  if (mode !== 'automat' && mode !== 'manual') return fail('BAD_MODE', 'Alege pornirea automată sau pas cu pas.')
  const going = runningScenario(store)
  if (going) return fail('ALREADY_RUNNING', `Rulează deja „${getScenario(going.scenario_id)?.title ?? going.scenario_id}”. Oprește-l întâi.`)
  const why = scenario.blocked?.(store)
  if (why) return fail('BLOCKED', why)
  const run: ScenarioRun = { scenario_id: id, started_at: now.toISOString(), done_steps: 0, mode, status: 'in_curs', data: {} }
  store.scenarioRuns.set(RUN_KEY, run)
  append(store, { type: 'scenario.started', actor: 'regie', subject: `scenario:${id}`, data: { title: scenario.title, label: mode === 'automat' ? 'A pornit, automat.' : 'A pornit, pas cu pas.', mode, ...(scenario.clear ? { prepared: true } : {}) }, synthetic: true }, now)
  return { ok: true, value: run }
}

/**
 * Starts a scenario that prepares a state (one with `clear`) and does its steps that are due at once, so the screen is ready when the press returns. A run of
 * the same scenario that is still going on is ended first: starting it again puts it back to its start. Another scenario that is running is still a refusal.
 */
export async function startPrepared(store: Store, id: string, now: Date): Promise<Result<ScenarioRun>> {
  const scenario = getScenario(id)
  const going = runningScenario(store)
  if (going && going.scenario_id === id && scenario?.clear) stopScenario(store, now)
  else if (going && scenario?.clear) {
    // a story is being played by the engine (a clip that takes off): the prepared state does not wait for it and does not end it. Its steps are done at
    // once, outside the one run the engine keeps, and the journal says so
    const why = scenario.blocked?.(store)
    if (why) return fail('BLOCKED', why)
    for (const step of scenario.steps) await step.run(store, now)
    append(store, { type: 'scenario.started', actor: 'regie', subject: `scenario:${id}`, data: { title: scenario.title, label: 'Pregătit, pe lângă scenariul care rulează.', mode: 'automat' }, synthetic: true }, now)
    return { ok: true, value: going }
  }
  const started = startScenario(store, id, 'automat', now)
  if (!started.ok) return started
  await advanceScenarios(store, now)
  return { ok: true, value: currentRun(store) ?? started.value }
}

/** Takes away the state a scenario with `clear` left behind (and ends its run, if it is still going on). */
export function clearScenario(store: Store, id: string, now: Date): Result<true> {
  const scenario = getScenario(id)
  if (!scenario?.clear) return fail('SCENARIO_NOT_FOUND', 'Scenariul nu există.')
  const going = runningScenario(store)
  if (going?.scenario_id === id) stopScenario(store, now)
  if (!scenario.clear(store, now)) return fail('NOT_RUNNING', 'Niciun scenariu nu rulează.')
  return { ok: true, value: true }
}

/** Runs the next step of the run. A step that fails is written to the journal and counted, so one bad step cannot hold the scenario. */
async function runOne(store: Store, scenario: Scenario, now: Date): Promise<ScenarioRun> {
  const run = currentRun(store) as ScenarioRun
  const step = scenario.steps[run.done_steps]
  let failed: string | null = null
  try {
    await step.run(store, now)
  } catch (error) {
    failed = error instanceof Error ? error.message : String(error)
  }
  const now_run = currentRun(store) as ScenarioRun
  const done = run.done_steps + 1
  const finished = done >= scenario.steps.length
  const next: ScenarioRun = { ...now_run, done_steps: done, status: finished ? 'terminat' : 'in_curs' }
  store.scenarioRuns.set(RUN_KEY, next)
  append(store, { type: 'scenario.step', actor: 'regie', subject: `scenario:${scenario.id}`, data: { title: scenario.title, label: failed ? `${step.label} (nu a reușit: ${failed})` : step.label, done, total: scenario.steps.length }, synthetic: true }, now)
  if (finished) append(store, { type: 'scenario.finished', actor: 'regie', subject: `scenario:${scenario.id}`, data: { title: scenario.title, label: 'Scenariul s-a terminat.', ...(scenario.clear ? { prepared: true } : {}) }, synthetic: true }, now)
  return next
}

/** Why the next step of the running scenario cannot be done yet (the state it needs is not there), or null. */
export function waitingReason(store: Store, now: Date): string | null {
  const run = runningScenario(store)
  const scenario = run ? getScenario(run.scenario_id) : null
  const step = scenario?.steps[run?.done_steps ?? 0]
  return step?.waitFor?.(store, now) ?? null
}

/** „Pasul următor”, for a run started step by step. */
export async function nextStep(store: Store, now: Date): Promise<Result<ScenarioRun>> {
  const run = runningScenario(store)
  if (!run) return fail('NOT_RUNNING', 'Niciun scenariu nu rulează.')
  if (run.mode !== 'manual') return fail('NOT_MANUAL', 'Scenariul rulează automat. Pornește unul pas cu pas ca să folosești „Pasul următor”.')
  const scenario = getScenario(run.scenario_id)
  if (!scenario) return fail('SCENARIO_NOT_FOUND', 'Scenariul nu există.')
  const waiting = scenario.steps[run.done_steps]?.waitFor?.(store, now)
  if (waiting) return fail('STEP_WAITING', waiting)
  return { ok: true, value: await runOne(store, scenario, now) }
}

export function stopScenario(store: Store, now: Date): Result<ScenarioRun> {
  const run = runningScenario(store)
  if (!run) return fail('NOT_RUNNING', 'Niciun scenariu nu rulează.')
  const stopped: ScenarioRun = { ...run, status: 'oprit' }
  store.scenarioRuns.set(RUN_KEY, stopped)
  const title = getScenario(run.scenario_id)?.title ?? run.scenario_id
  append(store, { type: 'scenario.stopped', actor: 'regie', subject: `scenario:${run.scenario_id}`, data: { title, label: `Oprit după ${run.done_steps} pași.` }, synthetic: true }, now)
  return { ok: true, value: stopped }
}

/**
 * Runs every step of an automatic run that is due at `now`. Called from the live poll, so any open screen keeps the
 * scenario moving; it writes nothing when no step is due. Returns how many steps ran.
 */
export async function advanceScenarios(store: Store, now: Date): Promise<number> {
  let ran = 0
  for (;;) {
    const run = runningScenario(store)
    if (!run || run.mode !== 'automat') return ran
    const scenario = getScenario(run.scenario_id)
    if (!scenario) return ran
    const step = scenario.steps[run.done_steps]
    if (!step || now.getTime() - Date.parse(run.started_at) < step.at_seconds * 1000) return ran
    if (step.waitFor?.(store, now)) return ran // the time is due but the state is not: wait, count nothing
    await runOne(store, scenario, now)
    ran++
  }
}
