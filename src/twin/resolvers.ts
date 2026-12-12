import { checkAddToCart, checkPlaceOrder, type PurchaseContext } from '../domain/antifrauda/gate'
import type { NetworkSummarizer } from '../domain/antifrauda/network-writer'
import { addProducts, applyCoupon, cartTotals, createCart, removeItem, setGuestEmail, updateItem } from '../domain/cart'
import { listProducts, storeConfig } from '../domain/catalog'
import { payInstallmentNow, plansForCustomer } from '../domain/installment-plans'
import { installmentOptions, setInstallmentsOnCart } from '../domain/installments'
import { toRon } from '../domain/money'
import { placeOrder, ticketsForCustomer } from '../domain/orders'
import type { SocialProvider } from '../domain/clipuri/providers'
import type { Extractor } from '../domain/juridic/types'
import type { AsyncOfferWriter } from '../domain/recomandari/offers'
import type { SupportDeps } from '../domain/suport/types'
import type { ResolverOptions } from './options'
import { createScenaResolvers } from './scena-resolvers'
import { createControlResolvers, JSON_SCALAR } from './control-resolvers'
import { createLocatieResolvers } from './locatie-resolvers'
import { createFinanciarResolvers } from './financiar-resolvers'
import { createMesajeResolvers } from './mesaje-resolvers'
import { createStudioResolvers } from './studio-resolvers'
import { createTerenResolvers } from './teren-resolvers'
import { createSigurantaResolvers } from './siguranta-resolvers'
import type { Store } from '../domain/store'
import type { Bani, Cart, InstallmentPlan, Order, Product, Result, Ticket } from '../domain/types'
import { wristbandTransactions } from '../domain/wristband'
import { ticketing } from '../domain/platform'

type UserError = { code: string; message: string }

function errorsOf(r: Result<unknown>): UserError[] {
  return r.ok ? [] : r.errors
}

function money(bani: Bani) {
  return { value: toRon(bani), currency: 'RON' }
}

function mapProduct(p: Product) {
  return { ...p, price: p.price === null ? null : toRon(p.price) }
}

function mapCart(store: Store, cart: Cart) {
  const totals = cartTotals(store, cart)
  return {
    id: cart.id,
    email: cart.email,
    total_quantity: totals.total_quantity,
    applied_coupons: cart.applied_coupons.map((code) => ({ code })),
    items: cart.items.map((i) => ({ uid: i.uid, quantity: i.quantity, product: mapProduct(ticketing(store).product(i.sku) as Product) })),
    prices: {
      grand_total: money(totals.grand_total),
      booking_fee: toRon(totals.booking_fee),
      platform_fee: toRon(totals.platform_fee),
      installment_fee: toRon(totals.installment_fee),
    },
  }
}

function mapTicket(t: Ticket) {
  return {
    ...t,
    checkin_fee_amount: toRon(t.checkin_fee_amount),
    available_upgrades: t.available_upgrades.map((u) => ({ ...u, upgrade_price: toRon(u.upgrade_price) })),
  }
}

function mapPlan(p: InstallmentPlan) {
  return { ...p, total_amount: toRon(p.total_amount), payments: p.payments.map((x) => ({ ...x, amount: toRon(x.amount) })) }
}

function mapOrder(o: Order) {
  return { order_number: o.order_number, email: o.email, grand_total: money(o.totals.grand_total), coupon_owner: o.coupon_owner, placed_at: o.placed_at, synthetic: o.synthetic }
}

/** Thin resolvers: parse input, call the domain, map bani to RON. No business logic here. */
export function createResolvers(store: Store, now: () => Date = () => new Date(), extractor?: Extractor, support?: SupportDeps, providers?: SocialProvider[], offerWriter?: AsyncOfferWriter | null, networkSummarizer?: NetworkSummarizer | null, options: ResolverOptions = {}) {
  const scena = createScenaResolvers(store, now, extractor, support, providers, offerWriter, networkSummarizer, options)
  const control = createControlResolvers(store, now)
  const locatie = createLocatieResolvers(store, now)
  const financiar = createFinanciarResolvers(store, now)
  const mesaje = createMesajeResolvers(store, now)
  const studio = createStudioResolvers(store, now)
  const teren = createTerenResolvers(store, now)
  const siguranta = createSigurantaResolvers(store, now)
  /** Cart payload: the cart as it is now (also after a refused change) plus the user errors. */
  const cartPayload = (cartId: string, r: Result<Cart>) => {
    const cart = r.ok ? r.value : ticketing(store).cart(cartId)
    return { cart: cart ? mapCart(store, cart) : null, user_errors: errorsOf(r) }
  }

  return {
    scena_Network: scena.scena_Network,
    scena_JSON: JSON_SCALAR,
    Query: {
      ...scena.Query,
      ...control.Query,
      ...locatie.Query,
      ...financiar.Query,
      ...mesaje.Query,
      ...studio.Query,
      ...teren.Query,
      ...siguranta.Query,
      currentStoreProducts: () => listProducts(store).map(mapProduct),
      storeConfig: () => storeConfig(),
      eps_cart: (_: unknown, a: { cart_id: string }) => {
        const cart = ticketing(store).cart(a.cart_id)
        return cart ? mapCart(store, cart) : null
      },
      customerTickets: (_: unknown, a: { email: string }) => ticketsForCustomer(store, a.email).map(mapTicket),
      installmentOptionsForCart: (_: unknown, a: { cart_id: string }) => {
        const cart = ticketing(store).cart(a.cart_id)
        const o = cart ? installmentOptions(store, cart, now()) : { available: false, max_installments: 0, options: [] }
        return {
          ...o,
          options: o.options.map((x) => ({
            count: x.count,
            installment_amount: toRon(x.installment_amount),
            schedule: x.schedule.map((s) => ({ ...s, amount: toRon(s.amount) })),
          })),
        }
      },
      customerInstallmentPlans: (_: unknown, a: { email: string }) => plansForCustomer(store, a.email, now()).map(mapPlan),
      getWristbandTransactions: (_: unknown, a: { serial: string }) =>
        wristbandTransactions(store, a.serial).map((t) => ({ ...t, amount: toRon(t.amount) })),
    },
    Mutation: {
      ...scena.Mutation,
      ...control.Mutation,
      ...locatie.Mutation,
      ...mesaje.Mutation,
      ...studio.Mutation,
      ...teren.Mutation,
      ...siguranta.Mutation,
      eps_createEmptyCart: () => createCart(store, now()).id,
      eps_addProductsToCart: (_: unknown, a: { cartId: string; cartItems: { sku: string; quantity: number }[]; context?: PurchaseContext | null }) => {
        const blocked = checkAddToCart(store, a.context, now()) // only while a launch is on
        return cartPayload(a.cartId, blocked.length > 0 ? { ok: false, errors: blocked } : addProducts(store, a.cartId, a.cartItems, now()))
      },
      eps_updateCartItems: (_: unknown, a: { cartId: string; uid: string; quantity: number }) =>
        cartPayload(a.cartId, updateItem(store, a.cartId, a.uid, a.quantity, now())),
      eps_removeItemFromCart: (_: unknown, a: { cartId: string; uid: string }) =>
        cartPayload(a.cartId, removeItem(store, a.cartId, a.uid, now())),
      eps_setGuestEmailOnCart: (_: unknown, a: { cartId: string; email: string }) =>
        cartPayload(a.cartId, setGuestEmail(store, a.cartId, a.email, now())),
      eps_applyCouponToCart: (_: unknown, a: { cartId: string; code: string }) =>
        cartPayload(a.cartId, applyCoupon(store, a.cartId, a.code, now())),
      setInstallmentsOnCart: (_: unknown, a: { cartId: string; installmentsCount: number }) => {
        const r = setInstallmentsOnCart(store, a.cartId, a.installmentsCount, now())
        if (!r.ok) return { success: false, installments_count: null, first_installment_amount: null, schedule: [], user_errors: r.errors }
        return {
          success: true,
          installments_count: r.value.installments_count,
          first_installment_amount: toRon(r.value.first_installment_amount),
          schedule: r.value.schedule.map((x) => ({ ...x, amount: toRon(x.amount) })),
          user_errors: [],
        }
      },
      payInstallmentNow: (_: unknown, a: { planId: string }) => {
        const r = payInstallmentNow(store, a.planId, now())
        return r.ok ? { success: true, plan: mapPlan(r.value), user_errors: [] } : { success: false, plan: null, user_errors: r.errors }
      },
      eps_placeRedirectPaymentOrder: (_: unknown, a: { cartId: string; context?: PurchaseContext | null }) => {
        const blocked = checkPlaceOrder(store, a.cartId, a.context, now()) // only while a launch is on
        if (blocked.length > 0) return { order: null, redirect_url: null, user_errors: blocked }
        const r = placeOrder(store, a.cartId, now())
        return r.ok
          ? { order: mapOrder(r.value.order), redirect_url: r.value.redirect_url, user_errors: [] }
          : { order: null, redirect_url: null, user_errors: r.errors }
      },
    },
  }
}
