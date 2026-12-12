import type { Store } from '../store'
import { aggregateLevel, productsOf, startLevel, type ProductDef } from '../financiar/stock-profile'
import { clamp, clamp01, clockText, minuteOfDay, normalCdf, smoothstep, unit, wobble } from './curves'
import { deploymentShare, gateCapacityFactor, jamReading, leverShare, EFFECTS, surgeShare, type JamReading } from './effects'
import { gateWaves } from './gate-wave'
import { travelMs } from './deployments'
import { capacityOf, nearestStage, pointsOfKind, sectorOf, weightsOver } from './ground'
import { festivalMinute, programmeActs, programmeDayFor, setWeight, type ProgrammeAct } from './programme'
import { controlClock, controlState } from './state'
import { dataSourceOf } from '../ingest/config'
import { liveFeedOf } from '../ingest/feed'
import { liveTrace } from '../ingest/live-trace'
import type { ControlState, GateTelemetry, SanitaryStatus, SectorTelemetry, StageTelemetry, StockTelemetry, Telemetry, Trend } from './types'

/** The simulated day, in minutes since midnight of the day it started on. Invented, like everything on this screen. */
export const DAY = {
  /** The gates open (demo gate hours: the real ones are not published). */
  open: 14 * 60,
  /** Nobody is let in after this (02:00). */
  last_entry: 26 * 60,
  /** The ground is empty again: the festival day ends at 06:00. */
  closed: 30 * 60,
  /** Where the arrivals peak and how spread out they are. */
  peak: 17 * 60 + 20,
  spread: 80,
  /** How many people the busiest day is meant to bring in; the other days scale with how many sets their programme has. */
  attendance: 82_000,
} as const

/** What the programme does to the crowd, in minutes and shares. */
export const PROGRAMME = {
  /** The crowd gathers over this long before a set, and drains over `fall` after it. */
  rise: 30,
  fall: 20,
  /** The share of a quiet day's attendance, before the sets of the day are counted. */
  attendance_floor: 0.35,
  /** When a set ends and another stage starts within `window` minutes, this share of the smaller of the two crowds is on the move. */
  transit: { window: 30, share_last: 0.45, share_between: 0.25, start: 0, peak: 6, ease: 22 },
} as const

/** Minutes between two steps of the pass that builds the day. */
export const STEP = 2
/** How far back the trace goes (the issues find their start in it). */
export const TRACE_MINUTES = 120

export const SECTOR_SHARE = 0.82

const STAGE_SHARE: Record<string, number> = { 'scena-1': 0.16, 'scena-2': 0.07, 'scena-3': 0.13, 'scena-4': 0.04, 'scena-5': 0.025, 'scena-6': 0.025 }
const STAGE_CAPACITY: Record<string, number> = { 'scena-1': 34_000, 'scena-2': 14_000, 'scena-3': 26_000, 'scena-4': 6_000, 'scena-5': 3_000, 'scena-6': 3_000 }
const GATE_SHARE = [0.38, 0.26, 0.26, 0.1]
export const GATE_PER_MINUTE = [120, 100, 100, 60]
const SECTOR_CAPACITY = 24_000

/** What a bar, a stand or a sanitary block can serve; the pressure on them comes from the crowd nearest to them. */
export const SERVICE = {
  bar: { use: 1.5e-7, queue_per_person: 0.02, queue_free: 60 },
  stand: { use: 1.1e-7, queue_per_person: 0.015, queue_free: 55 },
  sanitary: { capacity: 11_000 },
  /** Blocks that are out of order for a stretch every day, whatever the seed: `from` in minutes since midnight. */
  outages: [{ id: 'bloc-sanitar-5', from: 21 * 60 + 15, minutes: 30 }],
} as const

const MS = 60_000

export interface Act {
  stage_id: string
  name: string
  start: number
  end: number
  /** From the place in the running order (the main stage), never from an invented figure. */
  weight: number
  /** The last set of its stage that night: when it ends the crowd goes. */
  last: boolean
}

/** The acts of the programme day the clock falls in, as minutes since the midnight that starts it (01:20 is 1520). Outside the five days one of them is replayed. */
export function actsOfDay(store: Store, ctl: Date): Act[] {
  const { day } = programmeDayFor(ctl)
  return programmeActs(store)
    .filter((a) => a.day === day)
    .map((a: ProgrammeAct) => ({ stage_id: a.stage_id, name: a.artist, start: a.start_min, end: a.end_min, weight: setWeight(a), last: a.position === a.of - 1 }))
    .sort((x, y) => x.start - y.start)
}

/** The day's attendance: a quiet day (few sets) brings fewer people than the busiest one. Only the count of sets of the programme is used. */
export function attendanceOf(store: Store, ctl: Date): number {
  const { day } = programmeDayFor(ctl)
  const per = new Map<string, number>()
  for (const a of programmeActs(store)) per.set(a.day, (per.get(a.day) ?? 0) + 1)
  const max = Math.max(1, ...per.values())
  const today = per.get(day) ?? 0
  return Math.round(DAY.attendance * (today === 0 ? 1 : PROGRAMME.attendance_floor + (1 - PROGRAMME.attendance_floor) * (today / max)))
}

/** How much a stage draws at minute `u`, from 0 to its set's weight: climbs over the 30 minutes before a set, full during it, empties over the 20 after. */
export function attraction(acts: readonly Act[], stageId: string, u: number): number {
  let best = 0
  for (const a of acts) {
    if (a.stage_id !== stageId) continue
    const rise = smoothstep(a.start - PROGRAMME.rise, a.start, u)
    const fall = 1 - smoothstep(a.end, a.end + PROGRAMME.fall, u)
    best = Math.max(best, Math.min(rise, fall) * a.weight)
  }
  return best
}

/**
 * People on the move from one stage to another at minute `u`: when a set ends and another stage has one starting within half an hour,
 * part of the smaller of the two crowds walks between them. Returns, for each pair, how many and which stages.
 */
export function transits(acts: readonly Act[], stageCrowd: (stageId: string, weight: number) => number, u: number): { from: string; to: string; people: number }[] {
  const out: { from: string; to: string; people: number }[] = []
  const T = PROGRAMME.transit
  for (const a of acts) {
    if (u < a.end + T.start - 1 || u > a.end + T.ease + 4) continue
    for (const b of acts) {
      if (b.stage_id === a.stage_id || b.start < a.end - 10 || b.start > a.end + T.window) continue
      const on = smoothstep(a.end, a.end + T.peak, u) * (1 - smoothstep(a.end + T.peak + 4, a.end + T.ease, u))
      if (on <= 0) continue
      const people = (a.last ? T.share_last : T.share_between) * Math.min(stageCrowd(a.stage_id, a.weight), stageCrowd(b.stage_id, b.weight)) * on
      if (people > 0) out.push({ from: a.stage_id, to: b.stage_id, people })
    }
  }
  return out
}

const lastActEnd = (acts: readonly Act[]): number => acts.reduce((m, a) => Math.max(m, a.end), 24 * 60)

/** Minutes since the midnight that starts the festival day (360 to 1800): the day turns at 06:00. */
const dayMinute = (ctl: Date): number => festivalMinute(ctl)

/** The arrivals of one minute, as people. */
function arrivalsPerMinute(u: number, seed: number, attendance: number): number {
  if (u < DAY.open || u > DAY.last_entry) return 0
  const z = (x: number) => normalCdf((x - DAY.peak) / DAY.spread)
  const norm = z(DAY.last_entry) - z(DAY.open)
  return ((attendance * (z(u + 0.5) - z(u - 0.5))) / norm) * (1 + 0.04 * wobble('sosiri', seed, u))
}

/** Share of the people who came that have left by minute `u`: a few early, most after the last act. */
const leftShare = (u: number, lastEnd: number): number => 0.1 * smoothstep(15 * 60, 25 * 60, u) + 0.88 * smoothstep(lastEnd - 10, Math.min(lastEnd + 80, DAY.closed), u)

const trendOf = (now: number, before: number): Trend => (now - before > 0.02 ? 'creste' : now - before < -0.02 ? 'scade' : 'stabil')

export interface Ground {
  sectors: ReturnType<typeof pointsOfKind>
  stages: ReturnType<typeof pointsOfKind>
  gates: ReturnType<typeof pointsOfKind>
  bars: ReturnType<typeof pointsOfKind>
  stands: ReturnType<typeof pointsOfKind>
  blocks: ReturnType<typeof pointsOfKind>
  /** For each stage, the weight of every sector. */
  stageToSector: number[][]
  /** For each sector, how its people divide among the stages (adds up to 1): the audience of a stage is what its sectors give it. */
  sectorToStage: number[][]
  /** For each sector, the weight of every bar, stand and block. */
  sectorToBar: number[][]
  sectorToStand: number[][]
  sectorToBlock: number[][]
  capacity: number[]
  nearestStageOfSector: (string | null)[]
}

export function groundOf(store: Store, seed: number): Ground {
  const sectors = pointsOfKind(store, 'sector')
  const stages = pointsOfKind(store, 'scena')
  const bars = pointsOfKind(store, 'bar')
  const stands = pointsOfKind(store, 'stand')
  const blocks = pointsOfKind(store, 'bloc_sanitar')
  const capacity = sectors.map((s) => Math.round((capacityOf(s, SECTOR_CAPACITY) * (0.97 + 0.06 * unit(s.id, seed))) / 100) * 100)
  return {
    sectors,
    stages,
    gates: pointsOfKind(store, 'poarta'),
    bars,
    stands,
    blocks,
    stageToSector: stages.map((st) => weightsOver(st, sectors, 250)),
    sectorToStage: sectors.map((s) => weightsOver(s, stages, 250)),
    sectorToBar: sectors.map((s) => weightsOver(s, bars)),
    sectorToStand: sectors.map((s) => weightsOver(s, stands)),
    sectorToBlock: sectors.map((s) => weightsOver(s, blocks)),
    capacity,
    nearestStageOfSector: sectors.map((s) => nearestStage(store, s.id)?.id ?? null),
  }
}

/** The change of fill (as a share of capacity, plus for more people) the modifiers cause in each sector at a real moment. */
function deltas(store: Store, g: Ground, state: ControlState, atMs: number): number[] {
  const out = g.sectors.map(() => 0)
  const at = (id: string): number => g.sectors.findIndex((s) => s.id === id)
  for (const s of state.surges) {
    const i = at(s.sector_id)
    if (i >= 0) out[i] += surgeShare(s, atMs)
  }
  for (const d of state.deployments) {
    const i = at(sectorOf(store, d.to_work_point_id)?.id ?? '')
    if (i >= 0) out[i] -= deploymentShare(d, atMs)
  }
  for (const l of state.levers) {
    const share = leverShare(l, atMs)
    if (share === 0) continue
    if (l.kind === 'volum_redus') g.sectors.forEach((_, i) => { if (g.nearestStageOfSector[i] === l.work_point_id) out[i] -= share })
    else if (store.workPoints.get(l.work_point_id)?.kind === 'sector') {
      const i = at(l.work_point_id)
      if (i >= 0) out[i] -= share
    }
  }
  return out
}

export interface Distribution {
  people: number[]
  audience: number[]
}

/** Where the people inside are at minute `u`: before an act they gather at its stage, after it they drain. The modifiers then move people between sectors. */
export function distribute(store: Store, g: Ground, acts: readonly Act[], state: ControlState, inside: number, u: number, atMs: number): Distribution {
  const crowd = (stageId: string, weight: number): number => weight * Math.min(STAGE_CAPACITY[stageId] ?? 6_000, (STAGE_SHARE[stageId] ?? 0.06) * inside)
  const pull = g.stages.map((st) => attraction(acts, st.id, u) * Math.min(STAGE_CAPACITY[st.id] ?? 6_000, (STAGE_SHARE[st.id] ?? 0.06) * inside))
  const total = pull.reduce((a, b) => a + b, 0)
  const scale = total > SECTOR_SHARE * inside && total > 0 ? (SECTOR_SHARE * inside) / total : 1
  // what draws people to a stage (the act); the audience reported is read back from the sectors below, so both stay on one scale
  const audience = pull.map((a) => a * scale)
  const capSum = g.capacity.reduce((a, b) => a + b, 0)
  const free = Math.max(0, SECTOR_SHARE * inside - audience.reduce((a, b) => a + b, 0))
  // people walking from the stage that emptied to the one about to start are taken from the ones strolling about, so the total stays whole
  const moves = transits(acts, crowd, u)
  const moving = moves.reduce((n, m) => n + m.people, 0)
  const keep = moving > free && moving > 0 ? free / moving : 1
  const wander = free - moving * keep
  const index = (id: string): number => g.stages.findIndex((s) => s.id === id)
  const base = g.sectors.map((_, i) => (wander * g.capacity[i]) / capSum + audience.reduce((n, a, s) => n + a * g.stageToSector[s][i], 0))
  for (const m of moves) {
    const from = index(m.from)
    const to = index(m.to)
    if (from < 0 || to < 0) continue
    // the crowd on the move is between the two stages: the sectors both of them reach
    base.forEach((_, i) => {
      base[i] += m.people * keep * ((g.stageToSector[from][i] + g.stageToSector[to][i]) / 2)
    })
  }
  const d = deltas(store, g, state, atMs)
  const moved = base.map((p, i) => p + d[i] * g.capacity[i])
  const net = d.reduce((n, x, i) => n + x * g.capacity[i], 0)
  if (Math.abs(net) > 1e-9) {
    const calm = base.map((p, i) => (d[i] === 0 ? p : 0))
    const calmSum = calm.reduce((a, b) => a + b, 0)
    if (calmSum > 0) calm.forEach((p, i) => { moved[i] -= (net * p) / calmSum })
  }
  const people = moved.map((p, i) => clamp(p * (1 + 0.012 * wobble(g.sectors[i].id, state.seed, u)), 0, g.capacity[i]))
  // the audience of a stage is the part of the sectors' people that its act drew (not the ones strolling about), after the modifiers moved them:
  // so a stage with nobody playing has none, and the stages never add up to more than the sectors hold
  const kept = people.map((p, i) => (base[i] > 1e-9 ? p / base[i] : 0))
  const heard = g.stages.map((_, st) => audience[st] * g.stageToSector[st].reduce((n, w, i) => n + w * kept[i], 0))
  return { people, audience: heard }
}

const outageOf = (id: string, u: number, state: ControlState, atMs: number, dayKey: number): boolean => {
  let from: number | null = null
  let minutes = 0
  const fixed = SERVICE.outages.find((o) => o.id === id)
  if (fixed) {
    from = fixed.from
    minutes = fixed.minutes
  } else if (unit(id, state.seed + dayKey) < 0.12) {
    from = 17 * 60 + unit(id, state.seed + dayKey + 1) * 600
    minutes = 20
  }
  if (from === null || u < from || u >= from + minutes) return false
  // somebody called the service: after its minutes the block works again
  const serviced = state.levers.some((l) => l.kind === 'service' && l.work_point_id === id && atMs >= Date.parse(l.started_at) + EFFECTS.service.fixed_minutes * MS)
  return !serviced
}

interface Raw {
  u: number
  atMs: number
  gates: GateTelemetry[]
  entered: number
  left: number
  inside: number
  people: number[]
  audience: number[]
  bars: StockTelemetry[]
  stands: StockTelemetry[]
  sanitary: { id: string; status: SanitaryStatus }[]
  acts: Act[]
}

/**
 * The numbers of the screen at `now`, from the source the organiser chose: the simulation (the default) or the events that arrived
 * (`ingest/live-trace`). Both give the same shape, so everything that reads telemetry (the view, the map, the issues, QM, the heat field)
 * reads it from here and has no second path. The live source needs its feed loaded first (`loadLiveFeed`, done by `withStore` and `readStore`).
 */
export function telemetryTrace(store: Store, now: Date): Telemetry[] {
  return dataSourceOf(store) === 'live' ? liveTrace(store, now, liveFeedOf(store)) : simulatedTrace(store, now)
}

/**
 * The simulated day, built in one pass from the opening to `now` in steps of two minutes (the last one is exactly `now`). The queues at the
 * gates and the stock at the bars are integrals, so they come out of the pass instead of out of a stored number.
 * Returns the last `keepMinutes` (default `TRACE_MINUTES`) of steps, oldest first; the newest is the state at `now`.
 */
export function simulatedTrace(store: Store, now: Date, keepMinutes: number = TRACE_MINUTES): Telemetry[] {
  const state = controlState(store)
  const ctl = controlClock(store, now)
  const uNow = dayMinute(ctl)
  const g = groundOf(store, state.seed)
  const acts = actsOfDay(store, ctl)
  const nowMs = now.getTime()
  const realOf = (u: number): number => nowMs - (uNow - u) * MS
  const clockOf = (u: number): string => new Date(ctl.getTime() - (uNow - u) * MS).toISOString()
  const dayKey = Math.floor((ctl.getTime() - 6 * 60 * MS) / (24 * 60 * MS))
  const attendance = attendanceOf(store, ctl)

  const closed = uNow < DAY.open
  const lastEnd = lastActEnd(acts)
  const gateShare = g.gates.map((_, i) => GATE_SHARE[i] ?? 1 / g.gates.length)
  const gatePerMinute = g.gates.map((_, i) => GATE_PER_MINUTE[i] ?? 80)
  const backlog = g.gates.map(() => 0)
  const gateEntered = g.gates.map(() => 0)
  // the stock is kept per product; the level a place shows is worked out from its products at every step
  const barProducts = g.bars.map((b) => productsOf(b.id, 'bar', state.seed))
  const standProducts = g.stands.map((b) => productsOf(b.id, 'stand', state.seed))
  const barStock = g.bars.map((b, j) => barProducts[j].map(() => startLevel(b.id, state.seed)))
  const standStock = g.stands.map((b, j) => standProducts[j].map(() => startLevel(b.id, state.seed + 3)))
  const barUse = g.bars.map((b) => SERVICE.bar.use * (0.8 + 0.5 * unit(b.id, state.seed + 11)))
  const standUse = g.stands.map((b) => SERVICE.stand.use * (0.8 + 0.5 * unit(b.id, state.seed + 13)))
  const moves = [...store.stockMoves.values()]
  // a gate held up by a prepared scenario: the people sent there scan from the moment they arrive until their stay ends
  const jams = (state.gate_jams ?? []).map((jam) => ({
    jam,
    helpers: state.deployments.filter((d) => d.to_work_point_id === jam.gate_id).flatMap((d) => d.post_ids.map(() => ({ from: Date.parse(d.started_at) + travelMs(store, d.from_work_point_id, d.to_work_point_id), until: Date.parse(d.until) }))),
  }))
  const jamAt = (gateId: string, atMs: number): (JamReading & { minutes: number }) | null => {
    const j = jams.find((x) => x.jam.gate_id === gateId)
    const r = j ? jamReading(j.jam, j.helpers, atMs) : null
    return j && r ? { ...r, minutes: (atMs - Date.parse(j.jam.started_at)) / MS } : null
  }
  const waves = gateWaves(store, state, realOf(DAY.open))
  const counts = state.stock_counts ?? []

  const raws: Raw[] = []
  const times: number[] = []
  if (!closed) {
    for (let k = 0; DAY.open + k * STEP <= uNow + 1e-9; k++) times.push(DAY.open + k * STEP)
    if (uNow - times[times.length - 1] > 1e-6) times.push(uNow)
  } else {
    times.push(uNow)
  }

  let prev = times[0]
  times.forEach((u, idx) => {
    const atMs = realOf(u)
    const dt = idx === 0 ? 0 : u - prev
    const prevMs = realOf(prev)
    prev = u
    const lines = waves.map((wave) => ({ gate: wave.gate, ...wave.read(atMs) }))
    const waiting = (id: string) => lines.reduce((n, line) => n + (line.gate === id ? line.queue : 0), 0)
    const inbound = (id: string) => {
      const approaching = Math.round(lines.reduce((n, line) => n + (line.gate === id ? line.approaching : 0), 0))
      return approaching ? { approaching } : {}
    }
    if (closed) {
      const empty = emptyRaw(g, u, atMs, acts, barStock, standStock, barProducts, standProducts)
      empty.gates = empty.gates.map((gate) => ({ ...gate, ...inbound(gate.id), queue: Math.round(waiting(gate.id)) }))
      raws.push(empty)
      return
    }
    const perMinute: number[] = g.gates.map(() => 0)
    if (dt > 0) {
      const rate = arrivalsPerMinute(u - dt / 2, state.seed, attendance)
      g.gates.forEach((gate, i) => {
        const wanted = backlog[i] + gateShare[i] * rate * dt
        const room = gatePerMinute[i] * gateCapacityFactor(state.levers, gate.id, atMs) * dt
        const admitted = Math.min(wanted, room)
        backlog[i] = wanted - admitted
        // the people a held-up gate passes come in as well, at the pace of the scanners that work there
        const jam = jamAt(gate.id, atMs)
        const through = jam ? jam.per_minute * Math.min(dt, jam.minutes) : 0
        gateEntered[i] += admitted + through
        perMinute[i] = (admitted + through) / dt
      })
    }
    for (const [j, line] of lines.entries()) {
      const index = g.gates.findIndex((g) => g.id === line.gate)
      if (index < 0) continue
      gateEntered[index] += line.admitted - waves[j].read(prevMs).admitted
      perMinute[index] += line.rate
    }
    const entered = gateEntered.reduce((a, b) => a + b, 0)
    const left = Math.min(entered * 0.995, entered * leftShare(u, lastEnd))
    const inside = Math.max(0, entered - left)
    const d = distribute(store, g, acts, state, inside, u, atMs)

    const serve = (weights: number[][], index: number): number => d.people.reduce((n, p, i) => n + p * weights[i][index], 0)
    const stock = (list: typeof g.bars, products: ProductDef[][], levels: number[][], use: number[], weights: number[][], table: { queue_per_person: number; queue_free: number }): StockTelemetry[] =>
      list.map((point, j) => {
        const served = serve(weights, j)
        const rate = use[j] * served
        if (dt > 0) {
          const refilled = state.stock_refills.filter((r) => r.work_point_id === point.id && Date.parse(r.at) > prevMs && Date.parse(r.at) <= atMs).reduce((n, r) => n + r.amount, 0)
          const arrived = moves.filter((m) => m.work_point_id === point.id && Date.parse(m.at) > prevMs && Date.parse(m.at) <= atMs)
          // a stock count of this step: every product stands at the counted level from that moment, and goes down from there for the rest of the step
          const counted = counts.filter((c) => c.work_point_id === point.id && Date.parse(c.at) > prevMs && Date.parse(c.at) <= atMs).sort((a, b) => a.at.localeCompare(b.at)).pop()
          const after = counted ? (atMs - Date.parse(counted.at)) / MS : dt
          products[j].forEach((p, k) => {
            const units = arrived.filter((m) => m.sku === p.sku).reduce((n, m) => n + m.qty, 0)
            levels[j][k] = clamp01((counted ? counted.level : levels[j][k]) - rate * p.pace * after + refilled + units / p.capacity)
          })
        }
        const level = aggregateLevel(products[j], levels[j])
        return {
          id: point.id,
          stock: level,
          lines: products[j].map((p, k) => ({ sku: p.sku, level: levels[j][k], rate: rate * p.pace })),
          minutes_left: rate > 1e-9 && level > 0 ? Math.min(999, Math.round(level / rate)) : level > 0 ? null : 0,
          queue: Math.max(0, Math.round(served * table.queue_per_person - table.queue_free)),
        }
      })

    raws.push({
      u,
      atMs,
      gates: g.gates.map((gate, i) => ({ id: gate.id, ...inbound(gate.id), entered_total: Math.round(gateEntered[i]), per_minute: Math.round(perMinute[i]), queue: Math.round(backlog[i] + waiting(gate.id) + (jamAt(gate.id, atMs)?.queue ?? 0)) })),
      entered,
      left,
      inside,
      people: d.people,
      audience: d.audience,
      bars: stock(g.bars, barProducts, barStock, barUse, g.sectorToBar, SERVICE.bar),
      stands: stock(g.stands, standProducts, standStock, standUse, g.sectorToStand, SERVICE.stand),
      sanitary: g.blocks.map((b, j) => ({
        id: b.id,
        status: outageOf(b.id, u, state, atMs, dayKey) ? 'indisponibil' : serve(g.sectorToBlock, j) / SERVICE.sanitary.capacity > 1 ? 'aglomerat' : 'ok',
      })),
      acts,
    })
  })

  const keepFrom = uNow - keepMinutes
  const kept = raws.filter((r) => r.u >= keepFrom - 1e-9 || r === raws[raws.length - 1])
  const fills = raws.map((r) => r.people.map((p, i) => p / g.capacity[i]))
  const offset = raws.length - kept.length
  return kept.map((r, k) => {
    const at = offset + k
    const earlier = fills[Math.max(0, at - 3)]
    const sectors: SectorTelemetry[] = g.sectors.map((s, i) => {
      const fill = clamp01(fills[at][i])
      return { id: s.id, people: Math.round(r.people[i]), capacity: g.capacity[i], fill, trend: at < 3 ? 'stabil' : trendOf(fill, earlier[i]) }
    })
    const stages: StageTelemetry[] = g.stages.map((s, i) => ({
      id: s.id,
      audience: Math.round(r.audience[i] ?? 0),
      act: r.acts.find((a) => a.stage_id === s.id && r.u >= a.start - PROGRAMME.rise && r.u <= a.end + PROGRAMME.fall)?.name ?? null,
    }))
    return {
      at: new Date(r.atMs).toISOString(),
      clock: clockOf(r.u),
      open: !closed && r.u <= DAY.last_entry + 240,
      totals: { entered: Math.round(r.entered), left: Math.round(r.left), inside: Math.round(r.inside) },
      gates: r.gates,
      sectors,
      stages,
      bars: r.bars,
      stands: r.stands,
      sanitary: r.sanitary,
    }
  })
}

function emptyRaw(g: Ground, u: number, atMs: number, acts: Act[], bars: number[][], stands: number[][], barProducts: ProductDef[][], standProducts: ProductDef[][]): Raw {
  return {
    u,
    atMs,
    gates: g.gates.map((gate) => ({ id: gate.id, entered_total: 0, per_minute: 0, queue: 0 })),
    entered: 0,
    left: 0,
    inside: 0,
    people: g.sectors.map(() => 0),
    audience: g.stages.map(() => 0),
    bars: g.bars.map((b, j) => ({ id: b.id, stock: aggregateLevel(barProducts[j], bars[j]), lines: barProducts[j].map((p, k) => ({ sku: p.sku, level: bars[j][k], rate: 0 })), minutes_left: null, queue: 0 })),
    stands: g.stands.map((b, j) => ({ id: b.id, stock: aggregateLevel(standProducts[j], stands[j]), lines: standProducts[j].map((p, k) => ({ sku: p.sku, level: stands[j][k], rate: 0 })), minutes_left: null, queue: 0 })),
    sanitary: g.blocks.map((b) => ({ id: b.id, status: 'ok' as const })),
    acts,
  }
}

/**
 * How the festival looks at `now`: a function of the time, the programme, the fixed seed and the small state of modifiers.
 * It reads the store and never writes it, so a poll can call it as often as it likes.
 */
export function telemetryAt(store: Store, now: Date): Telemetry {
  const trace = telemetryTrace(store, now)
  return trace[trace.length - 1]
}

/** The `HH:MM` of the clock the telemetry follows, for the screen. */
export const clockLabel = (t: Telemetry): string => clockText(minuteOfDay(new Date(t.clock)))
