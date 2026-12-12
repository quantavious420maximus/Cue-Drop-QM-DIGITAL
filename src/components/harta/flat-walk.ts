import { decorOf, type LayoutId } from '../../domain/structura/layouts'
import type { MapData, MapPerson, MapWorkPoint } from '../../domain/structura/map-data'
import { hashText, toWorld, toWorldFree, WORLD_SIZE, type Ground2 } from '../harta3d/coords'
import { buildGraph, routeBetween, type RouteGraph } from '../harta3d/routes'
import { ownRoute, standOffset, steppedNow, walkerAt, walkWindow, type AwayTimes } from '../harta3d/walk'

/**
 * The people who walk, on the flat map. The 3D map and this one take the same data (`placements`: where each one set off from, where they go,
 * when they left and arrive, whether the order was urgent) and the same two functions (`walkerAt`, `walkWindow`): the same alley route (`routeBetween`
 * on the alleys of the layout), the same window of time with the same slow ends and the same sideways bend. Nothing here keeps a clock: where
 * somebody stands is a function of the moment it is asked for, so it cannot drift from the data.
 */

/** How far the people stand from the middle of the shape of each kind of work point (layout units). */
export const RING: Record<MapWorkPoint['kind'], number> = { scena: 6.4, sector: 5, poarta: 3.6, bar: 3.1, stand: 2.7, bloc_sanitar: 3, magazin: 3, punct_info: 3, central: 6 }

/** The people of each work point, in a ring around its shape: the same people always land on the same spots. */
export function ringPositions(count: number, cx: number, cy: number, radius: number): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = []
  let ring = 0
  while (out.length < count) {
    const slots = 7 + ring * 5
    const r = radius + ring * 1.6
    for (let i = 0; i < slots && out.length < count; i++) {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / slots + ring * 0.4
      out.push({ x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) })
    }
    ring++
  }
  return out
}

export interface Slot {
  x: number
  y: number
}

/** Where one person stands: `at` at the place they are at (the ring of that place), `home` at their own place, which shows the gap while they are away. */
export interface PersonSlots {
  at: Slot
  home: Slot
}

/**
 * The spots of the rings. A place holds first the people whose post it is (also those who are away: their spot stays, so the ones who stay do not
 * move and the gap is where it was), then the guests sent there. Nobody is away: it is the list of the people there, as it always was.
 */
export function ringLayout(people: readonly MapPerson[], points: readonly Pick<MapWorkPoint, 'id' | 'kind' | 'x' | 'z'>[]): Map<string, PersonSlots> {
  const homeOf = (p: MapPerson): string => p.home_work_point_id ?? p.work_point_id
  const out = new Map<string, PersonSlots>()
  const spot = new Map<string, Map<string, Slot>>()
  for (const w of points) {
    const list = [...people.filter((p) => homeOf(p) === w.id), ...people.filter((p) => p.work_point_id === w.id && homeOf(p) !== w.id)]
    const spots = ringPositions(list.length, w.x, w.z, RING[w.kind])
    spot.set(w.id, new Map(list.map((p, i) => [p.post_id, spots[i]])))
  }
  for (const p of people) {
    const at = spot.get(p.work_point_id)?.get(p.post_id)
    const home = spot.get(homeOf(p))?.get(p.post_id) ?? at
    if (at && home) out.set(p.post_id, { at, home })
  }
  return out
}

/**
 * The people as the flat map must draw them now. The map's own data is a snapshot taken when the page was made, so it says where each person stands
 * at their post (or, if the page was made while they were away, where they were sent); what is true now is in the placements the poll brings (the same
 * ones the 3D map reads). A person with a placement is at its place (the goal while they walk there or stay, their own place on the way back) and their
 * own place is `home_work_point_id`; a person without one is at their own place.
 */
export function effectivePeople(people: readonly MapPerson[], placements: readonly PlacementLike[]): MapPerson[] {
  const away = new Map(placements.map((a) => [a.post_id, a]))
  return people.map((p) => {
    const home = p.home_work_point_id ?? p.work_point_id
    const a = away.get(p.post_id)
    const { home_work_point_id: _h, moving_from: _m, left_at: _l, arrives_at: _a, ...rest } = p
    void _h
    void _m
    void _l
    void _a
    const at = a ? a.work_point_id : home
    return { ...rest, work_point_id: at, ...(at !== home ? { home_work_point_id: home } : {}), ...(a?.moving_from && a.left_at && a.arrives_at ? { moving_from: a.moving_from, left_at: a.left_at, arrives_at: a.arrives_at } : {}) }
  })
}

/** The alleys of a layout as a graph, built once per layout: the same lines the 3D map walks on. */
const graphs = new Map<LayoutId, RouteGraph>()
function graphOf(layout: LayoutId): RouteGraph {
  let g = graphs.get(layout)
  if (!g) {
    g = buildGraph(decorOf(layout).filter((d) => d.kind === 'alley' && d.path).map((d) => (d.path ?? []).map(([x, z]) => toWorldFree(x, z))))
    graphs.set(layout, g)
  }
  return g
}

/** World units back to the layout square (0 to 100) the flat map is drawn on. */
const toLayout = (w: Ground2): Slot => ({ x: (w.x / WORLD_SIZE + 0.5) * 100, y: (w.z / WORLD_SIZE + 0.5) * 100 })
const toGround = (s: Slot): Ground2 => toWorldFree(s.x, s.y)

/** What the view says about someone who is away (the same `placements` the 3D map reads). */
export interface PlacementLike {
  post_id: string
  work_point_id: string
  moving_from: string | null
  left_at: string | null
  arrives_at: string | null
  urgent: boolean
}

/** One person on the way: their own route (in world units, as in 3D), the window of the walk, and where it starts and ends in layout units. */
export interface Walker {
  post_id: string
  holder: string
  department_code: string
  lit: boolean
  seed: number
  from_id: string
  to_id: string
  away: AwayTimes
  route: Ground2[]
  /** The shared alley route between the two places, for the thin line (layout units). */
  line: Slot[]
  /** Where it sets off from and where it arrives (layout units). */
  start: Slot
  goal: Slot
}

/** The people who walk now, with everything that does not change from one moment to the next. A pure function of the map and the placements. */
export function planWalkers(data: MapData, placements: readonly PlacementLike[]): Walker[] {
  const slots = ringLayout(data.people, data.work_points)
  const centre = new Map(data.work_points.map((w) => [w.id, toWorld(w.x, w.z)]))
  const graph = graphOf(data.layout)
  const byPost = new Map(data.people.map((p) => [p.post_id, p]))
  const routes = new Map<string, Ground2[]>()
  const out: Walker[] = []
  for (const a of placements) {
    const p = byPost.get(a.post_id)
    if (!p || !a.moving_from || !a.left_at || !a.arrives_at) continue
    const from = centre.get(a.moving_from)
    const to = centre.get(a.work_point_id)
    const mine = slots.get(p.post_id)
    if (!from || !to || !mine) continue
    const seed = hashText(p.post_id)
    const key = `${a.moving_from}>${a.work_point_id}`
    let shared = routes.get(key)
    if (!shared) {
      shared = routeBetween(graph, from, to)
      routes.set(key, shared)
    }
    const homeId = p.home_work_point_id ?? p.work_point_id
    // sets off from its own spot when it leaves its own place, otherwise from where it stood (as the 3D map does); arrives at its spot in the ring of the goal when the data has it there
    const off = standOffset(seed)
    const start: Slot = a.moving_from === homeId ? mine.home : toLayout({ x: from.x + off.x, z: from.z + off.z })
    const goal: Slot = p.work_point_id === a.work_point_id ? mine.at : toLayout({ x: to.x + off.x, z: to.z + off.z })
    out.push({
      post_id: p.post_id,
      holder: p.holder,
      department_code: p.department_code,
      lit: p.lit,
      seed,
      from_id: a.moving_from,
      to_id: a.work_point_id,
      away: { left_at: a.left_at, arrives_at: a.arrives_at, urgent: a.urgent },
      route: ownRoute(shared, toGround(start), toGround(goal)),
      line: shared.map(toLayout),
      start,
      goal,
    })
  }
  return out
}

/** One person at a moment: where they stand (layout units), whether they are between the two places, and the seconds left. */
export interface WalkerNow extends Slot {
  walking: boolean
  /** 0 to 1. */
  t: number
  seconds_left: number
}

/**
 * Where someone is at `nowMs` (server time: the browser's clock plus the skew of the time cursor, as in 3D). With `stepped` (the person asked for
 * less motion) the moment is rounded down to one of five parts of the walk, so the marker stands and moves in a few steps.
 */
export function walkerNow(w: Walker, nowMs: number, stepped: boolean): WalkerNow {
  const at = walkerAt(w.route, w.away, stepped ? steppedNow(w.away, nowMs) : nowMs, w.seed)
  const arrives = walkWindow(w.away).arrives_ms
  return { ...toLayout(at), walking: at.walking, t: at.t, seconds_left: Math.max(0, Math.ceil((arrives - nowMs) / 1000)) }
}

/** The ids of the people the walk layer draws (the rings leave them out). */
export const walkingIds = (walkers: readonly Walker[]): ReadonlySet<string> => new Set(walkers.map((w) => w.post_id))
