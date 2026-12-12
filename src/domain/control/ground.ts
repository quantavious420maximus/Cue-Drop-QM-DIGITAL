import type { Store } from '../store'
import type { WorkPoint, WorkPointKind } from '../structura/types'
import { distance } from './curves'

const byId = (a: WorkPoint, b: WorkPoint): number => a.id.localeCompare(b.id, 'en', { numeric: true })

type Rect = NonNullable<WorkPoint['rect']>

/** How far a point is from a zone: 0 inside it. */
export const distanceToRect = (p: { x: number; z: number }, r: Rect): number => Math.hypot(Math.max(r.x0 - p.x, 0, p.x - r.x1), Math.max(r.z0 - p.z, 0, p.z - r.z1))

const inside = (p: { x: number; z: number }, r: Rect): boolean => distanceToRect(p, r) === 0

/** How far one work point reaches another: from a point to the zone of a sector it is the distance to the zone, else the straight distance. */
export function reach(a: WorkPoint, b: WorkPoint): number {
  if (b.rect) return distanceToRect(a, b.rect)
  if (a.rect) return distanceToRect(b, a.rect)
  return distance(a, b)
}

/** The work points of one kind, in the order of their ids (`bar-2` before `bar-10`). */
export const pointsOfKind = (store: Store, kind: WorkPointKind): WorkPoint[] => [...store.workPoints.values()].filter((w) => w.kind === kind).sort(byId)

/** The nearest of `candidates` to a work point; a tie goes to the first by id. Null when there is no candidate. */
export function nearestTo(from: WorkPoint, candidates: readonly WorkPoint[]): WorkPoint | null {
  let best: WorkPoint | null = null
  let bestD = Infinity
  for (const c of candidates) {
    const d = reach(from, c)
    if (d < bestD - 1e-9) {
      best = c
      bestD = d
    }
  }
  return best
}

/** The sector a work point stands in or next to: itself for a sector, else the zone it stands in (the smallest), else the nearest zone. */
export function sectorOf(store: Store, workPointId: string): WorkPoint | null {
  const point = store.workPoints.get(workPointId)
  if (!point) return null
  if (point.kind === 'sector') return point
  const sectors = pointsOfKind(store, 'sector')
  const area = (s: WorkPoint) => (s.rect ? (s.rect.x1 - s.rect.x0) * (s.rect.z1 - s.rect.z0) : Infinity)
  const within = sectors.filter((s) => s.rect && inside(point, s.rect)).sort((a, b) => area(a) - area(b))
  return within[0] ?? nearestTo(point, sectors)
}

/** The capacity of a sector from the size of its zone (about 18 people for every square unit of the layout); a sector without a zone gets a default. */
export const capacityOf = (s: WorkPoint, fallback: number): number => (s.rect ? Math.round(((s.rect.x1 - s.rect.x0) * (s.rect.z1 - s.rect.z0) * 18) / 100) * 100 : fallback)

/** The stage a sector is nearest to. */
export function nearestStage(store: Store, sectorId: string): WorkPoint | null {
  const sector = store.workPoints.get(sectorId)
  return sector ? nearestTo(sector, pointsOfKind(store, 'scena')) : null
}

/** Weights of `from` over `targets`, by inverse squared distance, adding up to 1. */
export function weightsOver(from: WorkPoint, targets: readonly WorkPoint[], soften = 25): number[] {
  const raw = targets.map((t) => 1 / (reach(from, t) ** 2 + soften))
  const sum = raw.reduce((a, b) => a + b, 0)
  return sum === 0 ? targets.map(() => 0) : raw.map((w) => w / sum)
}
