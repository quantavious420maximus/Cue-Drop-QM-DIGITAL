import { allows, NOT_AUTHORIZED } from '../domain/acces/access'
import { advanceScenarios, currentRun, nextStep, startScenario, stopScenario } from '../domain/scenarii/engine'
import { wallState } from '../domain/scenarii/wall'
import { SCENARIOS } from '../domain/scenarii/catalog'
import type { Store } from '../domain/store'
import type { Result } from '../domain/types'
import type { ScenarioRun } from '../domain/scenarii/types'
import { accessOf, type TwinContext } from './live-resolvers'

const refused = [NOT_AUTHORIZED]

const mapRun = (r: ScenarioRun | null) => (r ? { scenario_id: r.scenario_id, started_at: r.started_at, done_steps: r.done_steps, mode: r.mode, status: r.status } : null)

/** The director's controls. Every one of them is the organiser's (or the owner's) and checks the session itself. */
export function createScenarioResolvers(store: Store, now: () => Date) {
  const payload = (r: Result<ScenarioRun>) => ({ run: r.ok ? mapRun(r.value) : null, user_errors: r.ok ? [] : r.errors })
  return {
    Query: {
      scena_scenarios: (_: unknown, __: unknown, ctx?: TwinContext) =>
        allows(accessOf(ctx), 'organizator') ? SCENARIOS.map((s) => ({ id: s.id, title: s.title, summary: s.summary, steps: s.steps.map((x) => ({ at_seconds: x.at_seconds, label: x.label })), blocked: s.blocked?.(store) ?? null })) : [],
      scena_scenarioRun: (_: unknown, __: unknown, ctx?: TwinContext) => (allows(accessOf(ctx), 'organizator') ? mapRun(currentRun(store)) : null),
      /** The director's wall. The owner's alone (not even the organiser role). Like the live poll, it moves a running scenario when a step is due and writes nothing otherwise. */
      scena_wall: async (_: unknown, a: { scenario?: string | null; layout?: string | null }, ctx?: TwinContext) => {
        if (accessOf(ctx)?.kind !== 'owner') return null
        await advanceScenarios(store, now())
        const w = wallState(store, now(), { scenario: a.scenario, layout: a.layout })
        return { ...w, run: mapRun(w.run) }
      },
    },
    Mutation: {
      scena_startScenario: (_: unknown, a: { id: string; mode: string }, ctx?: TwinContext) =>
        allows(accessOf(ctx), 'organizator') ? payload(startScenario(store, a.id, a.mode as 'automat' | 'manual', now())) : { run: null, user_errors: refused },
      scena_nextScenarioStep: async (_: unknown, __: unknown, ctx?: TwinContext) => (allows(accessOf(ctx), 'organizator') ? payload(await nextStep(store, now())) : { run: null, user_errors: refused }),
      scena_stopScenario: (_: unknown, __: unknown, ctx?: TwinContext) => (allows(accessOf(ctx), 'organizator') ? payload(stopScenario(store, now())) : { run: null, user_errors: refused }),
    },
  }
}
