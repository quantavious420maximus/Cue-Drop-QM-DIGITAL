import type { Bani, Cart } from './types'

/**
 * What a coupon code is worth. These are DEMO codes made for the demo shop: they exist so that a visitor can try a coupon and see the
 * total fall. Nothing here is a real offer of any organiser. A code is worth a percent of the tickets' subtotal or a fixed amount in bani,
 * is valid through its expiry day (inclusive, UTC) and may have a limit on how many orders can use it.
 */
export interface CouponDef {
  code: string
  kind: 'percent' | 'fixed'
  /** Whole percent for `percent`, bani for `fixed`. */
  value: number
  /** `YYYY-MM-DD`, the last day the code works. */
  expires: string
  /** How many orders may use it, or null for no limit. */
  usage_limit: number | null
  /** True when the code is meant to be shown to a visitor as one that works today. */
  listed: boolean
}

/** The owner recorded for the demo codes that belong to no fan. */
export const DEMO_PROMO_OWNER = 'promo:demo'

export const DEMO_COUPONS: readonly CouponDef[] = [
  { code: 'ANDRU27', kind: 'percent', value: 10, expires: '2027-12-31', usage_limit: null, listed: true },
  { code: 'SCENA20', kind: 'percent', value: 20, expires: '2027-12-31', usage_limit: 25, listed: true },
  { code: 'BONUS50', kind: 'fixed', value: 5000, expires: '2027-12-31', usage_limit: null, listed: true },
  // kept so that the "expired" message can be tried; not listed on the cart page
  { code: 'VARA25', kind: 'percent', value: 25, expires: '2026-06-30', usage_limit: null, listed: false },
]

export function couponDef(code: string): CouponDef | undefined {
  const key = code.trim().toUpperCase()
  return DEMO_COUPONS.find((c) => c.code === key)
}

/** `YYYY-MM-DD` in UTC. */
const dayOf = (now: Date): string => now.toISOString().slice(0, 10)

export const isExpired = (def: CouponDef, now: Date): boolean => dayOf(now) > def.expires

/** How many orders already used the code. */
export function couponUses(orders: Iterable<{ coupon_code?: string | null }>, code: string): number {
  let n = 0
  for (const o of orders) if (o.coupon_code === code) n++
  return n
}

export const isExhausted = (def: CouponDef, orders: Iterable<{ coupon_code?: string | null }>): boolean =>
  def.usage_limit !== null && couponUses(orders, def.code) >= def.usage_limit

/** The discount on a subtotal: never more than the subtotal, never negative, a whole number of bani. */
export function discountFor(def: CouponDef, subtotal: Bani): Bani {
  const raw = def.kind === 'percent' ? Math.round((subtotal * def.value) / 100) : def.value
  return Math.max(0, Math.min(subtotal, raw))
}

/** The one coupon an order carries (one per order); a code with no definition is only a tracking code and takes nothing off. */
export const cartCoupon = (cart: Pick<Cart, 'applied_coupons'>): string | null => cart.applied_coupons[0] ?? null
