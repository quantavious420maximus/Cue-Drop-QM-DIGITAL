import type { Store } from '../store'
import type { Benefit } from '../types'

export type { Benefit }

export function addBenefit(store: Store, b: Omit<Benefit, 'id'>): Benefit {
  const benefit: Benefit = { ...b, id: crypto.randomUUID() }
  store.benefits.set(benefit.id, benefit)
  return benefit
}

/** Benefits of one shop (default `bp`), optionally of one kind or only those in stock. */
export function listBenefits(store: Store, filter?: { kind?: Benefit['kind']; inStockOnly?: boolean; storeCode?: string }): Benefit[] {
  const code = filter?.storeCode ?? 'bp'
  return [...store.benefits.values()].filter(
    (b) => (b.store_code ?? 'bp') === code && (!filter?.kind || b.kind === filter.kind) && (!filter?.inStockOnly || b.stock > 0),
  )
}
