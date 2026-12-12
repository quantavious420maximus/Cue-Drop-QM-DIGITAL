import { departmentHue } from '../../domain/structura/labels'
import type { MapData, MapWorkPoint } from '../../domain/structura/map-data'
import { WORK_POINT_KINDS, type WorkPointKind } from '../../domain/structura/types'
import { decorOf, type DecorItem } from '../../domain/structura/layouts'
import { FACING_YAW, GROUND_HALF, hashText, seeded, toWorld, yawToCentre, type Ground2 } from './coords'
import { placeAround } from './people-ring'

/** A kind this map does not know yet is drawn as a plain marker instead of breaking the scene. */
export type SceneKind = WorkPointKind | 'generic'

export const sceneKind = (kind: string): SceneKind => ((WORK_POINT_KINDS as readonly string[]).includes(kind) ? (kind as WorkPointKind) : 'generic')

/** The colour of each stage, in the order of their numbers. */
export const STAGE_COLORS = ['#ff3d9a', '#3de0ff', '#ffb020', '#7dff6a', '#a177ff', '#ff6b4a'] as const

/** How far the people stand from the middle of each kind of place, in world units (outside the shape). */
const RING_RADIUS: Record<SceneKind, number> = { scena: 9, sector: 6, poarta: 6, bar: 4.6, stand: 3.4, bloc_sanitar: 4.2, magazin: 4.2, punct_info: 3.8, central: 9.5, generic: 4 }
const MAIN_STAGE_RING = 12.5

export interface ScenePoint {
  id: string
  kind: SceneKind
  name: string
  label: string
  world: Ground2
  /** Turn so that the front of the place looks at the middle of the ground. */
  yaw: number
  /** The big stages are the larger ones (the first stage when the layout gives no sizes). */
  main: boolean
  /** How big a stage is, when the layout says. */
  size: 'mare' | 'medie' | 'acoperita' | 'platforma' | null
  /** The colour of a stage, or an empty string for the other kinds. */
  color: string
  signals: number
  tasks: number
  total: number
  on_duty: number
  /** True while a department is picked and none of its people stands here. */
  dim: boolean
  /** Where the people stand, in world units from `world`. */
  ringRadius: number
}

export interface ScenePerson {
  id: string
  point_id: string
  title: string
  holder: string
  department_name: string
  hue: number
  lit: boolean
  world: Ground2
}

export interface Quadrant {
  id: string
  /** World units. */
  x0: number
  z0: number
  x1: number
  z1: number
  hue: number
}

export interface Dot {
  x: number
  z: number
  phase: number
  scale: number
}

export interface Tree {
  x: number
  z: number
  scale: number
  turn: number
}

export interface Garland {
  a: Ground2
  b: Ground2
}

export interface SceneModel {
  points: ScenePoint[]
  people: ScenePerson[]
  quadrants: Quadrant[]
  /** Strips between the gates, the stages and the food area, in world units. */
  paths: Ground2[][]
  crowds: Dot[]
  queues: Dot[]
  trees: Tree[]
  poles: Ground2[]
  garlands: Garland[]
  /** The things around and inside the ground that are not work points (the sea, the railway, the camping...). */
  decor: readonly DecorItem[]
  zones: MapData['zones']
  fences: MapData['fences']
  department_id: string | null
  /** A zone is open: everything outside it is dimmed. */
  zone_active: boolean
  /** How many people are lit. */
  lit_people: number
}

const QUADRANT_HUES = [210, 150, 40, 290]

const numberOf = (name: string): number => Number(/(\d+)$/.exec(name)?.[1] ?? 0)

function quadrantsOf(points: MapWorkPoint[]): Quadrant[] {
  const sectors = points.filter((w) => w.kind === 'sector')
  // the layout draws each sector as a zone of its own shape
  if (sectors.length > 0 && sectors.every((w) => w.rect)) {
    return sectors.map((w, i) => {
      const r = w.rect as NonNullable<MapWorkPoint['rect']>
      const a = toWorld(r.x0, r.z0)
      const b = toWorld(r.x1, r.z1)
      return { id: w.id, x0: a.x, z0: a.z, x1: b.x, z1: b.z, hue: QUADRANT_HUES[i % QUADRANT_HUES.length] }
    })
  }
  const seen = new Set<number>()
  const out: Quadrant[] = []
  for (const w of sectors) {
    const right = w.x >= 50 ? 1 : 0
    const bottom = w.z >= 50 ? 1 : 0
    const index = bottom * 2 + right
    if (seen.has(index)) continue
    seen.add(index)
    const a = toWorld(right ? 50 : 0, bottom ? 50 : 0)
    const b = toWorld(right ? 100 : 50, bottom ? 100 : 50)
    out.push({ id: w.id, x0: a.x, z0: a.z, x1: b.x, z1: b.z, hue: QUADRANT_HUES[index] })
  }
  return out
}

/** A gentle bend, so a path is not a ruler line: the middle point leans to one side. */
function bent(a: Ground2, b: Ground2, lean: number): Ground2[] {
  const mx = (a.x + b.x) / 2
  const mz = (a.z + b.z) / 2
  const dx = b.x - a.x
  const dz = b.z - a.z
  const len = Math.hypot(dx, dz) || 1
  return [a, { x: mx - (dz / len) * lean, z: mz + (dx / len) * lean }, b]
}

function pathsOf(points: ScenePoint[]): Ground2[][] {
  const stands = points.filter((p) => p.kind === 'stand')
  const gates = points.filter((p) => p.kind === 'poarta')
  const stages = points.filter((p) => p.kind === 'scena')
  if (stands.length === 0 && gates.length === 0) return []
  const hub: Ground2 = stands.length > 0 ? { x: stands.reduce((s, p) => s + p.world.x, 0) / stands.length, z: stands.reduce((s, p) => s + p.world.z, 0) / stands.length - 5 } : { x: 0, z: 10 }
  const out: Ground2[][] = []
  gates.forEach((g, i) => out.push(bent(g.world, hub, (i % 2 === 0 ? 1 : -1) * 3)))
  stages.forEach((s, i) => {
    if (Math.hypot(s.world.x - hub.x, s.world.z - hub.z) > 6) out.push(bent(s.world, hub, (i % 2 === 0 ? -1 : 1) * 4))
  })
  return out
}

/** The crowd in front of each stage: a bigger stage, more dots. Stable for the same data. */
function crowdOf(stage: ScenePoint, index: number): Dot[] {
  const rnd = seeded(hashText(stage.id))
  const small = stage.size === 'platforma' ? 0.35 : stage.size === 'acoperita' ? 0.6 : 1
  const count = stage.main ? 360 : Math.round([150, 130, 110, 90, 70][Math.min(index, 4)] * (0.9 + rnd() * 0.2) * small)
  const width = stage.main ? 24 : stage.size === 'platforma' ? 9 : 15
  const depth = stage.main ? 16 : stage.size === 'platforma' ? 6 : 9
  const start = stage.ringRadius + 2.5
  const sin = Math.sin(stage.yaw)
  const cos = Math.cos(stage.yaw)
  const out: Dot[] = []
  for (let i = 0; i < count; i++) {
    const lx = (rnd() - 0.5) * width * (0.55 + 0.45 * Math.min(1, (rnd() + 0.2)))
    const lz = start + rnd() * depth
    out.push({ x: stage.world.x + lx * cos + lz * sin, z: stage.world.z - lx * sin + lz * cos, phase: rnd() * Math.PI * 2, scale: 0.8 + rnd() * 0.4 })
  }
  return out
}

/** A short queue inside each gate: a few dots in a line towards the middle of the ground. */
function queueOf(gate: ScenePoint): Dot[] {
  const rnd = seeded(hashText(gate.id) ^ 0x51ed)
  const sin = Math.sin(gate.yaw)
  const cos = Math.cos(gate.yaw)
  const out: Dot[] = []
  for (let i = 0; i < 9; i++) {
    const lx = (rnd() - 0.5) * 2.4
    const lz = 3.2 + i * 1.05
    out.push({ x: gate.world.x + lx * cos + lz * sin, z: gate.world.z - lx * sin + lz * cos, phase: rnd() * Math.PI * 2, scale: 0.9 + rnd() * 0.2 })
  }
  return out
}

function treesOf(gates: ScenePoint[], shore: boolean): Tree[] {
  const rnd = seeded(0x7ee5)
  const out: Tree[] = []
  const edge = GROUND_HALF + 4
  for (let i = 0; i < 170 && out.length < 54; i++) {
    const side = Math.floor(rnd() * 4)
    const along = (rnd() * 2 - 1) * (edge + 14)
    const depth = edge + rnd() * 14
    const x = side === 0 ? along : side === 1 ? along : side === 2 ? -depth : depth
    const z = side === 0 ? -depth : side === 1 ? depth : along
    // beside the sea and the railway, the sheet draws the tree belt along the edges of the perimeter only: no trees in the water or on the track
    if (shore && (x > GROUND_HALF - 8 || x < -GROUND_HALF + 2 || z < -GROUND_HALF + 4)) continue
    if (gates.some((g) => Math.hypot(g.world.x - x, g.world.z - z) < 11)) continue
    if (out.some((t) => Math.hypot(t.x - x, t.z - z) < 5)) continue
    out.push({ x, z, scale: 0.8 + rnd() * 0.9, turn: rnd() * Math.PI * 2 })
  }
  return out
}

/** Poles and garlands around the food area, and one across it. */
function garlandsOf(points: ScenePoint[]): { poles: Ground2[]; garlands: Garland[] } {
  const stands = points.filter((p) => p.kind === 'stand')
  if (stands.length === 0) return { poles: [], garlands: [] }
  const xs = stands.map((p) => p.world.x)
  const zs = stands.map((p) => p.world.z)
  const x0 = Math.min(...xs) - 5
  const x1 = Math.max(...xs) + 5
  const z0 = Math.min(...zs) - 5
  const z1 = Math.max(...zs) + 5
  const xm = (x0 + x1) / 2
  const poles: Ground2[] = [
    { x: x0, z: z0 }, { x: xm, z: z0 }, { x: x1, z: z0 },
    { x: x0, z: z1 }, { x: xm, z: z1 }, { x: x1, z: z1 },
  ]
  const g = (i: number, j: number): Garland => ({ a: poles[i], b: poles[j] })
  return { poles, garlands: [g(0, 1), g(1, 2), g(3, 4), g(4, 5), g(0, 3), g(2, 5), g(1, 4)] }
}

/**
 * `MapData` (what `scena_map` answers) as what the 3D scene draws: world positions, rings of people, stage colours and everything that
 * is built from the places (paths, crowds, garlands). Positions come from `x` and `z` of the work points alone.
 */
export function toScene(data: MapData, zonePlaces: ReadonlySet<string> | null = null): SceneModel {
  const stageOrder = data.work_points.filter((w) => w.kind === 'scena').sort((a, b) => numberOf(a.name) - numberOf(b.name) || a.name.localeCompare(b.name))
  const sized = stageOrder.some((w) => w.size)
  const mainId = stageOrder[0]?.id
  const litPoints = new Set(data.people.filter((p) => p.lit).map((p) => p.work_point_id))
  const picked = data.department_id !== null
  const outside = (id: string): boolean => zonePlaces !== null && !zonePlaces.has(id)

  const points: ScenePoint[] = data.work_points.map((w) => {
    const kind = sceneKind(w.kind)
    const world = toWorld(w.x, w.z)
    const main = kind === 'scena' && (sized ? w.size === 'mare' : w.id === mainId)
    const stageIndex = stageOrder.findIndex((s) => s.id === w.id)
    return {
      id: w.id,
      kind,
      name: w.name,
      label: w.display_name,
      world,
      yaw: kind === 'stand' ? 0 : w.facing ? FACING_YAW[w.facing] : yawToCentre(world),
      main,
      size: kind === 'scena' ? (w.size ?? null) : null,
      color: kind === 'scena' ? STAGE_COLORS[stageIndex % STAGE_COLORS.length] : '',
      signals: w.signals,
      tasks: w.tasks,
      total: w.total,
      on_duty: w.on_duty,
      dim: (picked && !litPoints.has(w.id)) || outside(w.id),
      ringRadius: main ? MAIN_STAGE_RING : kind === 'scena' && w.size === 'platforma' ? 6 : kind === 'scena' && w.size === 'acoperita' ? 7.5 : RING_RADIUS[kind],
    }
  })
  const byId = new Map(points.map((p) => [p.id, p]))

  const grouped = new Map<string, MapData['people']>()
  for (const p of data.people) grouped.set(p.work_point_id, [...(grouped.get(p.work_point_id) ?? []), p])
  const people: ScenePerson[] = []
  for (const [pointId, here] of grouped) {
    const point = byId.get(pointId)
    if (!point) continue
    const spots = placeAround(here.length, point.ringRadius)
    here.forEach((p, i) => {
      people.push({ id: p.post_id, point_id: pointId, title: p.title, holder: p.holder, department_name: p.department_name, hue: departmentHue(p.department_code), lit: p.lit && !outside(pointId), world: { x: point.world.x + spots[i].x, z: point.world.z + spots[i].z } })
    })
  }

  const stages = points.filter((p) => p.kind === 'scena')
  const gates = points.filter((p) => p.kind === 'poarta')
  const { poles, garlands } = garlandsOf(points)
  return {
    points,
    people,
    quadrants: quadrantsOf(data.work_points),
    paths: pathsOf(points),
    crowds: stages.flatMap((s, i) => crowdOf(s, s.main ? 0 : i)),
    queues: gates.flatMap(queueOf),
    trees: treesOf(gates, data.layout !== 'generic'),
    poles,
    garlands,
    decor: decorOf(data.layout),
    zones: data.zones,
    fences: data.fences,
    department_id: data.department_id,
    zone_active: zonePlaces !== null,
    lit_people: people.filter((p) => p.lit).length,
  }
}
