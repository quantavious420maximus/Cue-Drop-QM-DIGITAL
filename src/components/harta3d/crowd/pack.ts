import { smoothstep } from '../../../domain/control/curves'
import { hashText } from '../coords'
import { lengthOf } from '../routes'
import { ACCENTS, CLOTHES, linear, SKIN } from './look'
import { slotOf, ticket, ticket2 } from './slots'
import type { CrowdPlan, CrowdTask, PoolTask, WalkTask } from './types'

/** Points on each route in the texture the vertex shader reads, spaced evenly in time. */
export const ROUTE_K = 48
/** The most figures a plan may ever hold: the size of the buffers. */
export const MAX_FIGURES = 30_000

/** The kinds of task in the order their stretches lie in the first ticket's interval: the ones that change least first. */
const KIND_ORDER = ['stroll', 'loiter', 'stage', 'camp', 'service-queue', 'gate-queue', 'gate', 'arrival', 'departure', 'exit', 'transit'] as const

export const MODE_STATIC = 0
export const MODE_ONEWAY = 1
export const MODE_PINGPONG = 2

export interface Packed {
  figures: number
  /** Per figure, four floats each. See the vertex shader: mode, route row, phase, height / x, z, sway, yaw / cycle seconds, lateral, dwell, birth / previous x, z, start, duration. */
  mode: Float32Array
  place: Float32Array
  walk: Float32Array
  prev: Float32Array
  color: Float32Array
  /** The task each figure belongs to (hash of its id): the next pack compares it to know who moved. */
  task: Uint32Array
  /** Route samples as RGBA (x, z, 0, 1), `ROUTE_K` per row. */
  routes: Float32Array
  rows: number
  /** Seconds a figure on the route takes to walk it once, by row. */
  seconds: Float32Array
}

/** People per square unit in front of a stage or along a queue at a point: what slows the walkers who cross it. */
export function densityAt(pools: readonly PoolTask[], x: number, z: number): number {
  let rho = 0
  for (const p of pools) {
    if (p.flavour !== 'stage') continue
    const dx = x - p.x
    const dz = z - p.z
    const d = dx * p.fx + dz * p.fz
    if (d < -2 || d > p.depth + 2) continue
    const lat = Math.abs(-dx * p.fz + dz * p.fx)
    const w = p.width + Math.max(0, d) * 1.1
    if (lat > w / 2 + 2) continue
    rho = Math.max(rho, 11 * Math.exp(-Math.max(0, d) / Math.max(4, p.depth * 0.55)))
  }
  return rho
}

/** A route as `ROUTE_K` points spaced evenly in time, walking slower through a packed crowd, and how many seconds it takes. */
export function resample(route: readonly { x: number; z: number }[], speed: number, pools: readonly PoolTask[]): { pts: Float32Array; seconds: number } {
  const total = Math.max(0.01, lengthOf(route))
  const steps = Math.max(24, Math.ceil(total / 0.8))
  const at = (s: number): { x: number; z: number } => {
    let want = s
    for (let i = 1; i < route.length; i++) {
      const len = Math.hypot(route[i].x - route[i - 1].x, route[i].z - route[i - 1].z)
      if (want <= len || i === route.length - 1) {
        const t = len === 0 ? 1 : Math.min(1, want / len)
        return { x: route[i - 1].x + (route[i].x - route[i - 1].x) * t, z: route[i - 1].z + (route[i].z - route[i - 1].z) * t }
      }
      want -= len
    }
    return route[route.length - 1]
  }
  // cumulative time along the route
  const ts = new Float32Array(steps + 1)
  let prev = at(0)
  for (let i = 1; i <= steps; i++) {
    const p = at((i / steps) * total)
    const mid = { x: (p.x + prev.x) / 2, z: (p.z + prev.z) / 2 }
    const slow = 1 / (1 + densityAt(pools, mid.x, mid.z) / 5)
    const v = speed * Math.max(0.3, slow)
    ts[i] = ts[i - 1] + Math.hypot(p.x - prev.x, p.z - prev.z) / v
    prev = p
  }
  const seconds = ts[steps]
  const pts = new Float32Array(ROUTE_K * 2)
  let j = 0
  for (let k = 0; k < ROUTE_K; k++) {
    const want = (k / (ROUTE_K - 1)) * seconds
    while (j < steps - 1 && ts[j + 1] < want) j++
    const span = ts[j + 1] - ts[j]
    const t = span > 1e-9 ? (want - ts[j]) / span : 0
    const p = at(((j + t) / steps) * total)
    pts[k * 2] = p.x
    pts[k * 2 + 1] = p.z
  }
  return { pts, seconds }
}

const unitOf = (i: number, salt: number): number => (hashText(`${i}:${salt}`) % 100000) / 100000

/**
 * The plan as the buffers the GPU reads. The task of every figure is stable under small changes (it follows the figure's own ticket), the
 * place a figure has in a crowd depends only on the figure and the crowd, and a figure that changes task or place is given the way from
 * the old place (`prev`) or a growing-in time (`birth`), so nothing jumps. `now` is the shader's clock in seconds.
 */
export function packPlan(plan: CrowdPlan, before: Packed | null, now: number, still: boolean): Packed {
  const F = Math.min(MAX_FIGURES, plan.figures)
  const tasks = [...plan.tasks].sort((a, b) => a.id.localeCompare(b.id))
  const walks = tasks.filter((t): t is WalkTask => t.type === 'walk')
  const pools = tasks.filter((t): t is PoolTask => t.type === 'pool')
  const rows = Math.max(1, walks.length)
  const routes = new Float32Array(ROUTE_K * rows * 4)
  const seconds = new Float32Array(rows)
  const rowOf = new Map<string, number>()
  walks.forEach((w, r) => {
    const { pts, seconds: s } = resample(w.route, Math.max(w.speed, 0.00001), pools)
    seconds[r] = s
    rowOf.set(w.id, r)
    for (let k = 0; k < ROUTE_K; k++) {
      routes[(r * ROUTE_K + k) * 4] = pts[k * 2]
      routes[(r * ROUTE_K + k) * 4 + 1] = pts[k * 2 + 1]
      routes[(r * ROUTE_K + k) * 4 + 3] = 1
    }
  })

  const out: Packed = {
    figures: F,
    mode: new Float32Array(F * 4),
    place: new Float32Array(F * 4),
    walk: new Float32Array(F * 4),
    prev: new Float32Array(F * 4),
    color: new Float32Array(F * 3),
    task: new Uint32Array(F),
    routes,
    rows,
    seconds,
  }

  // two levels, so a change in one task cannot push the edges of all the others: a figure's first ticket picks a kind of task (a stretch of
  // the unit interval as long as that kind's share of the figures, kinds in a fixed order), its second ticket picks the task within the kind.
  // A change that scales everything alike (more people coming in) moves nobody; a change in one task moves the figures at the edges of its stretch
  const total = Math.max(1, tasks.reduce((n, t) => n + t.figures, 0))
  const kinds = KIND_ORDER.map((flavour) => tasks.filter((t) => t.flavour === flavour)).filter((list) => list.length > 0)
  const kindEdges: number[] = []
  let run = 0
  for (const list of kinds) {
    run += list.reduce((n, t) => n + t.figures, 0) / total
    kindEdges.push(run)
  }
  const inKind = kinds.map((list) => {
    const sum = Math.max(1, list.reduce((n, t) => n + t.figures, 0))
    let acc = 0
    return list.map((t) => (acc += t.figures / sum))
  })
  const search = (edges: readonly number[], u: number): number => {
    let lo = 0
    let hi = edges.length - 1
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (edges[mid] > u) hi = mid
      else lo = mid + 1
    }
    return lo
  }
  const byFigure: CrowdTask[] = new Array(F)
  for (let i = 0; i < F; i++) {
    const k = search(kindEdges, ticket(i))
    byFigure[i] = kinds[k][search(inKind[k], ticket2(i))]
  }
  for (let i = 0; i < F; i++) {
    const t = byFigure[i]
    if (!t) continue
    const key = hashText(t.id)
    out.task[i] = key
    const accent = hashText(`a${i}`) % 100 < 15
    const tint = linear(accent ? ACCENTS[hashText(`c${i}`) % ACCENTS.length] : CLOTHES[hashText(`c${i}`) % CLOTHES.length])
    const jitter = 0.82 + 0.36 * unitOf(i, 8)
    out.color[i * 3] = tint[0] * jitter
    out.color[i * 3 + 1] = tint[1] * jitter
    out.color[i * 3 + 2] = tint[2] * jitter
    const skin = hashText(`s${i}`) % SKIN.length
    // the skin tone rides in the height's fraction: 0.90 to 1.10 is the height, the tone is the tenth of the shell index
    const height = 0.84 + unitOf(i, 1) * 0.3
    out.mode[i * 4 + 3] = height + skin * 10
    out.mode[i * 4 + 2] = unitOf(i, 5)
    if (t.type === 'pool') {
      const s = slotOf(t, i)
      out.mode[i * 4] = MODE_STATIC
      out.place[i * 4] = s.x
      out.place[i * 4 + 1] = s.z
      out.place[i * 4 + 2] = t.sway * (0.7 + 0.6 * unitOf(i, 2))
      out.place[i * 4 + 3] = s.yaw
      out.walk[i * 4 + 1] = 0
      const old = before && i < before.figures && before.task[i] === key ? before : null
      if (old) {
        const px = old.place[i * 4]
        const pz = old.place[i * 4 + 1]
        const d = Math.hypot(px - s.x, pz - s.z)
        const keepFrom = old.prev[i * 4]
        const keepTo = old.walk[i * 4 + 3]
        if (d > 0.04 && old.mode[i * 4] === MODE_STATIC) {
          out.prev[i * 4] = px
          out.prev[i * 4 + 1] = pz
          out.prev[i * 4 + 2] = now
          out.prev[i * 4 + 3] = Math.min(30, Math.max(1.5, d / 1.1))
        } else {
          out.prev[i * 4] = s.x
          out.prev[i * 4 + 1] = s.z
          out.prev[i * 4 + 2] = -1e5
          out.prev[i * 4 + 3] = 1
        }
        out.walk[i * 4 + 3] = keepTo
        void keepFrom
      } else {
        out.prev[i * 4] = s.x
        out.prev[i * 4 + 1] = s.z
        out.prev[i * 4 + 2] = -1e5
        out.prev[i * 4 + 3] = 1
        out.walk[i * 4 + 3] = still ? -1e5 : now + unitOf(i, 3) * 1.2
      }
    } else {
      const row = rowOf.get(t.id) ?? 0
      const s = seconds[row]
      const speedVar = t.flavour === 'gate-queue' ? 1 : 0.88 + unitOf(i, 4) * 0.26
      out.mode[i * 4] = t.pingpong ? MODE_PINGPONG : MODE_ONEWAY
      out.mode[i * 4 + 1] = row
      out.walk[i * 4] = Math.max(2, (s / speedVar) * (t.pingpong ? 2 : 1)) + (t.pingpong ? 6 : 0)
      out.walk[i * 4 + 1] = (unitOf(i, 6) - 0.5) * (t.flavour === 'gate-queue' ? 1 : t.flavour === 'gate' ? 1.4 : 2)
      out.walk[i * 4 + 2] = t.pingpong ? 0.08 + 0.1 * unitOf(i, 7) : 0
      const same = before && i < before.figures && before.task[i] === key
      out.walk[i * 4 + 3] = same ? before.walk[i * 4 + 3] : still ? -1e5 : now + unitOf(i, 3) * 1.2
      out.prev[i * 4 + 2] = -1e5
      out.prev[i * 4 + 3] = 1
    }
  }
  return out
}

/** For tests and the flat map: where a figure of a pool stands (the same place the shader gets). */
export const smooth = smoothstep
