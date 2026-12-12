import { append } from './journal'
import { cartCoupon, couponDef, discountFor, DEMO_PROMO_OWNER, isExhausted, isExpired } from './coupons'
import { feeFor } from './money'
import type { Store } from './store'
import type { Bani, Cart, CartTotals, Result } from './types'

export type { Cart, CartTotals, Result }

type Err = { code: string; message: string }

const fail = <T>(...errors: Err[]): Result<T> => ({ ok: false, errors })
const ok = <T>(value: T): Result<T> => ({ ok: true, value })

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function isValidQuantity(q: number): boolean {
  return Number.isInteger(q) && q > 0
}

/** Loads an editable cart or returns the error to hand back. */
function editable(store: Store, cartId: string): { cart: Cart } | { error: Err } {
  const cart = store.carts.get(cartId)
  if (!cart) return { error: { code: 'CART_NOT_FOUND', message: `Coșul ${cartId} nu există.` } }
  if (cart.locked) return { error: { code: 'CART_LOCKED', message: 'Coșul a fost deja plasat ca fiind comandă.' } }
  return { cart }
}

/** Stock check for one sku: `wanted` is the quantity the cart would hold afterwards. */
function checkLine(store: Store, sku: string, wanted: number): Err | null {
  const product = store.products.get(sku)
  if (!product) return { code: 'PRODUCT_NOT_FOUND', message: `Produsul ${sku} nu există.` }
  if (product.price === null) return { code: 'NOT_PURCHASABLE', message: `${product.name} nu se poate cumpăra.` }
  if (!isValidQuantity(wanted)) return { code: 'BAD_QUANTITY', message: 'Cantitatea trebuie să fie un număr întreg pozitiv.' }
  if (wanted > product.stock) return { code: 'OUT_OF_STOCK', message: `Stoc insuficient pentru ${product.name}.` }
  return null
}

export function createCart(store: Store, now: Date): Cart {
  const cart: Cart = {
    id: crypto.randomUUID(),
    email: null,
    items: [],
    applied_coupons: [],
    installments_count: null,
    locked: false,
    order_number: null,
  }
  store.carts.set(cart.id, cart)
  append(store, { type: 'cart.created', actor: null, subject: `cart:${cart.id}`, data: {}, synthetic: true }, now)
  return cart
}

export function addProducts(
  store: Store,
  cartId: string,
  items: { sku: string; quantity: number }[],
  now: Date,
): Result<Cart> {
  const loaded = editable(store, cartId)
  if ('error' in loaded) return fail(loaded.error)
  const { cart } = loaded

  // Validate everything first so a failed call changes nothing.
  const wantedBySku = new Map<string, number>()
  const errors: Err[] = []
  for (const item of items) {
    if (!isValidQuantity(item.quantity)) {
      const product = store.products.get(item.sku)
      errors.push(
        !product
          ? { code: 'PRODUCT_NOT_FOUND', message: `Produsul ${item.sku} nu există.` }
          : { code: 'BAD_QUANTITY', message: 'Cantitatea trebuie să fie un număr întreg pozitiv.' },
      )
      continue
    }
    const existing = cart.items.find((i) => i.sku === item.sku)?.quantity ?? 0
    const wanted = (wantedBySku.get(item.sku) ?? existing) + item.quantity
    wantedBySku.set(item.sku, wanted)
    const err = checkLine(store, item.sku, wanted)
    if (err) errors.push(err)
  }
  if (errors.length > 0) return fail(...errors)

  const next: Cart = { ...cart, items: cart.items.map((i) => ({ ...i })) }
  for (const item of items) {
    const line = next.items.find((i) => i.sku === item.sku)
    if (line) line.quantity += item.quantity
    else next.items.push({ uid: crypto.randomUUID(), sku: item.sku, quantity: item.quantity })
  }
  store.carts.set(cartId, next)
  for (const item of items) {
    append(store, { type: 'cart.item_added', actor: null, subject: `cart:${cartId}`, data: { sku: item.sku, quantity: item.quantity }, synthetic: true }, now)
  }
  return ok(next)
}

export function updateItem(store: Store, cartId: string, uid: string, quantity: number, now: Date): Result<Cart> {
  const loaded = editable(store, cartId)
  if ('error' in loaded) return fail(loaded.error)
  const { cart } = loaded
  const line = cart.items.find((i) => i.uid === uid)
  if (!line) return fail({ code: 'ITEM_NOT_FOUND', message: 'Linia din coș nu există.' })
  const err = checkLine(store, line.sku, quantity)
  if (err) return fail(err)
  const next: Cart = { ...cart, items: cart.items.map((i) => (i.uid === uid ? { ...i, quantity } : i)) }
  store.carts.set(cartId, next)
  append(store, { type: 'cart.item_updated', actor: null, subject: `cart:${cartId}`, data: { sku: line.sku, quantity }, synthetic: true }, now)
  return ok(next)
}

export function removeItem(store: Store, cartId: string, uid: string, now: Date): Result<Cart> {
  const loaded = editable(store, cartId)
  if ('error' in loaded) return fail(loaded.error)
  const { cart } = loaded
  const line = cart.items.find((i) => i.uid === uid)
  if (!line) return fail({ code: 'ITEM_NOT_FOUND', message: 'Linia din coș nu există.' })
  const next: Cart = { ...cart, items: cart.items.filter((i) => i.uid !== uid) }
  store.carts.set(cartId, next)
  append(store, { type: 'cart.item_removed', actor: null, subject: `cart:${cartId}`, data: { sku: line.sku }, synthetic: true }, now)
  return ok(next)
}

export function setGuestEmail(store: Store, cartId: string, email: string, now: Date): Result<Cart> {
  const loaded = editable(store, cartId)
  if ('error' in loaded) return fail(loaded.error)
  const trimmed = email.trim()
  if (!EMAIL.test(trimmed)) return fail({ code: 'BAD_EMAIL', message: 'Adresa de e-mail nu este validă.' })
  const next: Cart = { ...loaded.cart, email: trimmed.toLowerCase() }
  store.carts.set(cartId, next)
  append(store, { type: 'cart.email_set', actor: null, subject: `cart:${cartId}`, data: {}, synthetic: true }, now)
  return ok(next)
}

export function registerCoupon(store: Store, code: string, owner: string): void {
  store.coupons.set(code.trim().toUpperCase(), owner)
}

/** Why a code cannot be used at `now`, or null when it can. A code with no definition is a tracking code and is never refused here. */
export function couponProblem(store: Store, code: string, now: Date): Err | null {
  const key = code.trim().toUpperCase()
  const def = couponDef(key)
  if (!def) return null
  if (isExpired(def, now)) return { code: 'COUPON_EXPIRED', message: `Codul ${key} a expirat.` }
  if (isExhausted(def, store.orders.values())) return { code: 'COUPON_EXHAUSTED', message: `Codul ${key} a fost folosit de prea multe ori.` }
  return null
}

/** One coupon per order: a second valid code takes the first one's place. An unknown, expired or used-up code changes nothing. */
export function applyCoupon(store: Store, cartId: string, code: string, now: Date): Result<Cart> {
  const loaded = editable(store, cartId)
  if ('error' in loaded) return fail(loaded.error)
  const { cart } = loaded
  const key = code.trim().toUpperCase()
  const owner = store.coupons.get(key) ?? (couponDef(key) ? DEMO_PROMO_OWNER : undefined)
  if (owner === undefined) return fail({ code: 'COUPON_NOT_FOUND', message: `Codul ${code.trim()} nu există.` })
  const problem = couponProblem(store, key, now)
  if (problem) return fail(problem)
  if (cart.applied_coupons.length === 1 && cart.applied_coupons[0] === key) return ok(cart)
  const next: Cart = { ...cart, applied_coupons: [key] }
  store.carts.set(cartId, next)
  append(store, { type: 'cart.coupon_applied', actor: null, subject: `cart:${cartId}`, data: { code: key, owner }, synthetic: true }, now)
  return ok(next)
}

export function cartTotals(store: Store, cart: Cart): CartTotals {
  let subtotal: Bani = 0
  let booking_fee: Bani = 0
  let total_quantity = 0
  for (const item of cart.items) {
    const product = store.products.get(item.sku)
    if (!product) continue
    subtotal += (product.price ?? 0) * item.quantity
    booking_fee += feeFor(product) * item.quantity
    total_quantity += item.quantity
  }
  const platform_fee: Bani = 0
  const installment_fee: Bani = 0
  // the coupon takes a part off the tickets' subtotal, never more than the subtotal; the booking fee is not discounted
  const code = cartCoupon(cart)
  const def = code ? couponDef(code) : undefined
  const discount: Bani = def ? discountFor(def, subtotal) : 0
  return { subtotal, discount, booking_fee, platform_fee, installment_fee, grand_total: subtotal - discount + booking_fee + platform_fee + installment_fee, total_quantity }
}
