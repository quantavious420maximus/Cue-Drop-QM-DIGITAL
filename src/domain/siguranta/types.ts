export const EVACUATION_REASONS = {
  exercitiu: 'Exercițiu',
  incendiu: 'Incendiu sau fum',
  furtuna: 'Furtună puternică',
  securitate: 'Amenințare de securitate',
  aglomeratie: 'Aglomerație periculoasă',
  altul: 'Alt motiv',
} as const
export type EvacuationReason = keyof typeof EVACUATION_REASONS
export const isReason = (v: unknown): v is EvacuationReason => typeof v === 'string' && v in EVACUATION_REASONS

/** One route from the middle of the evacuated area to an exit, along the alleys, as points of the layout square. */
export interface ExitRoute {
  exit_id: string
  exit: string
  path: [number, number][]
  length_m: number
  walk_minutes: number
  /** How many people are sent this way. */
  people: number
  /** Persons per minute the exit lets through (width times the flow of a metre). */
  capacity_per_min: number
  width_m: number
  /** Minutes from the order until the last person of this route is out. */
  clear_minutes: number
}

export interface TeamMove {
  post_id: string
  title: string
  holder: string
  from_id: string
  from: string
  to_id: string
  to: string
  task: string
}

export interface EvacuationPlan {
  zone_id: string
  zone: string
  /** The sectors the plan empties. */
  sector_ids: string[]
  whole_site: boolean
  people: number
  /** Whether the people count is a measurement or comes from the simulation. */
  people_basis: 'simulat' | 'live'
  routes: ExitRoute[]
  /** Exits that carry people, then those only held ready. */
  gates_open: { id: string; name: string; width_m: number; capacity_per_min: number; opens: boolean }[]
  total_capacity_per_min: number
  /** Minutes from the order until the area is clear (reaction included). */
  clear_minutes: number
  reaction_minutes: number
  moves: TeamMove[]
  /** Facts that make the figures uncertain, one sentence each. */
  assumptions: string[]
  note: string
}

export interface PostInstruction {
  post_id: string
  headline: string
  text: string
  to_work_point_id: string | null
}

export interface Evacuation {
  id: string
  zone_id: string
  zone: string
  reason: EvacuationReason
  reason_text: string
  exercise: boolean
  started_at: string
  ended_at: string | null
  started_by: string
  ended_by: string | null
  decision_id: string | null
  end_decision_id: string | null
  announcement_id: string | null
  plan: EvacuationPlan
  /** Dispatch requests the start made, so the end can close them. */
  request_ids: string[]
  /** How many minutes of the plan pass in one real minute: 1 for a real evacuation, more for an exercise run accelerated for a demo (and said so on every screen). */
  time_scale?: number
}

export const STEPS = ['atentie', 'actiune', 'oprire'] as const
export type Step = (typeof STEPS)[number]

export interface DensityThresholds {
  /** Persons per square metre of usable area, per step. */
  atentie: number
  actiune: number
  oprire: number
  edited_by: string | null
  edited_at: string | null
}

export interface SigurantaState {
  evacuations: Evacuation[]
  thresholds: DensityThresholds | null
}

export const EMPTY_SIGURANTA: SigurantaState = Object.freeze({ evacuations: [], thresholds: null }) as SigurantaState
