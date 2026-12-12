import { attributeCart } from '../domain/bucla/attribution'
import { checkAddToCart, checkPlaceOrder, type PurchaseContext } from '../domain/antifrauda/gate'
import { append } from '../domain/journal'
import { addProducts, applyCoupon, cartTotals, couponProblem, createCart, removeItem, setGuestEmail, updateItem } from '../domain/cart'
import { listProducts } from '../domain/catalog'
import { planForOrder } from '../domain/installment-plans'
import { clearInstallments, installmentOptions, setInstallmentsOnCart } from '../domain/installments'
import { feeFor } from '../domain/money'
import { trShop } from './i18n/glossary-shop'
import type { Lang } from './i18n/lang'
import { shortName, toneOf, visualKindOf, type CardTone, type VisualKind } from './shop-visual'
import { placeOrder } from '../domain/orders'
import type { Store } from '../domain/store'
import type { Bani, Cart, CartTotals, InstallmentPlan, Order, Product, Result, Ticket } from '../domain/types'

/** Cookie that keeps the id of the shopper's cart. */
export const CART_COOKIE = 'scena_cart'

/** Below this many left, and only when the stock is real, a product gets the low-stock badge. */
export const LOW_STOCK_BELOW = 25

export { isShopPath } from './shop-path'

// ---------- catalogue ----------

export interface CatalogueItem {
  sku: string
  name: string
  group: 'tickets' | 'accommodation'
  price: Bani | null
  /** Booking fee for one unit. */
  fee: Bani
  /** False for stock 0 or no price: the page shows „Indisponibil”. */
  available: boolean
  /** Up to how many instalments, or null when the product has none. */
  installments_max: number | null
  /** Places left, only when the stock is real and under 25. */
  low_stock: number | null
  /** Which cut-out illustration the card shows (drawn in the project, from the name). */
  visual: VisualKind
  /** The name in big letters on the card (`shortName`); `name` stays the full one. */
  title: string
  /** How many festival days it covers, when the catalogue says. */
  days: number | null
  /** The days of access, ISO dates, when the catalogue has them. */
  access: { from: string; to: string } | null
  /** The card's tint: plain, Golden Circle (green) or premium (purple). */
  tone: CardTone
}

function item(p: Product & { ticket_group: 'tickets' | 'accommodation' }): CatalogueItem {
  const available = p.price !== null && p.stock > 0
  return {
    sku: p.sku,
    name: p.name,
    group: p.ticket_group,
    price: p.price,
    fee: feeFor(p),
    available,
    installments_max: p.installments_enabled && (p.installments_max_count ?? 0) >= 2 ? p.installments_max_count : null,
    low_stock: available && !p.stock_synthetic && p.stock < LOW_STOCK_BELOW ? p.stock : null,
    visual: visualKindOf(p.name, p.ticket_group),
    title: shortName(p.name),
    days: p.nr_of_days !== null && p.nr_of_days > 0 ? p.nr_of_days : null,
    access: p.access_right_date_start && p.access_right_date_end ? { from: p.access_right_date_start, to: p.access_right_date_end } : null,
    tone: toneOf(visualKindOf(p.name, p.ticket_group)),
  }
}

/** How many of each product this cart holds, and the line to take one off (the last line of that product). */
export function cartQuantities(cart: Cart | null): Map<string, { quantity: number; uid: string; line: number }> {
  const out = new Map<string, { quantity: number; uid: string; line: number }>()
  for (const i of cart?.items ?? []) {
    const had = out.get(i.sku)
    out.set(i.sku, { quantity: (had?.quantity ?? 0) + i.quantity, uid: i.uid, line: i.quantity })
  }
  return out
}

/** Tickets first, then accommodation, each in the catalogue's own order. Products outside both groups (service fees, one-day passes) are not sold here. */
export function catalogueView(store: Store, storeCode?: string): { tickets: CatalogueItem[]; accommodation: CatalogueItem[] } {
  const products = listProducts(store, storeCode)
  const of = (g: 'tickets' | 'accommodation') =>
    products.filter((p): p is Product & { ticket_group: typeof g } => p.ticket_group === g).map(item)
  return { tickets: of('tickets'), accommodation: of('accommodation') }
}

// ---------- cart ----------

export interface CartLine {
  uid: string
  sku: string
  name: string
  quantity: number
  unit_price: Bani
  line_total: Bani
  /** How many the stock allows; the stepper stops there. */
  max: number
}

export interface InstallmentChoiceView {
  count: number
  installment_amount: Bani
  schedule: { installment_number: number; amount: Bani; due_date: string }[]
}

export interface CartView {
  id: string
  email: string | null
  lines: CartLine[]
  coupons: string[]
  /** Exactly what the twin returns: subtotal, booking fee, platform fee, instalment fee and the total. */
  totals: CartTotals
  installments: { available: boolean; selected: number | null; options: InstallmentChoiceView[] }
}

/** The cart as the page shows it. Totals come from `cartTotals`, the function behind `eps_cart.prices`. */
export function cartView(store: Store, cart: Cart, now: Date): CartView {
  const offered = installmentOptions(store, cart, now)
  return {
    id: cart.id,
    email: cart.email,
    lines: cart.items.map((i) => {
      const p = store.products.get(i.sku)
      const unit = p?.price ?? 0
      return { uid: i.uid, sku: i.sku, name: p?.name ?? i.sku, quantity: i.quantity, unit_price: unit, line_total: unit * i.quantity, max: p?.stock ?? 0 }
    }),
    coupons: [...cart.applied_coupons],
    totals: cartTotals(store, cart),
    installments: {
      available: offered.available,
      selected: cart.installments_count !== null && offered.options.some((o) => o.count === cart.installments_count) ? cart.installments_count : null,
      options: offered.options.map((o) => ({ count: o.count, installment_amount: o.installment_amount, schedule: o.schedule.map((s) => ({ ...s })) })),
    },
  }
}

// ---------- errors next to the field that caused them ----------

type UserError = { code: string; message: string }

/** Where an error is shown: `email`, `coupon`, `installments`, `line:<uid>`, `product:<sku>` (catalogue), `queue`, `verification`, `slow` (launch) or `cart` (top of the page). */
export function fieldOf(code: string, ctx: { uid?: string; sku?: string } = {}): string {
  switch (code) {
    case 'BAD_EMAIL':
    case 'EMAIL_REQUIRED':
      return 'email'
    case 'COUPON_NOT_FOUND':
    case 'COUPON_EXPIRED':
    case 'COUPON_EXHAUSTED':
      return 'coupon'
    case 'QUEUE_REQUIRED':
      return 'queue'
    case 'VERIFICATION_REQUIRED':
      return 'verification'
    case 'SLOW_QUEUE':
      return 'slow'
    case 'INSTALLMENTS_NOT_AVAILABLE':
      return 'installments'
    case 'BAD_QUANTITY':
    case 'OUT_OF_STOCK':
    case 'ITEM_NOT_FOUND':
    case 'NOT_PURCHASABLE':
    case 'PRODUCT_NOT_FOUND':
      return ctx.uid ? `line:${ctx.uid}` : ctx.sku ? `product:${ctx.sku}` : 'cart'
    default:
      return 'cart'
  }
}

/** `user_errors` as field to message, ready for the page. Several messages for one field are joined. */
export function mapErrors(errors: UserError[], ctx: { uid?: string; sku?: string } = {}, lang: Lang = 'ro'): Record<string, string> {
  const out: Record<string, string> = {}
  for (const e of errors) {
    const f = fieldOf(e.code, ctx)
    const message = trShop(lang, e.message)
    out[f] = out[f] ? `${out[f]} ${message}` : message
  }
  return out
}

// ---------- the operations the pages call ----------

/** The cart for this cookie value, when it exists and is still open. */
export function openCart(store: Store, cartId: string | undefined | null): Cart | null {
  const cart = cartId ? store.carts.get(cartId) : undefined
  return cart && !cart.locked ? cart : null
}

/** Adds to the shopper's cart; starts a new one when the cookie has none or its cart was already paid. */
export function addToCart(store: Store, cartId: string | undefined | null, sku: string, quantity: number, now: Date, ctx?: PurchaseContext, attribution?: { code: string; session: string } | null): Result<{ cart_id: string }> {
  const blocked = checkAddToCart(store, ctx, now) // only while a launch is on
  if (blocked.length > 0) return { ok: false, errors: blocked }
  const cart = openCart(store, cartId) ?? createCart(store, now)
  const r = addProducts(store, cart.id, [{ sku, quantity }], now)
  if (!r.ok) return r
  // the first thing put in the cart after a tracked link was opened: the cart takes the link's attribution (once, and only for a clip that still counts)
  attributeCart(store, cart.id, attribution?.code, now, attribution?.session)
  return { ok: true, value: { cart_id: cart.id } }
}

export const setQuantity = updateItem
export const removeLine = removeItem
export const applyCouponCode = applyCoupon
export const setEmail = setGuestEmail

/** `count` null (or 1) goes back to paying in full. */
export function chooseInstallments(store: Store, cartId: string, count: number | null, now: Date): Result<Cart> {
  if (count === null || count === 1) return clearInstallments(store, cartId, now)
  const r = setInstallmentsOnCart(store, cartId, count, now)
  if (!r.ok) return r
  return { ok: true, value: store.carts.get(cartId) as Cart }
}

/** What „Continuă spre plată” checks before it sends the shopper on. */
export function readyForPayment(store: Store, cartId: string | undefined | null, now: Date): Result<{ cart_id: string }> {
  const cart = openCart(store, cartId)
  if (!cart || cart.items.length === 0) return { ok: false, errors: [{ code: 'EMPTY_CART', message: 'Coșul este gol.' }] }
  if (!cart.email) return { ok: false, errors: [{ code: 'EMAIL_REQUIRED', message: 'Adaugă o adresă de e-mail înainte de plată.' }] }
  const errors: UserError[] = []
  for (const i of cart.items) {
    const p = store.products.get(i.sku)
    if (!p || p.price === null) errors.push({ code: 'NOT_PURCHASABLE', message: `${p?.name ?? i.sku} nu se poate cumpăra.` })
    else if (i.quantity > p.stock) errors.push({ code: 'OUT_OF_STOCK', message: `Stoc insuficient pentru ${p.name}.` })
  }
  const code = cart.applied_coupons[0]
  const couponError = code ? couponProblem(store, code, now) : null
  if (couponError) errors.push(couponError)
  if (cart.installments_count !== null && !installmentOptions(store, cart, now).options.some((o) => o.count === cart.installments_count)) {
    errors.push({ code: 'INSTALLMENTS_NOT_AVAILABLE', message: `Plata în ${cart.installments_count} rate nu mai este disponibilă pentru acest coș.` })
  }
  return errors.length > 0 ? { ok: false, errors } : { ok: true, value: { cart_id: cart.id } }
}

/** The simulated payment: places the order. Nothing is charged. A second call returns the same order. */
export function payAndPlace(store: Store, cartId: string | undefined | null, now: Date, ctx?: PurchaseContext): Result<{ order_number: string }> {
  if (!cartId) return { ok: false, errors: [{ code: 'CART_NOT_FOUND', message: 'Nu ai niciun coș.' }] }
  const blocked = checkPlaceOrder(store, cartId, ctx, now) // only while a launch is on
  if (blocked.length > 0) return { ok: false, errors: blocked }
  const r = placeOrder(store, cartId, now)
  return r.ok ? { ok: true, value: { order_number: r.value.order.order_number } } : r
}

export interface OrderView {
  order: Order
  /** The clip this order came through, when it came through a tracked link. */
  via_clip: { song: string; artist: string } | null
  lines: { name: string; quantity: number; unit_price: Bani }[]
  tickets: { barcode: string; name: string }[]
  plan: InstallmentPlan | null
}

/** The order summary with a „Biletul meu” link for each ticket issued. */
export function orderView(store: Store, orderNumber: string, now: Date): OrderView | null {
  const order = store.orders.get(orderNumber)
  if (!order) return null
  const tickets: Ticket[] = [...store.tickets.values()].filter((t) => t.order_increment_id === orderNumber).sort((a, b) => a.entity_id - b.entity_id)
  const via = order.attribution ? store.studioClips.get(order.attribution.clip_id) : undefined
  return {
    order,
    via_clip: via ? { song: via.track, artist: via.artist_name } : null,
    lines: order.items.map((i) => {
      const p = store.products.get(i.sku)
      return { name: p?.name ?? i.sku, quantity: i.quantity, unit_price: p?.price ?? 0 }
    }),
    tickets: tickets.map((t) => ({ barcode: t.barcode, name: t.name })),
    plan: planForOrder(store, orderNumber, now),
  }
}

/** Marketing consent is a choice at checkout: it goes to the journal, not into the cart. */
export function recordMarketingConsent(store: Store, cartId: string, consent: boolean, now: Date): void {
  append(store, { type: 'cart.marketing_consent', actor: null, subject: `cart:${cartId}`, data: { consent }, synthetic: true }, now)
}
