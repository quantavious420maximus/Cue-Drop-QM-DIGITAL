import type { Ground2 } from '../coords'
import type { CrowdInput, WalkTask } from './types'

/**
 * An evacuation as the crowd plan sees it: the routes (already worked out by the domain, in world units), where the people of the area stand
 * in the model of its progress, and which sectors it empties. The domain's plan decides; this only draws it.
 */
export interface EvacuationInput {
  sector_ids: string[]
  whole_site: boolean
  /** The people the plan was made for, and how many of the sectors' people are still there (the share in the zone, walking, and out). */
  planned_people: number
  progress: { in_zone: number; moving: number; gone: number }
  routes: { id: string; people: number; route: Ground2[] }[]
}

const inRect = (p: Ground2, r: { x0: number; z0: number; x1: number; z1: number }): boolean => p.x >= r.x0 && p.x <= r.x1 && p.z >= r.z0 && p.z <= r.z1

/**
 * Applies the model of an evacuation to the input of the plan: the crowds of the emptied sectors shrink to what is still in the zone, the
 * people on their way become walks along the routes to the exits, and the ones already out stop counting inside. The people still add up to
 * the telemetry's number inside (less the ones out), within the rounding of one figure per task.
 */
export function applyEvacuation(input: CrowdInput): { input: CrowdInput; walks: Omit<WalkTask, 'figures'>[]; moving: number } {
  const e = input.evacuation
  if (!e) return { input, walks: [], moving: 0 }
  const set = new Set(e.sector_ids)
  const rects = input.sectorRects.filter((r) => set.has(r.id))
  const zonePeople = input.sectors.filter((s) => set.has(s.id)).reduce((n, s) => n + s.people, 0)
  const keep = e.progress.in_zone
  const gone = Math.round(zonePeople * e.progress.gone)
  const sectors = input.sectors.map((s) => (set.has(s.id) ? { ...s, people: Math.round(s.people * keep) } : s))
  const stages = input.stages.map((s) => {
    const place = input.places.find((p) => p.id === s.id)
    return place && rects.some((r) => inRect(place, r)) ? { ...s, audience: Math.round(s.audience * keep) } : s
  })
  const total = e.routes.reduce((n, r) => n + r.people, 0)
  const walkers = Math.round(zonePeople * e.progress.moving)
  const walks: Omit<WalkTask, 'figures'>[] = []
  let moving = 0
  for (const r of e.routes) {
    const people = total > 0 ? Math.round((walkers * r.people) / total) : 0
    if (people <= 0 || r.route.length < 2) continue
    moving += people
    walks.push({ type: 'walk', id: `evac:${r.id}`, flavour: 'exit', people, route: r.route, speed: 1.5, pingpong: false, outside: false })
  }
  return { input: { ...input, sectors, stages, inside: Math.max(0, input.inside - gone) }, walks, moving }
}
