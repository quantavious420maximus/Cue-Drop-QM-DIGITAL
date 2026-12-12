import type { PaneRole, ScenarioRun } from './types'

// Only types and constants: the wall's screen imports this file, and it must not pull the engine (and the store) into the browser.

/** `scenariu`: the panes of the scenario. `eveniment`: the public event page beside the organiser's console. */
export type WallLayout = 'scenariu' | 'eveniment'

export const LAYOUTS: { id: WallLayout; label: string }[] = [
  { id: 'scenariu', label: 'Toate rolurile scenariului' },
  { id: 'eveniment', label: 'Eveniment și organizator' },
]

export const parseLayout = (value: string | null | undefined): WallLayout => (value === 'eveniment' ? 'eveniment' : 'scenariu')

export interface WallPane {
  id: string
  role: PaneRole
  title: string
  href: string
}

export interface WallCurrent {
  label: string
  actor: string
  caption: string
  decision: string | null
  watch: string[]
}

export interface WallState {
  layout: WallLayout
  run: ScenarioRun | null
  scenario: { id: string; title: string; summary: string; steps: number } | null
  /** How many steps are done: „Pasul N din M” is this number. */
  step_index: number
  /** The step that has just landed, or null before the first one. */
  current: WallCurrent | null
  /** The step „Pasul următor” would do, or null when none is left. */
  next: { label: string; actor: string; caption: string } | null
  panes: WallPane[]
  /** The run has ended (finished or stopped). */
  done: boolean
  /** An evacuation in force (an exercise included): the wall shows one banner for it whatever the scenario. */
  evacuation: { zone: string; exercise: boolean; minutes: number } | null
}

/** The address of the wall for a scenario and/or a layout. Only these two choices travel in the address; who looks is the session's business. */
export function wallHref(opts: { scenario?: string | null; layout?: WallLayout } = {}): string {
  const params = new URLSearchParams()
  if (opts.scenario) params.set('scenariu', opts.scenario)
  if (opts.layout) params.set('dispunere', opts.layout)
  const q = params.toString()
  return q ? `/regie/perete?${q}` : '/regie/perete'
}
