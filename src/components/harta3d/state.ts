/** What the pointer is over: a work point or a person. */
export type Target = { kind: 'point'; id: string } | { kind: 'person'; id: string }

export interface Pulse {
  id: string
  /** Milliseconds, the clock the caller uses (`Date.now()`). */
  startedAt: number
  until: number
}

export interface SceneState {
  hovered: Target | null
  /** The work point whose panel is open. */
  selected: string | null
  /** The department picked, or null for all. */
  department: string | null
  pulses: Pulse[]
}

export type SceneAction =
  | { type: 'hover'; target: Target | null }
  | { type: 'select'; id: string | null }
  | { type: 'department'; id: string | null }
  | { type: 'escape' }
  | { type: 'pulse'; ids: string[]; now: number }
  | { type: 'expire'; now: number }

/** A live ring is on screen this long. */
export const PULSE_MS = 3200

export const initialState = (selected: string | null = null, department: string | null = null): SceneState => ({ hovered: null, selected, department, pulses: [] })

const sameTarget = (a: Target | null, b: Target | null): boolean => (a === null || b === null ? a === b : a.kind === b.kind && a.id === b.id)

export function sceneReducer(state: SceneState, action: SceneAction): SceneState {
  switch (action.type) {
    case 'hover':
      return sameTarget(state.hovered, action.target) ? state : { ...state, hovered: action.target }
    case 'select':
      return state.selected === action.id ? state : { ...state, selected: action.id }
    case 'department':
      return state.department === action.id ? state : { ...state, department: action.id }
    case 'escape':
      return state.selected === null && state.hovered === null ? state : { ...state, selected: null, hovered: null }
    case 'pulse': {
      if (action.ids.length === 0) return state
      const ids = new Set(action.ids)
      // a work point that is already pulsing starts over instead of showing two rings
      const kept = state.pulses.filter((p) => !ids.has(p.id))
      return { ...state, pulses: [...kept, ...[...ids].map((id) => ({ id, startedAt: action.now, until: action.now + PULSE_MS }))] }
    }
    case 'expire': {
      const alive = state.pulses.filter((p) => p.until > action.now)
      return alive.length === state.pulses.length ? state : { ...state, pulses: alive }
    }
  }
}
