import type { ControlView } from '../../../domain/control/view'
import { hashText, toWorldFree } from '../coords'
import { buildGraph, type RouteGraph } from '../routes'
import type { SceneModel } from '../adapter'
import type { DecorItem } from '../../../domain/structura/layouts'
import type { CrowdAccess, CrowdInput } from './types'

/** The alleys of the ground as one graph, in world units: what dispatch walks on too. */
export const graphOf = (decor: readonly DecorItem[]): RouteGraph => buildGraph(decor.filter((d) => d.kind === 'alley' && d.path).map((d) => (d.path ?? []).map(([x, z]) => toWorldFree(x, z))))

const ACCESS: Partial<Record<DecorItem['kind'], CrowdAccess['kind']>> = { parking: 'parking', bus_stop: 'bus_stop', dropoff: 'dropoff', station: 'station', camping: 'camping' }

/** The places people come from and go back to, from the decor around the ground. */
export function accessOf(decor: readonly DecorItem[]): CrowdAccess[] {
  const out: CrowdAccess[] = []
  for (const d of decor) {
    const kind = ACCESS[d.kind]
    if (!kind) continue
    const w = toWorldFree(d.x, d.z)
    out.push({ id: d.id, kind, x: w.x, z: w.z, r: Math.max(2, (Math.max(d.w ?? 4, d.h ?? 4) / 100) * 120 * 0.5) })
  }
  return out
}

/** The control room's numbers and the scene's places as the input of the crowd plan. The same view and the same ground always give the same input. */
export function crowdInputOf(view: ControlView, model: Pick<SceneModel, 'points' | 'quadrants'>, decor: readonly DecorItem[], graph: RouteGraph, cap: number): CrowdInput {
  const acts: CrowdInput['acts'] = {}
  for (const [id, list] of Object.entries(view.programme.acts)) acts[id] = list.map((a) => ({ start_min: a.start_min, end_min: a.end_min }))
  return {
    minute: view.programme.minute,
    seed: hashText(view.programme.day) % 100000,
    open: view.open,
    inside: view.totals.inside,
    flow: view.flow,
    gates: view.gates,
    sectors: view.sectors.map((s) => ({ id: s.id, people: s.people, capacity: s.capacity })),
    stages: view.stages,
    stock: view.stock.map((s) => ({ id: s.id, queue: s.queue })),
    sanitary: view.sanitary,
    acts,
    places: model.points.map((p) => ({ id: p.id, kind: p.kind, x: p.world.x, z: p.world.z, yaw: p.yaw, main: p.main, size: p.size, ring: p.ringRadius })),
    sectorRects: model.quadrants.map((q) => ({ id: q.id, x0: q.x0, z0: q.z0, x1: q.x1, z1: q.z1 })),
    access: accessOf(decor),
    graph,
    cap,
    ...(view.safety.evacuation ? { evacuation: evacuationOf(view.safety.evacuation) } : {}),
  }
}

/** The routes of the plan of the evacuation in force, in world units, with the model of how far it has got. */
function evacuationOf(e: NonNullable<ControlView['safety']['evacuation']>): NonNullable<CrowdInput['evacuation']> {
  return {
    sector_ids: e.plan.sector_ids,
    whole_site: e.plan.whole_site,
    planned_people: e.plan.people,
    progress: { in_zone: e.progress.in_zone, moving: e.progress.moving, gone: e.progress.gone },
    routes: e.plan.routes.map((r, i) => ({ id: `${r.exit_id}:${i}`, people: r.people, route: r.path.map(([x, z]) => toWorldFree(x, z)) })),
  }
}
