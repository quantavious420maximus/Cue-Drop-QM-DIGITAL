import { toWorld, toWorldFree, type Ground2 } from '../../components/harta3d/coords'
import { buildGraph, lengthOf, routeBetween, type RouteGraph } from '../../components/harta3d/routes'
import type { Store } from '../store'
import { currentLayout, decorOf, type LayoutId } from '../structura/layouts'

const graphs = new Map<LayoutId, RouteGraph>()

/** The alley graph of a layout, built once: the same one the map walks people on (`people.tsx`). */
function graphOf(layout: LayoutId): RouteGraph {
  let g = graphs.get(layout)
  if (!g) {
    g = buildGraph(decorOf(layout).filter((d) => d.kind === 'alley' && d.path).map((d) => (d.path ?? []).map(([x, z]) => toWorldFree(x, z))))
    graphs.set(layout, g)
  }
  return g
}

/**
 * How far on foot one work point is from another, in world units: along the alleys when both stand near them, in a straight line when not
 * (the same rule as the map's walk, `routeBetween`). Infinity when a work point does not exist.
 */
export function alleyDistance(store: Store): (fromId: string, toId: string) => number {
  const graph = graphOf(currentLayout(store))
  const at = (id: string): Ground2 | null => {
    const w = store.workPoints.get(id)
    return w ? toWorld(w.x, w.z) : null
  }
  return (fromId, toId) => {
    const a = at(fromId)
    const b = at(toId)
    if (!a || !b) return Infinity
    return lengthOf(routeBetween(graph, a, b))
  }
}

/** The way on foot between two work points as points of the layout square (0 to 100), for a flat map: along the alleys when both stand near them, straight otherwise. Empty when a work point does not exist. */
export function alleyRoute(store: Store, fromId: string, toId: string): [number, number][] {
  const a = store.workPoints.get(fromId)
  const b = store.workPoints.get(toId)
  if (!a || !b) return []
  const back = (w: Ground2): [number, number] => [Math.round(((w.x / 120 + 0.5) * 100) * 10) / 10, Math.round(((w.z / 120 + 0.5) * 100) * 10) / 10]
  return routeBetween(graphOf(currentLayout(store)), toWorld(a.x, a.z), toWorld(b.x, b.z)).map(back)
}

/** The way on foot between two points of the layout square, along the alleys when both are near them (otherwise straight), as layout points. */
export function alleyRoutePoints(store: Store, from: { x: number; z: number }, to: { x: number; z: number }): [number, number][] {
  const back = (w: Ground2): [number, number] => [Math.round(((w.x / 120 + 0.5) * 100) * 10) / 10, Math.round(((w.z / 120 + 0.5) * 100) * 10) / 10]
  return routeBetween(graphOf(currentLayout(store)), toWorld(from.x, from.z), toWorld(to.x, to.z)).map(back)
}
