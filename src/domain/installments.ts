import { cartTotals } from './cart'
import { append } from './journal'
import type { Store } from './store'
import type { Bani, Cart, Result } from './types'

export interface InstallmentOptions {
  available: boolean
  max_installments: number
  options: {
    count: number
    installment_amount: Bani
    schedule: { installment_number: number; amount: Bani; due_date: string }[]
  }[]
}

/** The date `months` after `from` (UTC), keeping the day of month or clamping to the month's last day. */
function addMonths(from: Date, months: number): string {
  const day = from.getUTCDate()
  const target = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + months, 1))
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate()
  target.setUTCDate(Math.min(day, lastDay))
  return target.toISOString().slice(0, 10)
}

export function installmentOptions(store: Store, cart: Cart, now: Date): InstallmentOptions {
  const none: InstallmentOptions = { available: false, max_installments: 0, options: [] }
  if (cart.items.length === 0) return none

  let max = Infinity
  let lastPayment: string | null = null
  for (const item of cart.items) {
    const product = store.products.get(item.sku)
    if (!product || !product.installments_enabled || !product.installments_max_count) return none
    max = Math.min(max, product.installments_max_count)
    const limit = product.installments_last_payment_date
    if (limit && (lastPayment === null || limit < lastPayment)) lastPayment = limit
  }
  if (max < 2) return none

  const total = cartTotals(store, cart).grand_total
  const options: InstallmentOptions['options'] = []
  for (let count = 2; count <= max; count++) {
    const base = Math.floor(total / count)
    const remainder = total - base * count
    const schedule = Array.from({ length: count }, (_, i) => ({
      installment_number: i + 1,
      amount: i === 0 ? base + remainder : base,
      due_date: addMonths(now, i),
    }))
    if (lastPayment !== null && schedule[count - 1].due_date > lastPayment) continue
    options.push({ count, installment_amount: base, schedule })
  }
  return { available: options.length > 0, max_installments: max, options }
}

export interface InstallmentChoice {
  installments_count: number
  first_installment_amount: Bani
  schedule: { installment_number: number; amount: Bani; due_date: string }[]
}

/** Picks the instalment count for a cart. Only a count that `installmentOptions` offers right now is accepted. */
export function setInstallmentsOnCart(store: Store, cartId: string, count: number, now: Date): Result<InstallmentChoice> {
  const cart = store.carts.get(cartId)
  if (!cart) return { ok: false, errors: [{ code: 'CART_NOT_FOUND', message: `Coșul ${cartId} nu există.` }] }
  if (cart.locked) return { ok: false, errors: [{ code: 'CART_LOCKED', message: 'Coșul a fost deja plasat ca fiind comandă.' }] }
  const option = Number.isInteger(count) ? installmentOptions(store, cart, now).options.find((o) => o.count === count) : undefined
  if (!option) {
    return { ok: false, errors: [{ code: 'INSTALLMENTS_NOT_AVAILABLE', message: `Plata în ${count} rate nu este disponibilă pentru acest coș.` }] }
  }
  store.carts.set(cartId, { ...cart, installments_count: count })
  append(store, { type: 'cart.installments_set', actor: null, subject: `cart:${cartId}`, data: { count }, synthetic: true }, now)
  return { ok: true, value: { installments_count: count, first_installment_amount: option.schedule[0].amount, schedule: option.schedule.map((x) => ({ ...x })) } }
}

/** Goes back to paying in full. The twin has no operation for it; the shop cart needs one. */
export function clearInstallments(store: Store, cartId: string, now: Date): Result<Cart> {
  const cart = store.carts.get(cartId)
  if (!cart) return { ok: false, errors: [{ code: 'CART_NOT_FOUND', message: `Coșul ${cartId} nu există.` }] }
  if (cart.locked) return { ok: false, errors: [{ code: 'CART_LOCKED', message: 'Coșul a fost deja plasat ca fiind comandă.' }] }
  if (cart.installments_count === null) return { ok: true, value: cart }
  const next: Cart = { ...cart, installments_count: null }
  store.carts.set(cartId, next)
  append(store, { type: 'cart.installments_cleared', actor: null, subject: `cart:${cartId}`, data: {}, synthetic: true }, now)
  return { ok: true, value: next }
}
