import { hashText } from '../coords'
import type { PoolTask } from './types'

const G = 1.32471795724474602596
const A1 = 1 / G
const A2 = 1 / (G * G)

/** The n-th point of the R2 sequence, a low-discrepancy sequence in the unit square: any run of points is spread evenly. */
export function r2(n: number): [number, number] {
  const a = 0.5 + A1 * (n + 1)
  const b = 0.5 + A2 * (n + 1)
  return [a - Math.floor(a), b - Math.floor(b)]
}

/** The share of figures that a task takes goes by a second low-discrepancy sequence, so the task of a figure does not follow its place. */
export function ticket(i: number): number {
  const x = 0.5 + 0.7548776662466927 * (i + 1) * 1.0
  return x - Math.floor(x)
}

/** A second ticket, independent of the first. */
export function ticket2(i: number): number {
  const x = 0.5 + 0.41421356237309503 * (i + 1) * 1.0 + 0.123 * (i % 7) / 7
  return x - Math.floor(x)
}

export interface Slot {
  x: number
  z: number
  yaw: number
}

/** The room one figure takes in a crowd, in world units squared: a packed crowd has 11 people on a square unit before it is drawn. */
export const PACK = { people_per_unit2: 11, queue_abreast: 4, queue_gap: 0.62, service_abreast: 2, lane: 15, lane_step: 5.6 }

/** How much longer than the plan's length a drawn queue is: the plan counts about ten people to a unit, a line of bodies takes room. */
export const QUEUE_STRETCH = 2.6

const unitOf = (t: PoolTask, i: number): [number, number] => {
  const [u, v] = r2(i + (hashText(t.id) % 9973))
  return [u, v]
}

/** Where figure `i` (its own number, not its place in the task) stands in a pool. The same figure always has the same place for the same pool. */
export function slotOf(t: PoolTask, i: number): Slot {
  const [u, v] = unitOf(t, i)
  // the local frame of the pool: `f` away from the head, `r` across
  const rx = t.fz
  const rz = -t.fx
  if (t.flavour === 'stage') {
    // a fan: wider with depth, packed hardest at the barrier
    const d = t.depth * Math.pow(u, 1.45)
    const w = t.width + d * 1.1
    let lx = (v - 0.5) * w
    // the path to the front-of-house tower stays clear all the way back
    if (Math.abs(lx) < 1.7) lx += (lx < 0 ? -1 : 1) * 1.7
    return { x: t.x + t.fx * d + rx * lx, z: t.z + t.fz * d + rz * lx, yaw: Math.atan2(-t.fx, -t.fz) }
  }
  if (t.flavour === 'gate-queue' || t.flavour === 'service-queue') {
    // a queue is a line of people, two abreast at most, one behind the other; the plan's length is stretched so the figures have room (they are
    // a body wide), and a long line is folded back on itself in lanes, like the barriers of a real entrance
    const length = t.depth * QUEUE_STRETCH
    const along = u * length
    const lane = Math.floor(along / PACK.lane)
    const local = along - lane * PACK.lane
    const dir = lane % 2 === 0 ? 1 : -1
    const d = dir === 1 ? local : PACK.lane - local
    const file = (v < 0.5 ? -1 : 1) * Math.min(0.42, t.width * 0.16) + (((v * 37) % 1) - 0.5) * 0.1
    const lx = file + lane * PACK.lane_step
    return { x: t.x + t.fx * d + rx * lx, z: t.z + t.fz * d + rz * lx, yaw: Math.atan2(t.fx * -dir, t.fz * -dir) + Math.PI }
  }
  // a cluster: a loose disc
  const a = u * Math.PI * 2 * 7.13
  const r = t.depth * Math.pow(v, 0.8)
  return { x: t.x + Math.cos(a) * r, z: t.z + Math.sin(a) * r, yaw: a }
}

/** How deep a fan has to be to hold `people` at the packing, given its barrier width. */
export function fanDepth(people: number, width: number): number {
  const area = people / PACK.people_per_unit2
  // area of the fan between the barrier and depth D: width * D + 0.55 * D^2
  const D = (-width + Math.sqrt(width * width + 4 * 0.55 * area)) / (2 * 0.55)
  return Math.max(2, D)
}

/** The length of a queue of `people` people: about ten to a unit of its length, however many figures draw them. */
export const queueLength = (people: number): number => Math.max(1.6, people / 10)
