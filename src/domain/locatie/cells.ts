import { MIN_CELL, type Population } from './population'

/** One cell as anybody sees it: where it is (its centre, in layout units) and how many people with the location on stand in it. */
export interface ShownCell {
  x: number
  z: number
  n: number
}

export interface Aggregate {
  /** Only the cells with at least `MIN_CELL` people. */
  cells: ShownCell[]
  /** How many cells were left out for having fewer; their people count only in `active`. */
  hidden_cells: number
  /** All the people with the location on in the perimeter, or null when they are fewer than `MIN_CELL`. */
  active: number | null
}

/**
 * The only way positions leave the simulation: counted per cell, and a cell with fewer than `MIN_CELL` people is dropped, so that nobody can
 * be picked out of a quiet corner. Counts are whole numbers; the total is shown only when it is itself large enough.
 */
export function aggregate(pop: Pick<Population, 'raw'>): Aggregate {
  const counted = pop.raw.map((c) => ({ x: c.x, z: c.z, n: Math.round(c.n) })).filter((c) => c.n > 0)
  const cells = counted.filter((c) => c.n >= MIN_CELL)
  const total = counted.reduce((n, c) => n + c.n, 0)
  return { cells, hidden_cells: counted.length - cells.length, active: total >= MIN_CELL ? total : null }
}
