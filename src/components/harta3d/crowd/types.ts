import type { Ground2 } from '../coords'
import type { RouteGraph } from '../routes'
import type { EvacuationInput } from './evacuate'

/** A place the crowd can head for or stand at, in world units. `yaw` turns the local +z of the place towards the middle of the ground. */
export interface CrowdPlace {
  id: string
  kind: string
  x: number
  z: number
  yaw: number
  main: boolean
  size: string | null
  /** How far people stand from the middle of the place. */
  ring: number
}

/** A place outside the perimeter where people come from and go back to (car park, bus stop, drop-off, station, camping). */
export interface CrowdAccess {
  id: string
  kind: 'parking' | 'bus_stop' | 'dropoff' | 'station' | 'camping'
  x: number
  z: number
  /** Half the size of the area: the camping is wide, a bus stop is small. */
  r: number
}

export interface ActSpan {
  start_min: number
  end_min: number
}

/** Everything the crowd is made of: the numbers of the telemetry at one simulated instant, the programme, the places and the alleys. Nothing here is random or reads a clock. */
export interface CrowdInput {
  /** Minutes since the midnight that starts the festival day (the programme's own scale: 1410 is 23:30). */
  minute: number
  seed: number
  open: boolean
  inside: number
  flow: { entered_per_minute: number; left_per_minute: number }
  gates: { id: string; approaching?: number; queue: number; per_minute: number; entered_total: number }[]
  sectors: { id: string; people: number; capacity: number }[]
  stages: { id: string; audience: number; act: string | null }[]
  stock: { id: string; queue: number }[]
  sanitary: { id: string; status: 'ok' | 'aglomerat' | 'indisponibil' }[]
  /** The sets of the programme day, by stage. */
  acts: Record<string, ActSpan[]>
  places: CrowdPlace[]
  sectorRects: { id: string; x0: number; z0: number; x1: number; z1: number }[]
  access: CrowdAccess[]
  graph: RouteGraph
  /** The most figures the plan may use (the quality). */
  cap: number
  /** An evacuation in force at this instant: the crowds of its sectors thin out and walk to the exits. */
  evacuation?: EvacuationInput
}

export type PoolFlavour = 'stage' | 'gate-queue' | 'service-queue' | 'camp' | 'loiter'
export type WalkFlavour = 'gate-queue' | 'arrival' | 'gate' | 'departure' | 'transit' | 'stroll' | 'exit'

/** People who stand: a crowd in front of a stage, a queue, a few campers. */
export interface PoolTask {
  type: 'pool'
  id: string
  flavour: PoolFlavour
  /** Real people this task stands for, and the figures that draw them. */
  people: number
  figures: number
  /** Where it is: the middle of the barrier, the head of the queue, the middle of the cluster. */
  x: number
  z: number
  /** The direction the crowd extends in, as the unit vector (`fx`, `fz`) away from the head, and the one across it. */
  fx: number
  fz: number
  /** How far a fan or a queue reaches (world units), worked out from the people and the packing. */
  depth: number
  /** The width of a fan at the barrier, or the width of a queue lane. */
  width: number
  /** 0 to 1: how much the crowd sways (an act is playing). */
  sway: number
  /** True when the people at this place are not in the festival yet or have left it (queues at the gates, campers). */
  outside: boolean
}

/** People who walk: along a route back and forth, or one way. */
export interface WalkTask {
  type: 'walk'
  id: string
  flavour: WalkFlavour
  people: number
  figures: number
  route: Ground2[]
  /** Units per second along a free route. */
  speed: number
  /** Back and forth along the route (strollers), or from its start to its end and again (streams). */
  pingpong: boolean
  /** The two stages a transit goes between. */
  edge?: [string, string]
  /** True for arrivals and departures: they are not counted inside. */
  outside: boolean
}

export type CrowdTask = PoolTask | WalkTask

export interface CrowdAccounting {
  /** People by kind of task: what the plan puts where. */
  stage: number
  gateQueue: number
  serviceQueue: number
  camp: number
  loiter: number
  arrival: number
  gate: number
  departure: number
  transit: number
  stroll: number
  exit: number
  /** What is counted inside the ground, and the telemetry's own number to compare it with. */
  insideCounted: number
  inside: number
}

export interface CrowdPlan {
  /** How many real people one figure stands for (1 when the ground is quiet). */
  perFigure: number
  figures: number
  tasks: CrowdTask[]
  accounting: CrowdAccounting
  /** Seconds a figure takes to walk along a task's route on a free road: useful for the streams' counts. */
  minute: number
}
