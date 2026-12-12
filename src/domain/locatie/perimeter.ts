import type { Store } from '../store'
import { inPolygon, zonesOf, ZONE_PREFIX, type Zone } from '../structura/zones'

/**
 * The perimeter where location may be collected: the festival itself and the places a participant passes through on the way in
 * (the camping, both car parks, the coach stop and the drop-off). Nothing else: the heliport, the roads and the sea are not in it,
 * and a point outside these outlines does not exist for the simulation, the aggregation or the API.
 */
export const PERIMETER_ZONES = ['perimetru', 'camping', 'parcare-mare', 'parcare-mica', 'autobuze', 'drop-off'] as const

/** The outlines of the perimeter, as the map has them. A store on the generic layout has only the festival square. */
export function perimeterZones(store: Store): Zone[] {
  const wanted = new Set(PERIMETER_ZONES.map((z) => `${ZONE_PREFIX}${z}`))
  return zonesOf(store).filter((z) => wanted.has(z.id))
}

/** Whether a point of the layout is inside the perimeter (inside any one of its outlines). */
export const insidePerimeter = (zones: readonly Pick<Zone, 'polygon'>[], x: number, z: number): boolean => zones.some((zone) => inPolygon(x, z, zone.polygon))

/** The smallest box around the perimeter, as `[x0, z0, x1, z1]`. */
export function perimeterBounds(zones: readonly Pick<Zone, 'polygon'>[]): [number, number, number, number] {
  const all = zones.flatMap((z) => z.polygon)
  return [Math.min(...all.map((p) => p[0])), Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[0])), Math.max(...all.map((p) => p[1]))]
}
