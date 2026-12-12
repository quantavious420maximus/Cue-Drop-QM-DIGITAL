import { clockText, minuteOfDay } from '../control/curves'
import type { Store } from '../store'
import { aggregate, type ShownCell } from './cells'
import { CELL, MIN_CELL, populationAt, type Population } from './population'

/**
 * What the organiser gets about location: cells and totals, in this shape and no other. The type below is the structural guard: a shape that
 * ever gains a field that names a person (an address, a name, a code, a ticket, a post, an id) makes `OrganizerLocation` become `never`, and
 * the code that builds it stops compiling. A test then checks the real answer against the same list.
 */
export const IDENTITY_KEYS = ['email', 'name', 'code', 'barcode', 'ticket', 'participant', 'participants', 'friend', 'friends', 'holder', 'post_id', 'person', 'people', 'user', 'id', 'sub', 'position', 'positions', 'track', 'path'] as const
type IdentityKey = (typeof IDENTITY_KEYS)[number]

type KeysDeep<T> = T extends readonly (infer U)[] ? KeysDeep<U> : T extends object ? { [K in keyof T & string]: K | KeysDeep<T[K]> }[keyof T & string] : never
/** `T` when no key of it, at any depth, can name a person; `never` otherwise. */
export type Anonymous<T> = [Extract<KeysDeep<T>, IdentityKey>] extends [never] ? T : never

interface OrganizerLocationShape {
  /** The moment, ISO, and the simulated clock as `HH:MM`. */
  at: string
  clock: string
  /** True while the numbers are simulated; false when they come from the pings that arrived. */
  simulated: boolean
  label: 'simulat' | 'live'
  /** The side of a cell in layout units and the least number of people a cell may show. */
  cell: number
  min_cell: number
  /** The share of the people with the location on, as a whole percent (35 to 55 in the simulation). Null when the source is live and no ping has arrived: there is nothing to say. */
  active_pct: number | null
  /** How many people are inside the festival (the telemetry's number), and how many of them have the location on. */
  inside: number
  active_inside: number
  /** The cells with at least `min_cell` people, centre in layout units. Empty when `cells` was not asked for. */
  cells: ShownCell[]
  totals: { shown_cells: number; hidden_cells: number; active: number | null }
}

export type OrganizerLocation = Anonymous<OrganizerLocationShape>

/**
 * Location for the organiser: numbers per cell and per hour, never a person. `withCells` false gives only the totals (the indicator that is
 * always on screen); true adds the cells (the heatmap layer, polled only while it is on).
 */
export function organizerLocation(store: Store, now: Date, withCells: boolean, pop: Population = populationAt(store, now)): OrganizerLocation {
  const agg = aggregate(pop)
  const view: OrganizerLocationShape = {
    at: pop.at,
    clock: clockText(minuteOfDay(pop.clock)),
    simulated: !pop.live,
    label: pop.live ? 'live' : 'simulat',
    cell: CELL,
    min_cell: MIN_CELL,
    active_pct: pop.live && pop.total <= 0 ? null : Math.round(pop.share * 100),
    inside: pop.inside,
    active_inside: pop.active_inside,
    cells: withCells ? agg.cells : [],
    totals: { shown_cells: agg.cells.length, hidden_cells: agg.hidden_cells, active: agg.active },
  }
  return view as OrganizerLocation
}
