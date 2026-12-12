/** The geometry of a zone, with no store and no layout: the browser uses it to know which places stand inside an outline. */

/** Whether a point is inside an outline (ray casting). */
export function inPolygon(x: number, z: number, polygon: readonly (readonly [number, number])[]): boolean {
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, zi] = polygon[i]
    const [xj, zj] = polygon[j]
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside
  }
  return inside
}

interface PointLike {
  id: string
  kind: string
  x: number
  z: number
}

/** The ids of the places inside a zone: its own work point (a sector is one) and every other that stands inside its outline. The same rule as `workPointsIn`. */
export function placeIdsIn(zone: { id: string; polygon: readonly (readonly [number, number])[] }, points: readonly PointLike[]): string[] {
  const own = points.find((p) => p.id === zone.id)
  return [...(own ? [own.id] : []), ...points.filter((p) => p.kind !== 'sector' && inPolygon(p.x, p.z, zone.polygon)).map((p) => p.id)]
}

/** The smallest box around an outline, as `[x0, z0, x1, z1]`. */
export function boundsOf(polygon: readonly (readonly [number, number])[]): [number, number, number, number] {
  const xs = polygon.map((p) => p[0])
  const zs = polygon.map((p) => p[1])
  return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]
}

const ZONE_PREFIX = 'zona:'

/** The part of a zone's id that goes in the address (`camping` for `zona:camping`, `sector-1` for a sector). */
export const zoneParamOf = (zone: { id: string }): string => (zone.id.startsWith(ZONE_PREFIX) ? zone.id.slice(ZONE_PREFIX.length) : zone.id)

/** The zone an address names among the map's zones (`camping`, `zona:camping` or `sector-1`); never the perimeter. */
export function zoneOfParam<Z extends { id: string; type: string }>(zones: readonly Z[], param: string | null | undefined): Z | null {
  const p = (param ?? '').trim()
  if (p === '') return null
  return zones.find((z) => z.type !== 'Perimetru' && (z.id === p || z.id === `${ZONE_PREFIX}${p}`)) ?? null
}

const areaOf = (polygon: readonly (readonly [number, number])[]): number => {
  const [x0, z0, x1, z1] = boundsOf(polygon)
  return (x1 - x0) * (z1 - z0)
}

/** The zone a place belongs to when it is opened from the whole festival: the smallest zone (never the perimeter) whose outline holds it, or null (a gate stands in none). */
export function zoneOfPlace<Z extends { id: string; type: string; polygon: readonly (readonly [number, number])[] }>(zones: readonly Z[], points: readonly PointLike[], placeId: string): Z | null {
  const inside = zones.filter((z) => z.type !== 'Perimetru' && placeIdsIn(z, points).includes(placeId))
  return inside.sort((a, b) => areaOf(a.polygon) - areaOf(b.polygon))[0] ?? null
}
