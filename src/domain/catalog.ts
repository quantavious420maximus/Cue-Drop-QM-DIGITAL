import { z } from 'zod'
import { toBani } from './money'
import type { Store } from './store'
import type { Product } from './types'

/** Seed stock values above this are placeholders, not inventory. */
const PLACEHOLDER_STOCK_ABOVE = 100000
const SYNTHETIC_STOCK = 500

const nullableString = z.string().nullable().optional()
const nullableNumber = z.number().nullable().optional()

const seedSchema = z.object({
  source: z.string(),
  read_at: z.string(),
  products: z.array(
    z.object({
      product_id: z.union([z.string(), z.number()]),
      sku: z.string(),
      name: z.string(),
      sort_order: z.number(),
      ticket_group: z.enum(['tickets', 'accommodation']).nullable().optional(),
      stock: z.number(),
      price: nullableNumber,
      special_from_date: nullableString,
      special_to_date: nullableString,
      nr_of_days: nullableNumber,
      fee_type: z.enum(['fixed', 'percent']),
      fee_amount: z.number().nullable().optional(),
      access_right_date_start: nullableString,
      access_right_date_end: nullableString,
      installments_enabled: z.union([z.number(), z.boolean()]).optional(),
      installments_max_count: nullableNumber,
      installments_last_payment_date: nullableString,
    }),
  ),
})

/** 'M/D/YYYY' to 'YYYY-MM-DD'; an already-ISO date passes through. */
function toIsoDate(value: string | null | undefined): string | null {
  if (!value) return null
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value)
  if (!m) return value
  return `${m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`
}

/** Validates the seed, replaces placeholder stock and loads the products. Returns how many were loaded. */
export function loadSeed(store: Store, seed: unknown): number {
  const parsed = seedSchema.parse(seed)
  for (const p of parsed.products) {
    const placeholder = p.stock > PLACEHOLDER_STOCK_ABOVE
    const product: Product = {
      product_id: Number(p.product_id),
      sku: p.sku,
      name: p.name,
      sort_order: p.sort_order,
      ticket_group: p.ticket_group ?? null,
      price: p.price == null ? null : toBani(p.price),
      fee_type: p.fee_type,
      fee_amount: p.fee_amount ?? 0,
      stock: placeholder ? SYNTHETIC_STOCK : p.stock,
      stock_synthetic: placeholder,
      nr_of_days: p.nr_of_days ?? null,
      special_from_date: p.special_from_date ?? null,
      special_to_date: p.special_to_date ?? null,
      access_right_date_start: p.access_right_date_start ?? null,
      access_right_date_end: p.access_right_date_end ?? null,
      installments_enabled: Boolean(p.installments_enabled),
      installments_max_count: p.installments_max_count ?? null,
      installments_last_payment_date: toIsoDate(p.installments_last_payment_date),
      source: parsed.source,
      read_at: parsed.read_at,
    }
    store.products.set(product.sku, product)
  }
  return parsed.products.length
}

/** The shop every product and benefit belongs to when it names none. */
export const DEFAULT_STORE = 'bp'

/** The products one shop sells, in display order. The default shop is `bp`; products that name no shop are in it. */
export function listProducts(store: Store, storeCode: string = DEFAULT_STORE): Product[] {
  return [...store.products.values()].filter((p) => (p.store_code ?? DEFAULT_STORE) === storeCode).sort((a, b) => a.sort_order - b.sort_order)
}

export function storeConfig(): {
  website_name: string
  base_currency_code: 'RON'
  enableTickets: boolean
  enableRefund: boolean
} {
  return { website_name: 'Beach, Please! Festival', base_currency_code: 'RON', enableTickets: true, enableRefund: false }
}
