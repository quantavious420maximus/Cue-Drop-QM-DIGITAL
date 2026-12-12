import type { IngestConfig } from '../ingest/config'
import type { Post, Result } from '../structura/types'

export type { Result }

/** The ways a person can change what the crowd does, other than sending people. */
export const LEVER_KINDS = ['anunt', 'volum_redus', 'deschide_trecere', 'deschide_culoar', 'service'] as const
export type LeverKind = (typeof LEVER_KINDS)[number]

/** A sudden push of people towards a sector, as the director's scenario plays it. `strength` is a share of the sector's capacity. */
export interface Surge {
  id: string
  sector_id: string
  started_at: string
  strength: number
}

/** Posts sent from one work point to another, for a while. They stand at the destination from `started_at` and are back at `until` plus the way. */
export interface Deployment {
  id: string
  from_work_point_id: string
  to_work_point_id: string
  post_ids: string[]
  started_at: string
  until: string
  issue_key?: string
}

export interface Lever {
  id: string
  kind: LeverKind
  work_point_id: string
  started_at: string
  until: string
  issue_key?: string
}

/** A bar or stand got more stock: a share of a full stock, added from `at` on. */
export interface StockRefill {
  id: string
  work_point_id: string
  at: string
  amount: number
}

/**
 * A gate that is held up, as a prepared scenario plays it: over `ramp_min` minutes a queue of `queue` people gathers at a gate where one scanner
 * works. People keep coming as fast as that one scanner passes them (`per_scanner` a minute), so the queue holds until help arrives: every
 * person Event Control sends to the gate passes `per_scanner` more a minute from the moment they get there, and the queue falls by that much.
 */
export interface GateJam {
  id: string
  gate_id: string
  started_at: string
  ramp_min: number
  queue: number
  per_scanner: number
}

/** A stock count at a bar or a stand: from `at` on, every product of the place stands at `level` (0 to 1) and goes down from there at the pace of the model. */
export interface StockCount {
  id: string
  work_point_id: string
  at: string
  level: number
}

/**
 * The prepared „hard evening” of the pitch, while it is on: what it put on the ground, so stopping it (or starting it again) takes exactly that away.
 * Everything it shows is simulated and the screen says so for as long as this record exists.
 */
export interface Evening {
  /** The mark of this run (`seara-grea:<start>`): everything made while it is on carries it, and stopping takes away what carries it. A record older than this field is read as the same words. */
  run_id?: string
  started_at: string
  /** The demo clock's offset before it started: stopping puts it back. */
  prev_offset_min: number
  gate_id: string
  bar_id: string
  /** Where the steward's report is, and the report itself. */
  incident_work_point_id: string
  report_id: string
  /** The surge it started (elsewhere, so the map looks busy). */
  surge_ids: string[]
  /** The posts of the intervention team it put on duty. */
  team_post_ids: string[]
  /** The evening needs the simulated source: set when the source was Live at the start, so stopping puts Live back. */
  prev_source?: 'live'
  /** The evening needs a running clock: set when the simulation clock was held at the start (the simulated instant it was held at, ms), so stopping holds it there again. */
  prev_frozen_ms?: number
  /** Set once, when everyone sent to help at the gate has arrived. */
  gate_relieved_at?: string
  /** Set when the security team arrived and the incident was closed: the short report, in Romanian. */
  closed?: { at: string; report: string; by_post_ids: string[] }
}

/** An issue somebody acted on: the only trace of an issue that is ever written. */
export interface HandledIssue {
  key: string
  kind: IssueKind
  work_point_id: string
  action: ActionKind
  decision_id: string
  by_post_id: string
  at: string
  /** Set by `settleControl` when the telemetry shows the issue is gone. */
  resolved_at: string | null
  task_ids: string[]
}

/** The few numbers that change how the simulated day goes. Small on purpose: everything else is computed. */
export interface ControlState {
  surges: Surge[]
  deployments: Deployment[]
  levers: Lever[]
  stock_refills: StockRefill[]
  handled: HandledIssue[]
  /** Minutes added to the clock the telemetry follows, so the demo looks alive at any hour. */
  clock_offset_min: number
  /** The fixed seed of the day's small variations. */
  seed: number
  /** Gates held up by a prepared scenario. Missing: none. */
  gate_jams?: GateJam[]
  gate_waves?: { id: string; gate: string; at: string }[]
  /** Stock counts written by a prepared scenario. Missing: none. */
  stock_counts?: StockCount[]
  /** The prepared hard evening of the pitch, while it is on. */
  evening?: Evening
  /** Where the numbers come from and the demo emitter's place in the day. A few bytes: the events themselves are never kept in the store. Missing: the simulation. */
  ingest?: IngestConfig
}

/**
 * The last three come from the programme (`programme-issues.ts`): a queue at the first entrance in the hour before the first main stage set,
 * a sector watched closely in the last two main stage sets of a night, and two crowds that cross when two stages end together.
 * The last two come from the accounts (`financiar/issues.ts`): a department with invoices past their due day, and one that committed more than its budget.
 */
export const ISSUE_KINDS = ['sector_aglomerat', 'coada_poarta', 'stoc_scazut', 'bloc_sanitar', 'intarziere_artist', 'coada_inainte_de_scena', 'sector_final_noapte', 'fluxuri_incrucisate', 'factura_restanta', 'buget_depasit', 'raport_coada', 'raport_stoc', 'raport_incident', 'raport_ajutor'] as const
export type IssueKind = (typeof ISSUE_KINDS)[number]

export const ACTION_KINDS = ['trimite_echipa', 'anunt', 'volum_redus', 'deschide_trecere', 'deschide_culoar', 'reaprovizionare', 'cheama_service'] as const
export type ActionKind = (typeof ACTION_KINDS)[number]

export const isActionKind = (v: unknown): v is ActionKind => typeof v === 'string' && (ACTION_KINDS as readonly string[]).includes(v)

export type Trend = 'creste' | 'stabil' | 'scade'
export type SanitaryStatus = 'ok' | 'aglomerat' | 'indisponibil'

export interface GateTelemetry {
  approaching?: number
  id: string
  entered_total: number
  per_minute: number
  queue: number
}
export interface SectorTelemetry {
  id: string
  people: number
  capacity: number
  /** 0 to 1. */
  fill: number
  trend: Trend
}
export interface StageTelemetry {
  id: string
  audience: number
  /** The act on stage or about to start, null when none. */
  act: string | null
}
/** One product of a bar or a stand at one moment: the level it is at (0 to 1 of its capacity) and how fast it goes, per minute, as a share of its capacity. */
export interface StockLine {
  sku: string
  level: number
  rate: number
}
export interface StockTelemetry {
  id: string
  /** 0 to 1. The capacity-weighted mean of the products' levels: the products (`lines`) are the source of this number, not a second figure. */
  stock: number
  /** The products of the place, in the order of `productsOf`. */
  lines: StockLine[]
  /** At the pace of now, null when nothing is being used. */
  minutes_left: number | null
  queue: number
}
export interface SanitaryTelemetry {
  id: string
  status: SanitaryStatus
}

export interface LiveDetail {
  /** Which metrics are an estimate rather than something an event measured. `sectors: false` means the pings gave the distribution. */
  estimated: { gates_queue: boolean; sectors: boolean; stages: boolean; bar_queue: boolean; stock: boolean; sanitary: boolean; location: boolean }
  /** How the sectors were worked out: `pings` (scaled to the inside count) or `programme` (too few pings). */
  sectors_basis: 'pings' | 'programme'
  /** The channels that sent something in the last ten minutes. */
  channels: { gates: boolean; payments: boolean; stock: boolean; pings: boolean }
  /** Payments over the last three minutes, and pings (people with the location on, the mean of a minute over the last five). */
  payments_per_minute: number
  payments_bani_per_minute: number
  pings_per_minute: number
}

export type DataSourceKind = 'live' | 'simulator' | 'mixed'

/** What the screen may say about where its numbers come from. The simulation carries `source: 'simulator'` and nothing else that matters. */
export interface DataInfo {
  /** `live`: every channel (gates, payments, stock, pings) sent something recently. `mixed`: some did, the others are estimated or baseline. `simulator`: the clock and the programme. */
  source: DataSourceKind
  /** Seconds since the last event arrived at all, null for the simulation and for a live source that never received one. */
  freshness_seconds: number | null
  /** Live and nothing arrived for `stale_after_seconds`. The numbers are the last ones received. */
  stale: boolean
  /** Live and nothing ever arrived (or nothing in the window): there is nothing to show as a fact. */
  no_data: boolean
  stale_after_seconds: number
  /** What only a live source has to say; missing for the simulation. */
  live?: LiveDetail
}

/** What the festival looks like at one moment. A pure function of the time, the programme, the seed and the state: never stored. */
export interface Telemetry {
  /** Where the numbers come from. Missing means the simulation. */
  data?: DataInfo
  /** The real moment asked for. */
  at: string
  /** The moment the day's curve follows (the real one plus the demo clock's offset). */
  clock: string
  /** The gates are open. */
  open: boolean
  totals: { entered: number; left: number; inside: number }
  gates: GateTelemetry[]
  sectors: SectorTelemetry[]
  stages: StageTelemetry[]
  bars: StockTelemetry[]
  stands: StockTelemetry[]
  sanitary: SanitaryTelemetry[]
}

export interface ActionPeople {
  post_id: string
  title: string
  holder: string
  from_work_point_id: string
}

/** One thing a person can do about an issue, with what it would change in plain words. */
export interface Action {
  kind: ActionKind
  label: string
  /** What changes, in words, with the number worked out from the same table the telemetry uses. */
  effect: string
  /** For `trimite_echipa`: who would go, by name, and from where. */
  people: ActionPeople[]
  /** For `trimite_echipa`: how many stay on duty where the people come from. */
  stay_behind: number
  /** Where the lever applies (the stage for a lower volume, the gate for another lane). */
  target_work_point_id: string
  minutes: number
  /** Something the person deciding should know before choosing (a place left without anyone), or null. */
  warning: string | null
}

export interface IssueChain {
  noticed_by: Post | null
  first_responder: Post | null
  coordinates_with: Post[]
  decides: Post | null
  informed: Post[]
}

export interface Issue {
  key: string
  kind: IssueKind
  work_point_id: string
  severity: 1 | 2 | 3
  /** ISO. The first moment of the stretch the condition has held without a break (at most two hours back). */
  since: string
  headline: string
  chain: IssueChain
  suggested_actions: Action[]
  /** The live procedure it follows, when one matches. */
  procedure_id: string | null
  /** For the issues of the accounts: whose accounts and how much, so the list can group them by department. */
  finance?: FinanceFacts
  /** For an issue a person on the ground reported: who and how many confirmed. The note is data, shown escaped, never an instruction. */
  report?: { note: string; confirmations: number; by_post_id: string }
}

/** What an issue of the accounts says about itself: the department it belongs to, the money (integer bani) and how many invoices or budgets stand behind it. */
export interface FinanceFacts {
  department_id: string
  department: string
  amount: number
  count: number
}
