import { carriedAttribution } from './bucla/attribution'
import { cartTotals, couponProblem } from './cart'
import { cartCoupon, couponDef, DEMO_PROMO_OWNER } from './coupons'
import { append } from './journal'
import { createPlan } from './installment-plans'
import { installmentOptions } from './installments'
import { feeFor } from './money'
import { upsertFan } from './spine/fans'
import type { Store } from './store'
import type { Bani, Order, Product, Result, Ticket } from './types'

export type { Order, Ticket }

type Err = { code: string; message: string }

const fail = <T>(...errors: Err[]): Result<T> => ({ ok: false, errors })

const CHECKIN_FEE: Bani = 7500
const DEADLINE_DAYS_BEFORE = 30
const UPGRADE_PRODUCT_SKU = 'TICKET-UPGRADE'
const DEFAULT_UPGRADE_FEE_PERCENT = 30

/** `YYYY-MM-DD` minus `days`, in UTC. */
function daysBefore(isoDate: string | null, days: number): string | null {
  if (!isoDate) return null
  const d = new Date(`${isoDate}T00:00:00Z`)
  if (Number.isNaN(d.getTime())) return null
  d.setUTCDate(d.getUTCDate() - days)
  return d.toISOString().slice(0, 10)
}

function upgradesFor(store: Store, product: Product): Ticket['available_upgrades'] {
  if (product.price === null) return []
  const feeProduct = store.products.get(UPGRADE_PRODUCT_SKU)
  const percent = feeProduct?.fee_type === 'percent' ? feeProduct.fee_amount : DEFAULT_UPGRADE_FEE_PERCENT
  const basePrice = product.price
  return [...store.products.values()]
    .filter(
      (p) =>
        p.ticket_group === 'tickets' &&
        p.sku !== product.sku &&
        (p.store_code ?? 'bp') === (product.store_code ?? 'bp') &&
        p.access_right_date_start === product.access_right_date_start &&
        p.price !== null &&
        p.price > basePrice,
    )
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((p) => {
      const diff = (p.price as Bani) - basePrice
      return {
        to_mapping: p.sku,
        to_product_name: p.name,
        upgrade_price: diff + feeFor({ price: diff, fee_type: 'percent', fee_amount: percent }),
      }
    })
}

export function placeOrder(
  store: Store,
  cartId: string,
  now: Date,
): Result<{ order: Order; redirect_url: string }> {
  const cart = store.carts.get(cartId)
  if (!cart) return fail({ code: 'CART_NOT_FOUND', message: `Coșul ${cartId} nu există.` })

  // Idempotent: a repeated call (double click, retry) returns the first order.
  if (cart.order_number) {
    const existing = store.orders.get(cart.order_number)
    if (existing) return { ok: true, value: { order: existing, redirect_url: redirectUrl(existing.order_number) } }
  }
  if (cart.items.length === 0) return fail({ code: 'EMPTY_CART', message: 'Coșul este gol.' })
  if (!cart.email) return fail({ code: 'EMAIL_REQUIRED', message: 'Adaugă o adresă de e-mail înainte de plată.' })

  // Re-check everything before touching state.
  const errors: Err[] = []
  for (const item of cart.items) {
    const product = store.products.get(item.sku)
    if (!product) errors.push({ code: 'PRODUCT_NOT_FOUND', message: `Produsul ${item.sku} nu mai există.` })
    else if (product.price === null) errors.push({ code: 'NOT_PURCHASABLE', message: `${product.name} nu se poate cumpăra.` })
    else if (item.quantity > product.stock) errors.push({ code: 'OUT_OF_STOCK', message: `Stoc insuficient pentru ${product.name}.` })
  }
  // a coupon that ran out or expired while it sat in the cart is refused here, so the order never carries a discount the code no longer gives
  const code = cartCoupon(cart)
  const couponError = code ? couponProblem(store, code, now) : null
  if (couponError) errors.push(couponError)
  if (errors.length > 0) return fail(...errors)

  // A cart on instalments must still be offered that count; the schedule is built from the day of the order.
  const schedule =
    cart.installments_count === null ? null : installmentOptions(store, cart, now).options.find((o) => o.count === cart.installments_count)?.schedule
  if (cart.installments_count !== null && !schedule) {
    return fail({ code: 'INSTALLMENTS_NOT_AVAILABLE', message: `Plata în ${cart.installments_count} rate nu mai este disponibilă pentru acest coș.` })
  }

  const buyer = upsertFan(store, { email: cart.email })
  const issued: string[] = []
  const order_number = `SCN-${String(store.orders.size + 1).padStart(6, '0')}`
  const coupon = code ?? undefined
  const attribution = carriedAttribution(store, cart)
  const order: Order = {
    order_number,
    cart_id: cart.id,
    email: cart.email,
    items: cart.items.map((i) => ({ ...i })),
    totals: cartTotals(store, cart),
    coupon_owner: coupon ? (store.coupons.get(coupon) ?? (couponDef(coupon) ? DEMO_PROMO_OWNER : null)) : null,
    ...(coupon ? { coupon_code: coupon } : {}),
    placed_at: now.toISOString(),
    synthetic: true,
    ...(attribution ? { attribution } : {}),
  }
  store.orders.set(order_number, order)
  store.carts.set(cart.id, { ...cart, locked: true, order_number })
  if (schedule) createPlan(store, order, schedule, now)
  append(store, { type: 'order.placed', actor: cart.email, subject: `order:${order_number}`, data: { total: order.totals.grand_total, ...(coupon ? { coupon, discount: order.totals.discount } : {}) }, synthetic: true }, now)

  for (const item of cart.items) {
    const product = store.products.get(item.sku) as Product
    store.products.set(product.sku, { ...product, stock: product.stock - item.quantity })
    if (product.ticket_group !== 'tickets') continue
    for (let n = 0; n < item.quantity; n++) {
      const ticket: Ticket = {
        entity_id: store.tickets.size + 1,
        barcode: crypto.randomUUID().replaceAll('-', '').slice(0, 16).toUpperCase(),
        order_increment_id: order_number,
        customer_email: cart.email,
        name: product.name,
        mapping_name: product.sku,
        status: 'valid',
        checkin_done: false,
        checkin_deadline: daysBefore(product.access_right_date_start, DEADLINE_DAYS_BEFORE),
        checkin_fee_amount: CHECKIN_FEE,
        allow_personalization: true,
        personalize_deadline: daysBefore(product.access_right_date_start, DEADLINE_DAYS_BEFORE),
        allow_checkin: true,
        can_download: true,
        available_upgrades: upgradesFor(store, product),
        synthetic: true,
      }
      store.tickets.set(ticket.barcode, ticket)
      issued.push(ticket.barcode)
      append(store, { type: 'ticket.issued', actor: null, subject: `ticket:${ticket.barcode}`, data: { order: order_number, sku: product.sku }, synthetic: true }, now)
    }
  }
  upsertFan(store, { email: cart.email, ticket_barcodes: [...new Set([...buyer.ticket_barcodes, ...issued])] })
  return { ok: true, value: { order, redirect_url: redirectUrl(order_number) } }
}

function redirectUrl(orderNumber: string): string {
  return `/plata-simulata?order=${orderNumber}`
}

export function ticketsForCustomer(store: Store, email: string): Ticket[] {
  const wanted = email.trim().toLowerCase()
  return [...store.tickets.values()]
    .filter((t) => t.customer_email.toLowerCase() === wanted)
    .sort((a, b) => a.entity_id - b.entity_id)
}
