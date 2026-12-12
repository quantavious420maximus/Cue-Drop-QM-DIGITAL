import type { Bani, Product } from './types'

export type { Bani }

/** RON (a decimal number) to integer bani, rounding half up. */
export function toBani(ron: number): Bani {
  return Math.round(ron * 100 + 1e-7)
}

/** Integer bani to RON with 2 decimals. */
export function toRon(bani: Bani): number {
  return Math.round(bani) / 100
}

/** Fee for one unit, in bani, rounded half up. */
export function feeFor(product: Pick<Product, 'price' | 'fee_type' | 'fee_amount'>): Bani {
  if (product.price === null) return 0
  if (product.fee_type === 'fixed') return toBani(product.fee_amount)
  return Math.round((product.price * product.fee_amount) / 100 + 1e-9)
}
