import { productsOf } from '../financiar/stock-profile'
import { controlState } from '../control/state'
import { insidePerimeter, perimeterBounds, perimeterZones, PERIMETER_ZONES } from '../locatie/perimeter'
import type { Store } from '../store'
import { GRID } from './events'

/** The ids an integrator may use, so an external system does not have to guess them. Nothing here names a person. */
export interface Reference {
  gates: string[]
  places: { id: string; kind: 'bar' | 'stand'; products: string[] }[]
  /** Every cell of the grid inside the perimeter, as `c:<column>:<row>`. */
  cells: string[]
  zones: string[]
  posts: { id: string; place: string }[]
  grid: number
}

export function referenceOf(store: Store): Reference {
  const seed = controlState(store).seed
  const zones = perimeterZones(store)
  const cells: string[] = []
  if (zones.length > 0) {
    const [x0, z0, x1, z1] = perimeterBounds(zones)
    for (let ix = Math.floor(x0 / GRID); ix <= Math.floor(x1 / GRID); ix++) {
      for (let iz = Math.floor(z0 / GRID); iz <= Math.floor(z1 / GRID); iz++) if (insidePerimeter(zones, ix * GRID + GRID / 2, iz * GRID + GRID / 2)) cells.push(`c:${ix}:${iz}`)
    }
  }
  const points = [...store.workPoints.values()]
  return {
    gates: points.filter((w) => w.kind === 'poarta').map((w) => w.id).sort(),
    places: points.filter((w) => w.kind === 'bar' || w.kind === 'stand').map((w) => ({ id: w.id, kind: w.kind as 'bar' | 'stand', products: productsOf(w.id, w.kind as 'bar' | 'stand', seed).map((p) => p.sku) })).sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true })),
    cells,
    zones: PERIMETER_ZONES.map((z) => `z:${z}`),
    posts: [...store.posts.values()].map((p) => ({ id: p.id, place: p.work_point_id })).sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true })),
    grid: GRID,
  }
}
