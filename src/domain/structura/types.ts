import type { Result } from '../types'

export type { Result }

/** One of the twelve directions of the event. */
export interface Direction {
  id: string
  /** 1 to 12, as in the document. */
  nr: number
  name: string
  head_title: string
  mandate: string
}

export interface Department {
  id: string
  direction_id: string
  /** The two digits in front of the name in the document, `01` to `84`. */
  code: string
  name: string
  head_title: string
  reports_to: string
  /** A disabled department leaves the people on duty, the map, its own page and the console menu. */
  enabled: boolean
}

export interface SubDepartment {
  id: string
  department_id: string
  name: string
  lead_title: string
  post_a: string
  post_b: string
  /** Where the team is posted: `Central`, `Scenă`, `Sector`, `Poartă`... */
  deployment: string
  units: number
  escalates_when: string
  escalation_target: string
}

export const LEVELS = ['directie_generala', 'director_directie', 'sef_departament', 'sef_echipa', 'executie'] as const
export type Level = (typeof LEVELS)[number]

export const LEVEL_LABEL: Record<Level, string> = {
  directie_generala: 'Direcție generală',
  director_directie: 'Director de direcție',
  sef_departament: 'Șef de departament',
  sef_echipa: 'Șef de echipă',
  executie: 'Execuție',
}

export const SHIFTS = ['A', 'B', 'C', 'birou'] as const
export type Shift = (typeof SHIFTS)[number]

export const SHIFT_LABEL: Record<Shift, string> = {
  A: 'Tura A, 07:00 până la 15:00',
  B: 'Tura B, 15:00 până la 23:00',
  C: 'Tura C, 23:00 până la 07:00',
  birou: 'Birou, 09:00 până la 18:00',
}

/**
 * A place in the structure, not a person. The holder, the substitute, the employer and the shift are invented from the id
 * (`synthetic`): the document leaves them empty on purpose, to be filled with real people at planning time.
 */
export interface Post {
  id: string
  title: string
  /** The post this one answers to. Only the general director has none. */
  boss_id: string | null
  reports_to: string
  direction_id: string
  /** Null for the eleven directors of directions: the document puts them in „Coordonare direcție”, which is no department. */
  department_id: string | null
  /** The team the post belongs to. A department head, a director of a direction or the general director belongs to no team of the 168. */
  subdepartment_id: string | null
  level: Level
  work_point_id: string
  responsibility: string
  reports_when: string
  escalate_situation: string
  escalate_to: string
  holder: string
  /** From the team lead up; execution posts have none. */
  substitute: string | null
  employer: string
  shift: Shift
  synthetic: true
}

export const WORK_POINT_KINDS = ['central', 'scena', 'sector', 'poarta', 'bar', 'stand', 'bloc_sanitar', 'magazin', 'punct_info'] as const
export type WorkPointKind = (typeof WORK_POINT_KINDS)[number]

export const KIND_LABEL: Record<WorkPointKind, string> = {
  central: 'Clădirea de comandă',
  scena: 'Scenă',
  sector: 'Sector',
  poarta: 'Poartă',
  bar: 'Bar',
  stand: 'Stand',
  bloc_sanitar: 'Bloc sanitar',
  magazin: 'Magazin',
  punct_info: 'Punct info',
}

/** A place on our own ground layout: x to the right, z towards the bottom of the top view, both from 0 to 100. */
export interface WorkPoint {
  id: string
  kind: WorkPointKind
  /** The name in the document. It never changes: the posts are tied to it. */
  name: string
  /** What the organiser calls the place. Starts equal to `name`. */
  display_name: string
  x: number
  z: number
  /** For a sector: the zone it covers on the ground, in the same 0 to 100 square. Telemetry, tints and the flat map use this one shape. */
  rect?: { x0: number; z0: number; x1: number; z1: number }
  /** For a stage: the side its front (the LED wall seen from the audience) looks at. */
  facing?: 'n' | 's' | 'e' | 'w' | 'sw'
  /** For a stage: how big it is drawn and how much of the crowd it draws. */
  size?: 'mare' | 'medie' | 'acoperita' | 'platforma'
}

/** One of the eight situations of `decizii_live`: who notices, who acts first, who is told, who decides, what is written down. */
export interface LiveProcedure {
  id: string
  situation: string
  notices: string
  first_responder: string
  coordinates_with: string
  decides: string
  records: string
}

export interface DecisionOption {
  label: string
  consequence: string
}

/**
 * The record of a decision. Never deleted and never edited: a later decision replaces it (`supersedes_id`). The one exception is a decision taken inside a
 * simulation run (`sim_run`) whose effects the end of the run takes away: it leaves the register for the journal, whole, as `decision.withdrawn`.
 */
export interface Decision {
  id: string
  what: string
  where_work_point_id: string
  proposed_by_post_id: string
  based_on: string
  options: DecisionOption[]
  /** Null until somebody decides. */
  decided_by_post_id: string | null
  chosen: string | null
  why: string | null
  informed_post_ids: string[]
  tasks: string[]
  changed: string
  created_at: string
  decided_at: string | null
  /** The decision this one replaces. The old one stays as it was; which decision replaced it is found by looking for this id. */
  supersedes_id: string | null
  /** The live procedure this decision follows, when it follows one. */
  procedure_id: string | null
  /** Where the numbers of Event Control came from at the moment it was taken (proposed, then decided). Records older than this field have none. */
  data_source?: 'simulator' | 'live'
  /** The simulation run it was taken in (the prepared hard evening), when it was taken in one. */
  sim_run?: string
  /** The screen that recorded it, for a decision written by `recordDecision` (`qm`, `evacuare`, `incident`...). */
  origin?: string
}
