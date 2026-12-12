import { clamp, smoothstep, unit } from '../../../domain/control/curves'
import { hashText, type Ground2 } from '../coords'
import { lengthOf, routeBetween } from '../routes'
import type { ActSpan, CrowdAccess, CrowdAccounting, CrowdInput, CrowdPlace, CrowdPlan, CrowdTask, PoolTask, WalkTask } from './types'
import { fanDepth, PACK, queueLength } from './slots'
import { applyEvacuation } from './evacuate'

/** The numbers of people one figure may stand for: a nice step, so the legend reads „1 siluetă ≈ 5 persoane”. */
export const PER_FIGURE = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 75, 100] as const

/** The smallest step that keeps `total` people within `cap` figures. */
export function perFigureFor(total: number, cap: number): number {
  const need = total / Math.max(1, cap)
  return PER_FIGURE.find((n) => n >= need) ?? PER_FIGURE[PER_FIGURE.length - 1]
}

/** Shares of `values` that add up to `total` whole numbers (largest remainder), so the figures never add up to more or less than the people ask for. */
export function apportion(values: readonly number[], total: number): number[] {
  const sum = values.reduce((a, b) => a + b, 0)
  if (sum <= 0 || total <= 0) return values.map(() => 0)
  const exact = values.map((v) => (v / sum) * total)
  const out = exact.map(Math.floor)
  let left = total - out.reduce((a, b) => a + b, 0)
  const order = exact.map((e, i) => ({ i, r: e - Math.floor(e) })).sort((a, b) => b.r - a.r || a.i - b.i)
  for (const { i } of order) {
    if (left <= 0) break
    out[i]++
    left--
  }
  return out
}

const WALK = { speed: 1.7, gate_minutes: 0.5, arrival_minutes: 2.6, departure_minutes: 3.5 }
const TRANSIT = { share_last: 0.45, share_between: 0.25, peak: 6, ease: 22, window: 30 }
/** The sets of a night end around this long after the last one starts: the crowd goes out in the half hour after the last set. */
const EXIT_RAMP = 45

const dist = (a: Ground2, b: Ground2): number => Math.hypot(a.x - b.x, a.z - b.z)
const forward = (yaw: number): Ground2 => ({ x: Math.sin(yaw), z: Math.cos(yaw) })
const kindOf = (places: readonly CrowdPlace[], kind: string): CrowdPlace[] => places.filter((p) => p.kind === kind)

/** Where the crowd stands in front of a stage: the barrier, and the width it starts with. */
function stageBarrier(p: CrowdPlace): { at: Ground2; f: Ground2; width: number } {
  const f = forward(p.yaw)
  const width = p.main ? 24 : p.size === 'platforma' ? 9 : p.size === 'acoperita' ? 11 : 17
  const start = p.ring + 2.2
  return { at: { x: p.x + f.x * start, z: p.z + f.z * start }, f, width }
}

/** What each stage's act does at a minute: how much it draws (0 to 1) and whether a set is on, from the sets of the day. */
export function energyOf(spans: readonly ActSpan[] | undefined, minute: number): { on: number; just_ended: number | null } {
  let on = 0
  let ended: number | null = null
  for (const a of spans ?? []) {
    if (minute >= a.start_min - 5 && minute <= a.end_min) on = 1
    if (minute > a.end_min && minute <= a.end_min + 25) ended = Math.max(ended ?? -1, a.end_min)
  }
  return { on, just_ended: on === 1 ? null : ended }
}

/** The sets that end on a stage with another stage starting soon after: the crowd walks between the two. */
export function transitEdges(acts: CrowdInput['acts'], minute: number): { from: string; to: string; weight: number }[] {
  const out: { from: string; to: string; weight: number }[] = []
  const lastEnd = (id: string): number => Math.max(...(acts[id] ?? []).map((a) => a.end_min), 0)
  for (const [a, spansA] of Object.entries(acts)) {
    for (const sa of spansA) {
      if (minute < sa.end_min - 1 || minute > sa.end_min + TRANSIT.ease + 4) continue
      for (const [b, spansB] of Object.entries(acts)) {
        if (b === a) continue
        for (const sb of spansB) {
          if (sb.start_min < sa.end_min - 10 || sb.start_min > sa.end_min + TRANSIT.window) continue
          const on = smoothstep(sa.end_min, sa.end_min + TRANSIT.peak, minute) * (1 - smoothstep(sa.end_min + TRANSIT.peak + 4, sa.end_min + TRANSIT.ease, minute))
          if (on <= 0) continue
          const last = sa.end_min >= lastEnd(a)
          out.push({ from: a, to: b, weight: on * (last ? TRANSIT.share_last : TRANSIT.share_between) })
        }
      }
    }
  }
  return out
}

/** The way from one place to another along the alleys, never shorter than two points. */
const way = (input: CrowdInput, from: Ground2, to: Ground2): Ground2[] => {
  const r = routeBetween(input.graph, from, to)
  return r.length >= 2 ? r : [from, to]
}

const accessSplit: Record<CrowdAccess['kind'], number> = { parking: 0.34, bus_stop: 0.16, dropoff: 0.12, station: 0.14, camping: 0.24 }

/**
 * The crowd at one simulated instant, as tasks: who stands where (the crowds in front of the stages, the queues at the gates, the bars,
 * the stands, the toilets) and who walks (arrivals, the lanes through the gates, the sets letting out, strollers on the alleys, the
 * people going home). A pure function of its input: the same telemetry and programme always give the same plan. The people of every
 * task add up to the telemetry's own number inside the ground, within the rounding of one figure per task.
 */
export function planCrowd(rawInput: CrowdInput): CrowdPlan {
  const evac = applyEvacuation(rawInput)
  const input = evac.input
  const { places, minute } = input
  const stages = kindOf(places, 'scena')
  const gates = kindOf(places, 'poarta')
  const idle = !input.open || input.inside <= 0

  // ---- people by task (real people, before they are drawn)
  const pools: Omit<PoolTask, 'figures'>[] = []
  const walks: Omit<WalkTask, 'figures'>[] = []

  // the crowds in front of the stages
  let stagePeople = 0
  for (const s of stages) {
    const t = input.stages.find((x) => x.id === s.id)
    const people = Math.max(0, Math.round(t?.audience ?? 0))
    if (people === 0) continue
    stagePeople += people
    const b = stageBarrier(s)
    const energy = energyOf(input.acts[s.id], minute)
    pools.push({ type: 'pool', id: `stage:${s.id}`, flavour: 'stage', people, x: b.at.x, z: b.at.z, fx: b.f.x, fz: b.f.z, depth: fanDepth(people, b.width), width: b.width, sway: energy.on === 1 ? 1 : 0.25, outside: false })
  }

  // queues at the gates (people who are not in yet) and the lanes through them
  const exitShare = (() => {
    const total = input.gates.reduce((n, g) => n + g.entered_total, 0)
    return gates.map((g) => (total > 0 ? (input.gates.find((x) => x.id === g.id)?.entered_total ?? 0) / total : 1 / Math.max(1, gates.length)))
  })()
  const hub = hubOf(places)
  const tails = new Map<string, Ground2>()
  gates.forEach((g) => {
    const t = input.gates.find((x) => x.id === g.id)
    const queue = Math.max(0, Math.round(t?.queue ?? 0))
    const f = forward(g.yaw)
    const perMinute = Math.max(0, t?.per_minute ?? 0)
    if (queue > 0) {
      const route = gateLine(g, queue)
      tails.set(g.id, route[0])
      walks.push({ type: 'walk', id: `queue:${g.id}`, flavour: 'gate-queue', people: queue, route,
        speed: Math.min(WALK.speed, lengthOf(route) * perMinute / (60 * queue)), pingpong: false, outside: true })
      if (t?.approaching && !input.evacuation) {
        const tail = route[0]
        const origin = [...input.access].sort((a, b) => dist(a, tail) - dist(b, tail))[0]
        const from = origin ? { x: origin.x, z: origin.z } : { x: tail.x - f.x * 18, z: tail.z - f.z * 18 }
        walks.push({ type: 'walk', id: `wave:${g.id}`, flavour: 'arrival', people: t.approaching,
          route: [from, tail], speed: WALK.speed, pingpong: false, outside: true })
      }
    }
    if (perMinute > 0) {
      const route = way(input, { x: g.x - f.x * 1.5, z: g.z - f.z * 1.5 }, hub)
      const minutes = Math.max(WALK.gate_minutes, lengthOf(route) / WALK.speed / 60)
      walks.push({ type: 'walk', id: `gate:${g.id}`, flavour: 'gate', people: perMinute * minutes, route, speed: WALK.speed, pingpong: false, outside: false })
    }
  })

  // the services: queues at bars, stands, toilets, shops and the info points, in front of each (towards the middle of the ground)
  let servicePeople = 0
  for (const p of places) {
    let queue = 0
    if (p.kind === 'bar' || p.kind === 'stand') queue = input.stock.find((s) => s.id === p.id)?.queue ?? 0
    else if (p.kind === 'bloc_sanitar') {
      const st = input.sanitary.find((s) => s.id === p.id)?.status ?? 'ok'
      queue = st === 'indisponibil' ? 0 : Math.round(input.inside * (st === 'aglomerat' ? 0.0011 : 0.00025) * (0.7 + unit(p.id, input.seed)))
    } else if (p.kind === 'magazin' || p.kind === 'punct_info') queue = Math.round(input.inside * 0.0004 * (0.5 + unit(p.id, input.seed + 5)))
    queue = Math.round(Math.max(0, queue))
    if (queue === 0 || idle) continue
    // the queue also has the few who stand at the counter
    const people = queue + Math.round(2 + 3 * unit(p.id, input.seed + 9))
    servicePeople += people
    const f = forward(p.yaw)
    const start = p.kind === 'bloc_sanitar' ? 2.6 : 2.2
    pools.push({ type: 'pool', id: `service:${p.id}`, flavour: 'service-queue', people, x: p.x + f.x * start, z: p.z + f.z * start, fx: f.x, fz: f.z, depth: Math.min(14, Math.max(1.6, queueLength(people) * 0.7)), width: PACK.service_abreast * 0.9, sway: 0.15, outside: false })
  }

  // sets that let out: the crowd walks between the stages along the alleys
  let transitPeople = 0
  const edges = transitEdges(input.acts, minute)
  const stageOf = (id: string) => stages.find((s) => s.id === id)
  const maxTransit = Math.max(0, (input.inside - stagePeople - servicePeople) * 0.5)
  for (const e of edges) {
    const a = stageOf(e.from)
    const b = stageOf(e.to)
    if (!a || !b) continue
    const aud = (input.stages.find((x) => x.id === e.from)?.audience ?? 0) + (input.stages.find((x) => x.id === e.to)?.audience ?? 0)
    // the crowd that just stood in front of one stage, and the one that will stand at the other: part of it is on the move
    const people = Math.round(e.weight * Math.max(aud * 0.5, stagePeople * 0.08))
    if (people <= 0) continue
    const ba = stageBarrier(a)
    const bb = stageBarrier(b)
    const start = { x: ba.at.x + ba.f.x * Math.min(ba.width, 8), z: ba.at.z + ba.f.z * Math.min(ba.width, 8) }
    const end = { x: bb.at.x + bb.f.x * 6, z: bb.at.z + bb.f.z * 6 }
    const take = Math.min(people, maxTransit - transitPeople)
    if (take <= 0) continue
    transitPeople += take
    walks.push({ type: 'walk', id: `transit:${e.from}>${e.to}`, flavour: 'transit', people: take, route: way(input, start, end), speed: WALK.speed, pingpong: false, edge: [e.from, e.to], outside: false })
  }

  // the way out at the end of the night: those still inside walk to the gates
  const lastEnd = Math.max(0, ...Object.values(input.acts).flat().map((a) => a.end_min))
  const leaving = clamp(smoothstep(lastEnd - 20, lastEnd + EXIT_RAMP, minute), 0, 1)
  let exitPeople = 0
  if (!idle && leaving > 0.02) {
    const budget = Math.max(0, input.inside - stagePeople - servicePeople - transitPeople)
    exitPeople = Math.round(budget * 0.22 * leaving)
    const weights = gates.map((g, i) => exitShare[i] + 0.02)
    const total = weights.reduce((a, b) => a + b, 0)
    gates.forEach((g, i) => {
      const people = Math.round((exitPeople * weights[i]) / total)
      if (people <= 0) return
      const f = forward(g.yaw)
      walks.push({ type: 'walk', id: `exit:${g.id}`, flavour: 'exit', people, route: way(input, hub, { x: g.x + f.x * 1.2, z: g.z + f.z * 1.2 }), speed: WALK.speed, pingpong: false, outside: false })
    })
  }

  // an evacuation in force: the people on their way to the exits walk the routes of the plan
  if (evac.walks.length > 0) {
    walks.push(...evac.walks)
    exitPeople += evac.moving
  }

  // those who go home: from the gates out to the car parks, the bus stop, the station and the camping (outside the ground)
  const gatePeople = walks.filter((w) => w.flavour === 'gate').reduce((n, w) => n + w.people, 0)
  const outside = input.access
  if (!idle && input.flow.left_per_minute > 0) {
    gates.forEach((g, gi) => {
      outside.forEach((o) => {
        const people = input.flow.left_per_minute * WALK.departure_minutes * exitShare[gi] * accessSplit[o.kind] * (outside.filter((x) => x.kind === o.kind).length > 1 ? 1 / outside.filter((x) => x.kind === o.kind).length : 1)
        if (people < 0.4) return
        const f = forward(g.yaw)
        walks.push({ type: 'walk', id: `home:${g.id}>${o.id}`, flavour: 'departure', people, route: [{ x: g.x - f.x * 1.2, z: g.z - f.z * 1.2 }, ...way(input, { x: g.x - f.x * 3, z: g.z - f.z * 3 }, { x: o.x, z: o.z }).slice(1)], speed: WALK.speed, pingpong: false, outside: true })
      })
    })
  }
  // the ones who arrive: from where they came to the tail of the queue of the gate they go to
  if (!idle || input.flow.entered_per_minute > 0) {
    gates.forEach((g) => {
      const t = input.gates.find((x) => x.id === g.id)
      const rate = Math.max(t?.per_minute ?? 0, 0)
      if (rate <= 0) return
      const f = forward(g.yaw)
      const q = Math.max(0, Math.round(t?.queue ?? 0))
      const tail = tails.get(g.id) ?? { x: g.x - f.x * (3.2 + queueLength(q)), z: g.z - f.z * (3.2 + queueLength(q)) }
      outside.forEach((o) => {
        const nearest = gates.reduce((best, h) => (dist(h, o) < dist(best, o) ? h : best), gates[0])
        const mine = outside.filter((x) => x.kind === o.kind).length
        // an origin belongs to the gate nearest to it (a fast lane takes a share)
        const toThis = nearest === g || (/fast/i.test(g.id) && dist(nearest, g) < 14) ? 1 : 0
        if (!toThis) return
        const people = rate * WALK.arrival_minutes * accessSplit[o.kind] * (1 / Math.max(1, mine)) * (nearest === g ? 1 : 0.35)
        if (people < 0.4) return
        walks.push({ type: 'walk', id: `arrive:${o.id}>${g.id}`, flavour: 'arrival', people, route: [{ x: o.x + (unit(o.id, 3) - 0.5) * o.r, z: o.z + (unit(o.id, 4) - 0.5) * o.r }, ...way(input, { x: o.x, z: o.z }, tail).slice(1)], speed: WALK.speed, pingpong: false, outside: true })
      })
    })
  }
  // campers: a few of the ones who left rest at the camping, more in the evening
  const campers = Math.round(Math.min(260, input.inside * 0.004 + input.flow.left_per_minute * 0.6 + 40 * smoothstep(12 * 60, 18 * 60, minute)))
  const camp = outside.find((o) => o.kind === 'camping')
  if (camp && campers > 0 && !idle && !(minute < 10 * 60)) pools.push({ type: 'pool', id: `camp:${camp.id}`, flavour: 'camp', people: campers, x: camp.x, z: camp.z, fx: 1, fz: 0, depth: Math.max(4, camp.r * 0.55), width: 0, sway: 0.1, outside: true })

  // strollers: everybody else inside, spread over the sectors by how many people each holds, going back and forth along the alleys
  const insideFixed = stagePeople + servicePeople + transitPeople + gatePeople + exitPeople
  const elsePeople = idle ? 0 : Math.max(0, Math.round(input.inside - insideFixed))
  // about half of them stand or sit in loose groups round the stages, the bars and the food area; the rest walk
  const loiterPeople = Math.round(elsePeople * 0.55)
  const strollPeople = elsePeople - loiterPeople
  const sectorTotal = input.sectors.reduce((n, s) => n + s.people, 0)
  const routesBySector = input.sectorRects.map((r) => ({ id: r.id, routes: strollRoutes(input, r), spots: sectorSpots(input, r) }))
  input.sectors.forEach((s) => {
    const spots = routesBySector.find((r) => r.id === s.id)?.spots ?? []
    if (spots.length === 0 || loiterPeople === 0) return
    const share = sectorTotal > 0 ? s.people / sectorTotal : 1 / Math.max(1, input.sectors.length)
    const wsum = spots.reduce((n, p) => n + p.w, 0)
    spots.forEach((p, k) => {
      const people = Math.round(loiterPeople * share * (p.w / wsum))
      if (people <= 0) return
      const outward = { x: p.at.x - p.centre.x, z: p.at.z - p.centre.z }
      const l = Math.hypot(outward.x, outward.z) || 1
      const r = clamp(Math.sqrt(people / (Math.PI * 3.2)), 1.8, 15)
      pools.push({ type: 'pool', id: `loiter:${s.id}:${k}`, flavour: 'loiter', people, x: p.at.x + (outward.x / l) * r * 0.4, z: p.at.z + (outward.z / l) * r * 0.4, fx: 1, fz: 0, depth: r, width: 0, sway: 0.35, outside: false })
    })
  })
  input.sectors.forEach((s, si) => {
    const mine = routesBySector.find((r) => r.id === s.id)?.routes ?? []
    if (mine.length === 0 || strollPeople === 0) return
    const share = sectorTotal > 0 ? s.people / sectorTotal : 1 / Math.max(1, input.sectors.length)
    const weights = mine.map((r) => r.weight)
    const wsum = weights.reduce((a, b) => a + b, 0)
    mine.forEach((r, ri) => {
      const people = Math.round(strollPeople * share * (weights[ri] / wsum))
      if (people <= 0) return
      walks.push({ type: 'walk', id: `stroll:${s.id}:${ri}`, flavour: 'stroll', people, route: r.route, speed: WALK.speed * (0.8 + 0.3 * unit(`${s.id}${ri}`, input.seed)), pingpong: true, outside: false })
    })
    void si
  })
  // when there are no alleys or sectors at all, everybody else still has to be somewhere
  if (strollPeople > 0 && !walks.some((w) => w.flavour === 'stroll')) {
    const route = way(input, hub, { x: hub.x + 14, z: hub.z + 6 })
    walks.push({ type: 'walk', id: 'stroll:all', flavour: 'stroll', people: strollPeople, route, speed: WALK.speed, pingpong: true, outside: false })
  }

  // ---- figures
  const all = [...pools, ...walks]
  const totalPeople = all.reduce((n, t) => n + t.people, 0)
  const perFigure = perFigureFor(totalPeople, input.cap)
  const figures = apportion(all.map((t) => t.people), Math.round(totalPeople / perFigure))
  const tasks: CrowdTask[] = all.map((t, i) => ({ ...t, figures: figures[i] }) as CrowdTask)

  const sum = (flavour: string): number => tasks.filter((t) => t.flavour === flavour).reduce((n, t) => n + t.people, 0)
  const accounting: CrowdAccounting = {
    stage: sum('stage'),
    gateQueue: sum('gate-queue'),
    serviceQueue: sum('service-queue'),
    camp: sum('camp'),
    loiter: sum('loiter'),
    arrival: sum('arrival'),
    gate: sum('gate'),
    departure: sum('departure'),
    transit: sum('transit'),
    stroll: sum('stroll'),
    exit: sum('exit'),
    insideCounted: tasks.filter((t) => !t.outside).reduce((n, t) => n + t.people, 0),
    inside: input.inside,
  }
  return { perFigure, figures: figures.reduce((a, b) => a + b, 0), tasks, accounting, minute }
}

/** The middle of the food area and the stalls: where the arrivals head for and the strollers meet. */
export function hubOf(places: readonly CrowdPlace[]): Ground2 {
  const stands = places.filter((p) => p.kind === 'stand')
  const pool = stands.length > 0 ? stands : places.filter((p) => p.kind === 'bar')
  if (pool.length === 0) return { x: 0, z: 0 }
  return { x: pool.reduce((n, p) => n + p.x, 0) / pool.length, z: pool.reduce((n, p) => n + p.z, 0) / pool.length - 3 }
}

/** The places in and around a sector's zone where people spend time: the stage barriers, the bars, the stands, the toilets. A bar or a stand draws more than an empty corner. */
function sectorSpots(input: CrowdInput, r: { x0: number; z0: number; x1: number; z1: number }): { at: Ground2; w: number; centre: Ground2 }[] {
  const pad = 6
  const inZone = (p: Ground2): boolean => p.x >= r.x0 - pad && p.x <= r.x1 + pad && p.z >= r.z0 - pad && p.z <= r.z1 + pad
  const centre = { x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 }
  return input.places
    .filter((p) => inZone(p) && p.kind !== 'sector' && p.kind !== 'poarta' && p.kind !== 'central')
    .map((p) => {
      const f = forward(p.yaw)
      const at = p.kind === 'scena' ? stageBarrier(p).at : { x: p.x + f.x * (p.ring * 0.8), z: p.z + f.z * (p.ring * 0.8) }
      return { at, w: p.kind === 'bar' || p.kind === 'stand' ? 1.6 : p.kind === 'scena' ? 1.3 : p.kind === 'bloc_sanitar' ? 0.7 : 1, centre }
    })
}

/** Walks of the people of one sector: between the places in and around its zone, on the alleys. */
function strollRoutes(input: CrowdInput, r: { x0: number; z0: number; x1: number; z1: number }): { route: Ground2[]; weight: number }[] {
  const spots = sectorSpots(input, r)
  const centre = { x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 }
  const out: { route: Ground2[]; weight: number }[] = []
  const used = new Set<string>()
  const push = (a: Ground2, b: Ground2, w: number): void => {
    if (dist(a, b) < 5) return
    const key = `${Math.round(a.x)},${Math.round(a.z)}>${Math.round(b.x)},${Math.round(b.z)}`
    if (used.has(key) || out.length >= 22) return
    used.add(key)
    const route = way(input, a, b)
    out.push({ route, weight: w * (0.6 + Math.min(2, lengthOf(route) / 40)) })
  }
  spots.forEach((s, i) => {
    const nearest = spots
      .map((o, j) => ({ o, j, d: dist(s.at, o.at) }))
      .filter((x) => x.j !== i)
      .sort((a, b) => a.d - b.d)
      .slice(0, 2)
    for (const n of nearest) push(s.at, n.o.at, (s.w + n.o.w) / 2)
    push(s.at, centre, s.w * 0.8)
  })
  if (out.length === 0) push({ x: centre.x - 8, z: centre.z }, { x: centre.x + 8, z: centre.z + 4 }, 1)
  return out
}

export const taskKey = (t: CrowdTask): number => hashText(t.id)

/** A folded approach outside the entrance, travelled from tail to scanner. */
export function gateLine(g: CrowdPlace, people: number): Ground2[] {
  const f = forward(g.yaw)
  const point = (depth: number, side: number) => ({
    x: g.x - f.x * depth + f.z * side,
    z: g.z - f.z * depth - f.x * side,
  })
  // Fast Lane sits next to the railway and the main entrance. The approach
  // bends south along the inside of the rail corridor instead of crossing it.
  if (g.id === 'poarta-2' && g.x < -45 && g.z < -45) {
    const path = [point(1.3, 0), { x: g.x - 4, z: g.z - 1.7 }, { x: g.x - 7, z: g.z - 0.7 },
      { x: g.x - 8, z: g.z + 1 }, { x: g.x - 8, z: g.z + 25 }]
    let left = clamp(people * 0.09, 1, 31)
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i]
      const d = dist(a, b)
      if (left <= d) {
        path[i] = { x: a.x + (b.x - a.x) * left / d, z: a.z + (b.z - a.z) * left / d }
        return path.slice(0, i + 1).reverse()
      }
      left -= d
    }
    return path.reverse()
  }
  let remaining = clamp(people * 0.14, 2, 55)
  const route = [point(1.5, 0)]
  for (let lane = 0; remaining > 0; lane++) {
    const length = Math.min(12, remaining)
    const depth = lane % 2 ? 13.5 - length : 1.5 + length
    route.push(point(depth, lane * 2.4))
    remaining -= length
    if (remaining > 0) route.push(point(depth, (lane + 1) * 2.4))
  }
  return route.reverse()
}
