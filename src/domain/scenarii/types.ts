import type { Store } from '../store'

/** Who a pane is for. `public` is a page anyone may open, like the programme or a campaign. */
export type PaneRole = 'client' | 'artist' | 'organizator' | 'echipa' | 'public'

/** One window of the director's wall: a real page of the app, resolved from the data as it is at that moment. */
export interface Pane {
  id: string
  role: PaneRole
  title: string
  path(store: Store, now: Date): string
}

export interface ScenarioStep {
  /** Seconds after the start at which an automatic run does this step. */
  at_seconds: number
  label: string
  /** The pane (an id of the scenario's cast) that acts in this step. */
  actor: string
  /** One plain sentence: who does what. */
  caption: string
  /** The choice a person makes in this step and the options, in plain words. Only for steps where a person decides. */
  decision?: string
  /** The panes that visibly change once this step has landed (may be none). */
  watch: string[]
  /**
   * Acts through the same domain functions real people trigger. It may be asynchronous (the support answer is),
   * and it must do nothing, quietly, when a person already did what it was about to do.
   */
  run(store: Store, now: Date): void | Promise<void>
  /**
   * Why this step cannot honestly be done yet, or null when it can (or when somebody already did what it would do). While it returns a reason the
   * engine does not run the step and does not count it, so the run never reports a step that did not happen: it waits for the real state.
   */
  waitFor?(store: Store, now: Date): string | null
}

export interface Scenario {
  id: string
  title: string
  summary: string
  /** The two to four panes the wall opens for this scenario, in the order they are shown. */
  cast: Pane[]
  steps: ScenarioStep[]
  /** Why the scenario cannot start now (the data it plays with was already changed), or null. */
  blocked?(store: Store): string | null
  /**
   * For a scenario that leaves a prepared state behind after its steps are done (a simulated evening): takes that state away. False when there was nothing
   * to take away. A scenario with this can also be started again at any time: its first step begins by clearing what the earlier run left.
   */
  clear?(store: Store, now: Date): boolean
}

export type RunStatus = 'in_curs' | 'terminat' | 'oprit'

export interface ScenarioRun {
  scenario_id: string
  started_at: string
  done_steps: number
  mode: 'automat' | 'manual'
  status: RunStatus
  /** What an earlier step of the run remembers for a later one. */
  data?: Record<string, string>
}
