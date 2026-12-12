import type { Store } from '../store'
import { distance } from './curves'
import { travelSeconds } from './effects'
import { controlState } from './state'
import type { Deployment } from './types'

/** Where a deployed post is at a moment: at its destination (arrived), on the way, or back home. */
export interface Placement {
  post_id: string
  /** The work point the post stands at, or is walking to. */
  work_point_id: string
  /** Set while the post walks: where it set off from. */
  moving_from: string | null
  /** ISO. Set while it walks: when it arrives. */
  arrives_at: string | null
  /** ISO. Set while it walks: when it set off. */
  left_at: string | null
  deployment_id: string
}

const MS = 1000

/** How long the walk between two work points takes, in milliseconds. */
export function travelMs(store: Store, fromId: string, toId: string): number {
  const a = store.workPoints.get(fromId)
  const b = store.workPoints.get(toId)
  return (a && b ? travelSeconds(distance(a, b)) : travelSeconds(0)) * MS
}

/** The placement of the posts of one deployment at `nowMs`; none before it starts or after everyone is back. */
function placeOne(store: Store, d: Deployment, nowMs: number): Placement[] {
  const start = Date.parse(d.started_at)
  const end = Date.parse(d.until)
  const way = travelMs(store, d.from_work_point_id, d.to_work_point_id)
  if (nowMs < start || nowMs >= end + way) return []
  return d.post_ids.map((post_id) => {
    if (nowMs < start + way) return { post_id, work_point_id: d.to_work_point_id, moving_from: d.from_work_point_id, arrives_at: new Date(start + way).toISOString(), left_at: d.started_at, deployment_id: d.id }
    if (nowMs < end) return { post_id, work_point_id: d.to_work_point_id, moving_from: null, arrives_at: null, left_at: null, deployment_id: d.id }
    // the deployment is over: they walk back, and are home when the way is done
    return { post_id, work_point_id: d.from_work_point_id, moving_from: d.to_work_point_id, arrives_at: new Date(end + way).toISOString(), left_at: d.until, deployment_id: d.id }
  })
}

/** Every post that is away from its own work point at `now`, by post id. The newest deployment wins when a post is in two. */
export function deployedPosts(store: Store, now: Date): Map<string, Placement> {
  const out = new Map<string, Placement>()
  for (const d of controlState(store).deployments) for (const p of placeOne(store, d, now.getTime())) out.set(p.post_id, p)
  return out
}

/** The deployments that have not finished yet (people still there or on the way back). */
export const activeDeployments = (store: Store, now: Date): Deployment[] =>
  controlState(store).deployments.filter((d) => now.getTime() < Date.parse(d.until) + travelMs(store, d.from_work_point_id, d.to_work_point_id) && now.getTime() >= Date.parse(d.started_at))
