import { unit } from '../control/curves'
import type { Bani } from '../types'

/** What one bar or stand keeps in stock: the product, how much fits, where it counts as running low, and how fast it goes next to the others. */
export interface ProductDef {
  sku: string
  name: string
  /** `buc`, `L` or `kg`. */
  unit: string
  /** The most the place keeps, in units. */
  capacity: number
  /** At or under this many units the product is running low: a fifth of the capacity. */
  threshold: number
  /** What one unit costs the organiser, in bani (demo value). */
  unit_cost: Bani
  /**
   * How fast this product goes compared with the average of the place (1 is the average; the capacity-weighted mean of a place is exactly 1,
   * so the place as a whole goes at the pace the telemetry gives it, and the fast sellers run out before the slow ones).
   */
  pace: number
}

interface Row {
  sku: string
  name: string
  unit: string
  capacity: number
  cost: Bani
  pace: number
}

const BAR: Row[] = [
  { sku: 'apa-plata', name: 'Apă plată 0,5 L', unit: 'buc', capacity: 1800, cost: 90, pace: 1.35 },
  { sku: 'limonada', name: 'Limonadă 0,4 L', unit: 'buc', capacity: 900, cost: 260, pace: 1.1 },
  { sku: 'cola', name: 'Cola 0,33 L', unit: 'buc', capacity: 1500, cost: 190, pace: 1.2 },
  { sku: 'bere-draft', name: 'Bere draft', unit: 'L', capacity: 1400, cost: 520, pace: 1.45 },
  { sku: 'bere-sticla', name: 'Bere la sticlă 0,5 L', unit: 'buc', capacity: 1200, cost: 380, pace: 0.9 },
  { sku: 'cidru', name: 'Cidru 0,33 L', unit: 'buc', capacity: 700, cost: 340, pace: 0.8 },
  { sku: 'vin-spritz', name: 'Vin spritz', unit: 'L', capacity: 500, cost: 900, pace: 0.7 },
  { sku: 'cocktail-mix', name: 'Mix pentru cocktailuri', unit: 'L', capacity: 400, cost: 1100, pace: 0.6 },
  { sku: 'energizant', name: 'Energizant 0,25 L', unit: 'buc', capacity: 800, cost: 420, pace: 0.75 },
  { sku: 'gheata', name: 'Gheață', unit: 'kg', capacity: 600, cost: 70, pace: 1.0 },
]

const STAND: Row[] = [
  { sku: 'hotdog', name: 'Hotdog', unit: 'buc', capacity: 900, cost: 450, pace: 1.3 },
  { sku: 'burger', name: 'Burger', unit: 'buc', capacity: 800, cost: 850, pace: 1.2 },
  { sku: 'cartofi', name: 'Cartofi prăjiți', unit: 'kg', capacity: 400, cost: 600, pace: 1.35 },
  { sku: 'paste', name: 'Porție de paste', unit: 'buc', capacity: 450, cost: 800, pace: 0.8 },
  { sku: 'vegan-bowl', name: 'Bol vegan', unit: 'buc', capacity: 350, cost: 900, pace: 0.7 },
  { sku: 'inghetata', name: 'Înghețată', unit: 'buc', capacity: 600, cost: 350, pace: 0.85 },
  { sku: 'apa-stand', name: 'Apă plată 0,5 L', unit: 'buc', capacity: 1000, cost: 90, pace: 1.1 },
  { sku: 'sosuri', name: 'Sosuri și condimente', unit: 'kg', capacity: 120, cost: 700, pace: 0.5 },
]

export type StockKind = 'bar' | 'stand'

/**
 * The products of a bar or a stand, from its id and the day's seed: 7 to 10 for a bar, 6 to 8 for a stand. A pure function, so the telemetry,
 * the stock page and the panels all read the same list. The paces are scaled so their capacity-weighted mean is exactly 1.
 */
export function productsOf(pointId: string, kind: StockKind, seed: number): ProductDef[] {
  const base = kind === 'bar' ? BAR : STAND
  const want = kind === 'bar' ? 7 + Math.floor(unit(pointId, seed + 21) * 4) : 6 + Math.floor(unit(pointId, seed + 22) * 3)
  const keep = [...base].map((r, i) => ({ r, rank: unit(`${pointId}:${r.sku}`, seed + 23 + i) })).sort((a, b) => a.rank - b.rank).slice(0, want).map((x) => x.r)
  const size = 0.8 + 0.5 * unit(pointId, seed + 17)
  const rows = base.filter((r) => keep.includes(r)).map((r) => ({ ...r, capacity: Math.max(10, Math.round((r.capacity * size) / 10) * 10) }))
  const total = rows.reduce((n, r) => n + r.capacity, 0)
  const mean = rows.reduce((n, r) => n + r.capacity * r.pace, 0) / total
  return rows.map((r) => ({ sku: r.sku, name: r.name, unit: r.unit, capacity: r.capacity, threshold: Math.round(r.capacity * 0.2), unit_cost: r.cost, pace: r.pace / mean }))
}

/** The level every product of a place starts the day at, from 0 to 1: the same for the whole place, as a delivery fills a place, not a product. */
export const startLevel = (pointId: string, seed: number): number => 0.9 + 0.1 * unit(pointId, seed)

/** The place as a whole: the capacity-weighted mean of its products' levels. The one number the telemetry shows as the place's stock. */
export function aggregateLevel(products: readonly ProductDef[], levels: readonly number[]): number {
  const total = products.reduce((n, p) => n + p.capacity, 0)
  return total === 0 ? 0 : products.reduce((n, p, i) => n + p.capacity * levels[i], 0) / total
}

export interface UnitDef {
  name: string
  count: number
}

/** The equipment of a place as a plain list: tills, taps and fridges for a bar; tills, grills and fridges for a stand. */
export function unitsOf(pointId: string, kind: StockKind): UnitDef[] {
  const n = (salt: number, lo: number, hi: number): number => lo + Math.floor(unit(pointId, 900 + salt) * (hi - lo + 1))
  return kind === 'bar'
    ? [{ name: 'Casă de marcat', count: n(1, 2, 4) }, { name: 'Dozator de bere', count: n(2, 2, 4) }, { name: 'Frigider', count: n(3, 1, 3) }]
    : [{ name: 'Casă de marcat', count: n(4, 1, 2) }, { name: 'Plită sau gril', count: n(5, 1, 3) }, { name: 'Frigider', count: n(6, 1, 2) }]
}
