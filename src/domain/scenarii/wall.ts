import type { Store } from '../store'
import { getScenario } from './engine'
import { currentRun } from './state'
import { evacuationAt } from '../siguranta/state'
import type { Pane, PaneRole, Scenario, ScenarioRun } from './types'
import { parseLayout, type WallState } from './wall-types'

export * from './wall-types'

/** The two windows of the second layout. Fans, artists and the public page are all the event page's side; the organiser and the teams are the console's. */
const EVENT_PANES: Pane[] = [
  { id: 'public', role: 'public', title: 'Pagina publică a evenimentului', path: () => '/program' },
  { id: 'organizator', role: 'organizator', title: 'Event Control', path: () => '/control' },
]
const EVENT_SIDE: Record<PaneRole, string> = { client: 'public', artist: 'public', public: 'public', organizator: 'organizator', echipa: 'organizator' }

/** Which scenario the wall shows: the one running, else the one chosen, else the last one that ran. */
function pickScenario(store: Store, chosen: string | null | undefined): { scenario: Scenario; run: ScenarioRun | null } | null {
  const last = currentRun(store)
  if (last?.status === 'in_curs') {
    const scenario = getScenario(last.scenario_id)
    return scenario ? { scenario, run: last } : null
  }
  const wanted = chosen ? getScenario(chosen) : last ? getScenario(last.scenario_id) : null
  if (!wanted) return null
  return { scenario: wanted, run: last && last.scenario_id === wanted.id ? last : null }
}

/**
 * Everything the director's wall draws: the scenario, the step that has just landed with its words, the step that comes next,
 * and the address of each pane as the data is now (the incident page exists only after the artist's report). Reads only.
 */
export function wallState(store: Store, now: Date, opts: { scenario?: string | null; layout?: string | null } = {}): WallState {
  const layout = parseLayout(opts.layout)
  const picked = pickScenario(store, opts.scenario)
  const ev = evacuationAt(store, now)
  const evacuation = ev ? { zone: ev.zone, exercise: ev.exercise, minutes: Math.max(0, Math.floor(((now.getTime() - Date.parse(ev.started_at)) / 60_000) * (ev.time_scale ?? 1))) } : null
  const cast = picked?.scenario.cast ?? []
  const roleOf = new Map(cast.map((p) => [p.id, p.role]))
  const place = (id: string): string => (layout === 'eveniment' ? EVENT_SIDE[roleOf.get(id) ?? 'public'] ?? id : id)
  const places = (ids: string[]): string[] => [...new Set(ids.map((id) => (roleOf.has(id) ? place(id) : id)))]

  const panes = (layout === 'eveniment' ? EVENT_PANES : cast).map((p) => ({ id: p.id, role: p.role, title: p.title, href: p.path(store, now) }))
  if (!picked) return { layout, run: null, scenario: null, step_index: 0, current: null, next: null, panes, done: false, evacuation }

  const { scenario, run } = picked
  const index = run?.done_steps ?? 0
  const done = !!run && run.status !== 'in_curs'
  const last = index > 0 ? scenario.steps[index - 1] : undefined
  const upcoming = done ? undefined : scenario.steps[index]
  return {
    layout,
    run,
    scenario: { id: scenario.id, title: scenario.title, summary: scenario.summary, steps: scenario.steps.length },
    step_index: index,
    current: last ? { label: last.label, actor: roleOf.has(last.actor) ? place(last.actor) : last.actor, caption: last.caption, decision: last.decision ?? null, watch: places(last.watch) } : null,
    next: upcoming ? { label: upcoming.label, actor: roleOf.has(upcoming.actor) ? place(upcoming.actor) : upcoming.actor, caption: upcoming.caption } : null,
    panes,
    done,
    evacuation,
  }
}
