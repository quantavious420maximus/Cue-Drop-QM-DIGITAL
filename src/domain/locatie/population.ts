import { clamp, clamp01, smoothstep, unit } from '../control/curves'
import { festivalMinute } from '../control/programme'
import { controlClock } from '../control/state'
import { attendanceOf, telemetryAt } from '../control/telemetry'
import type { Telemetry } from '../control/types'
import type { Store } from '../store'
import type { Zone } from '../structura/zones'
import { insidePerimeter, perimeterBounds, perimeterZones } from './perimeter'
import { inPolygon } from '../structura/zone-geometry'
import { parseCell, ZONE_ID } from '../ingest/events'
import { liveFeedOf } from '../ingest/feed'
import { pingRates } from '../ingest/live-trace'

/** The side of a cell of the aggregation, in layout units. */
export const CELL = 4
/** A cell with fewer people than this is never shown, to anybody. */
export const MIN_CELL = 20

/**
 * The share of the people on the ground who have the location on, by the hour: a third and a bit at the opening, more than half towards
 * the middle of the night. `minute` is minutes since the midnight that starts the festival day (360 to 1800). Between 35% and 55%, simulated.
 */
export function activeShare(minute: number): number {
  return clamp(0.35 + 0.2 * Math.exp(-(((minute - 22 * 60) / 200) ** 2)), 0.35, 0.55)
}

/** Where the people with the location on are expected to be, one entry per cell whose centre is inside the perimeter. */
export interface RawCell {
  x: number
  z: number
  /** Expected people with the location on (not rounded). */
  n: number
}

export interface Population {
  /** The moment the picture is of (ISO) and the minute of the festival day the simulated clock is at. */
  at: string
  clock: Date
  minute: number
  /** The share of the people on the ground with the location on, 0.35 to 0.55. */
  share: number
  zones: Zone[]
  /** Every cell with somebody expected in it, hidden or not: the simulation's input, never given out as it is. */
  raw: RawCell[]
  /** Running total of `raw`, for picking a cell by weight. */
  cumulative: number[]
  total: number
  /** The people inside the festival (the telemetry's number) and how many of them have the location on. */
  inside: number
  active_inside: number
  telemetry: Telemetry
  /** True when the cells come from the pings that arrived (the live source); false when they are simulated. */
  live: boolean
}

const cellOf = (v: number): number => Math.floor(v / CELL)
const centre = (i: number): number => i * CELL + CELL / 2

/** The cells whose centre is inside a polygon and inside the perimeter, as `[x, z]` centres. */
function cellsIn(polygon: readonly (readonly [number, number])[], zones: readonly Zone[], bounds: [number, number, number, number]): [number, number][] {
  const out: [number, number][] = []
  for (let ix = cellOf(bounds[0]); ix <= cellOf(bounds[2]); ix++) {
    for (let iz = cellOf(bounds[1]); iz <= cellOf(bounds[3]); iz++) {
      const x = centre(ix)
      const z = centre(iz)
      if (inPolygon(x, z, polygon) && insidePerimeter(zones, x, z)) out.push([x, z])
    }
  }
  return out
}

/**
 * Where the people with the location on are. Everything comes from the telemetry of the same moment: the sectors' people (spread towards
 * the stages that have an act), the people strolling between sectors, the arrivals at the gates (which fill the car parks, the coach stop
 * and the drop-off) and the camping. No point of it is outside the perimeter. Simulated; the share and the camping are demo figures.
 */
export function populationAt(store: Store, now: Date, telemetry: Telemetry = telemetryAt(store, now)): Population {
  const clock = controlClock(store, now)
  const minute = festivalMinute(clock)
  const share = activeShare(minute)
  const zones = perimeterZones(store)
  const bounds = perimeterBounds(zones)
  const byId = (id: string): Zone | undefined => zones.find((z) => z.id === `zona:${id}`)
  const cells = new Map<string, RawCell>()
  const add = (x: number, z: number, n: number): void => {
    if (n <= 0) return
    const key = `${x},${z}`
    const have = cells.get(key)
    if (have) have.n += n
    else cells.set(key, { x, z, n })
  }
  const spread = (centres: [number, number][], people: number, weight: (x: number, z: number) => number = () => 1): void => {
    if (centres.length === 0 || people <= 0) return
    const w = centres.map(([x, z]) => weight(x, z))
    const sum = w.reduce((a, b) => a + b, 0)
    if (sum <= 0) return
    centres.forEach(([x, z], i) => add(x, z, (people * w[i]) / sum))
  }

  const festival = byId('perimetru')
  const box = festival ? cellsIn(festival.polygon, zones, bounds) : []
  // the live source: the pings that arrived are the people with the location on, a mean of a minute over the last five. No share is made up:
  // the share is the pings over the people inside, and with no pings there is none (`share` 0, and the organiser's view says "fără date").
  if (telemetry.data?.live) {
    const rates = pingRates(liveFeedOf(store), now.getTime())
    let onGround = 0
    for (const [ref, rate] of rates) {
      const cell = parseCell(ref)
      if (cell) {
        if (insidePerimeter(zones, cell.x, cell.z)) add(cell.x, cell.z, rate)
        if (festival && inPolygon(cell.x, cell.z, festival.polygon)) onGround += rate
        continue
      }
      const zone = ZONE_ID.exec(ref)
      const outline = zone ? byId(zone[1]) : undefined
      if (outline) spread(cellsIn(outline.polygon, zones, bounds), rate)
    }
    const raw = [...cells.values()].sort((a, b) => a.x - b.x || a.z - b.z)
    const cumulative: number[] = []
    let total = 0
    for (const c of raw) {
      total += c.n
      cumulative.push(total)
    }
    const inside = telemetry.totals.inside
    return { at: now.toISOString(), clock, minute, share: inside > 0 ? clamp01(onGround / inside) : 0, zones, raw, cumulative, total, inside, active_inside: Math.round(Math.min(onGround, inside)), telemetry, live: true }
  }
  const stages = [...store.workPoints.values()].filter((w) => w.kind === 'scena')
  const maxAudience = Math.max(1, ...telemetry.stages.map((s) => s.audience))
  // people hang around stages even between sets, and gather where an act is on: a base pull for every stage plus the audience's
  const pull = (x: number, z: number): number =>
    1 + stages.reduce((n, st) => n + (1.2 + ((telemetry.stages.find((s) => s.id === st.id)?.audience ?? 0) / maxAudience) * 3) * Math.exp(-(((x - st.x) ** 2 + (z - st.z) ** 2) / (2 * 9 * 9))), 0)

  // the sectors: their people, drawn towards the stages with an act
  const sectorRects: { x0: number; z0: number; x1: number; z1: number }[] = []
  let inSectors = 0
  for (const s of telemetry.sectors) {
    const rect = store.workPoints.get(s.id)?.rect
    if (!rect) continue
    sectorRects.push(rect)
    inSectors += s.people
    const centres = box.filter(([x, z]) => x >= rect.x0 && x < rect.x1 && z >= rect.z0 && z < rect.z1)
    spread(centres, s.people * share, pull)
  }
  // the rest of the people inside are on the paths and the grass between the sectors
  const between = box.filter(([x, z]) => !sectorRects.some((r) => x >= r.x0 && x < r.x1 && z >= r.z0 && z < r.z1))
  spread(between, Math.max(0, telemetry.totals.inside - inSectors) * share)

  // outside the fence but inside the perimeter: the arrivals at the gates fill the car parks, the coach stop and the drop-off; the rest of the campers sleep at the camping
  const arrivals = telemetry.gates.reduce((n, g) => n + g.per_minute, 0)
  const attendance = attendanceOf(store, clock)
  const campers = attendance * 0.08 * clamp(1 - telemetry.totals.inside / (attendance * 0.6), 0.15, 1)
  const place = (id: string, people: number): void => {
    const zone = byId(id)
    if (zone) spread(cellsIn(zone.polygon, zones, bounds), people * share)
  }
  place('camping', campers)
  place('parcare-mare', arrivals * 25 * 0.6)
  place('parcare-mica', arrivals * 25 * 0.4)
  place('autobuze', arrivals * 8 * 0.25)
  place('drop-off', arrivals * 5 * 0.15)

  const raw = [...cells.values()].sort((a, b) => a.x - b.x || a.z - b.z)
  const cumulative: number[] = []
  let total = 0
  for (const c of raw) {
    total += c.n
    cumulative.push(total)
  }
  return { at: now.toISOString(), clock, minute, share, zones, raw, cumulative, total, inside: telemetry.totals.inside, active_inside: Math.round(telemetry.totals.inside * share), telemetry, live: false }
}

/** The cell a unit number in [0, 1) falls on when the cells are weighted by the people expected in them. Null when nobody is expected anywhere. */
export function pickCell(pop: Pick<Population, 'raw' | 'cumulative' | 'total'>, r: number): RawCell | null {
  if (pop.total <= 0) return null
  const target = r * pop.total
  let lo = 0
  let hi = pop.cumulative.length - 1
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (pop.cumulative[mid] > target) hi = mid
    else lo = mid + 1
  }
  return pop.raw[lo] ?? null
}

/** How many minutes one slot of a simulated person's day lasts: they stay in one place for a slot, then walk. */
export const SLOT_MINUTES = 10
/** The share of the slots in which a simulated person has gone out through the fence (to the town, to the sea). */
const OUT_SHARE = 0.05

type Slot = { x: number; z: number } | 'out'

function slotOf(pop: Population, key: string, k: number): Slot {
  if (unit(`${key}|out`, k) < OUT_SHARE) return 'out'
  const cell = pickCell(pop, unit(`${key}|cell`, k))
  if (!cell) return 'out'
  const x = cell.x + (unit(`${key}|x`, k) - 0.5) * CELL * 0.8
  const z = cell.z + (unit(`${key}|z`, k) - 0.5) * CELL * 0.8
  // a point that would fall past the fence is moved to the centre of its cell, which is inside by construction
  return insidePerimeter(pop.zones, x, z) ? { x, z } : { x: cell.x, z: cell.z }
}

/**
 * Where a simulated person is at the moment of the population: the same weights as the cells, so a crowd gathers where the heatmap says.
 * It stays in a spot for a slot and walks to the next one in the second half of it. Null when they are outside the perimeter. A pure function of
 * the key and the minute.
 */
export function positionAt(pop: Population, key: string, outside = false): { x: number; z: number } | null {
  if (outside) return null
  const m = pop.minute
  const k = Math.floor(m / SLOT_MINUTES)
  const f = (m - k * SLOT_MINUTES) / SLOT_MINUTES
  const here = slotOf(pop, key, k)
  if (here === 'out') return null
  const next = slotOf(pop, key, k + 1)
  if (next === 'out' || f < 0.5) return here
  const t = smoothstep(0.5, 1, f)
  const x = here.x + (next.x - here.x) * t
  const z = here.z + (next.z - here.z) * t
  if (insidePerimeter(pop.zones, x, z)) return { x, z }
  return clamp01(t) < 0.5 ? here : next
}
