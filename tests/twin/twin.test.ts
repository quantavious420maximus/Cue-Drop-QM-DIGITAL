import { beforeEach, describe, expect, it } from 'vitest'
import { list } from '../../src/domain/journal'
import type { Store } from '../../src/domain/store'
import { createSeededStore } from '../../src/twin/context'
import { createTwinYoga } from '../../src/twin/yoga'

const gaSku = 'BEACHPLEASE_2027_GA'
const partySku = 'BEACHPLEASE_BP_PARTY_1911_GA'

let store: Store
let yoga: ReturnType<typeof createTwinYoga>

// Calls the yoga instance in-process: no network involved.
async function gql(query: string, variables?: Record<string, unknown>) {
  const res = await yoga.fetch('http://twin.test/api/graphql', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  })
  return (await res.json()) as { data: Record<string, any>; errors?: unknown[] } // eslint-disable-line @typescript-eslint/no-explicit-any
}

const ADD = `mutation($c:String!,$i:[eps_CartItemInput!]!){ eps_addProductsToCart(cartId:$c,cartItems:$i){ cart{ id total_quantity prices{ grand_total{ value currency } booking_fee } items{ uid quantity } } user_errors{ code } } }`

beforeEach(() => {
  store = createSeededStore()
  yoga = createTwinYoga(store, () => new Date('2026-12-01T10:00:00Z'))
})

describe('twin: catalogue and config', () => {
  it('serves the 26 seed products and the store config', async () => {
    const products = (await gql(`{ currentStoreProducts { sku price fee_amount installments_max_count } }`)).data.currentStoreProducts
    expect(products).toHaveLength(26)
    expect(products.find((p: { sku: string }) => p.sku === gaSku)).toEqual({ sku: gaSku, price: 875.55, fee_amount: 100, installments_max_count: 8 })
    expect((await gql(`{ storeConfig { enableRefund base_currency_code } }`)).data.storeConfig).toEqual({ enableRefund: false, base_currency_code: 'RON' })
  })

  it('keeps sold-out and unpriced products visible', async () => {
    const products = (await gql(`{ currentStoreProducts { sku price stock } }`)).data.currentStoreProducts
    expect(products.find((p: { sku: string }) => p.sku === partySku).stock).toBe(0)
    expect(products.some((p: { price: number | null }) => p.price === null)).toBe(true)
  })
})

describe('twin: cart', () => {
  it('totals 3 x GA as 2926.65 RON (Review Focus 4)', async () => {
    const cartId = (await gql(`mutation { eps_createEmptyCart }`)).data.eps_createEmptyCart
    const add = await gql(ADD, { c: cartId, i: [{ sku: gaSku, quantity: 3 }] })
    expect(add.data.eps_addProductsToCart.cart.total_quantity).toBe(3)
    expect(add.data.eps_addProductsToCart.cart.prices).toEqual({ grand_total: { value: 2926.65, currency: 'RON' }, booking_fee: 300 })
    const read = await gql(`query($c:String!){ eps_cart(cart_id:$c){ total_quantity prices{ platform_fee installment_fee } applied_coupons{ code } } }`, { c: cartId })
    expect(read.data.eps_cart).toEqual({ total_quantity: 3, prices: { platform_fee: 0, installment_fee: 0 }, applied_coupons: [] })
  })

  it('answers errors in user_errors, never as thrown errors (Review Focus 3)', async () => {
    const bad = await gql(ADD, { c: 'nope', i: [{ sku: gaSku, quantity: 1 }] })
    expect(bad.errors).toBeUndefined()
    expect(bad.data.eps_addProductsToCart.cart).toBeNull()
    expect(bad.data.eps_addProductsToCart.user_errors[0].code).toBe('CART_NOT_FOUND')
    const ghost = await gql(`mutation($c:String!){ eps_applyCouponToCart(cartId:$c, code:"GHOST"){ user_errors{ code } } }`, { c: 'nope' })
    expect(ghost.errors).toBeUndefined()
    const place = await gql(`mutation { eps_placeRedirectPaymentOrder(cartId:"nope"){ order{ order_number } user_errors{ code } } }`)
    expect(place.errors).toBeUndefined()
    expect(place.data.eps_placeRedirectPaymentOrder.user_errors[0].code).toBe('CART_NOT_FOUND')
    expect((await gql(`{ eps_cart(cart_id:"nope"){ id } }`)).data.eps_cart).toBeNull()
  })

  it('rejects zero, negative, fractional and oversized quantities, cart unchanged (Review Focus 2)', async () => {
    const cartId = (await gql(`mutation { eps_createEmptyCart }`)).data.eps_createEmptyCart
    for (const quantity of [0, -1, 1.5, 501]) {
      const r = await gql(ADD, { c: cartId, i: [{ sku: gaSku, quantity }] })
      expect(r.errors).toBeUndefined()
      expect(r.data.eps_addProductsToCart.user_errors).toHaveLength(1)
      expect(r.data.eps_addProductsToCart.cart.total_quantity).toBe(0)
    }
    const ok = await gql(ADD, { c: cartId, i: [{ sku: gaSku, quantity: 2 }] })
    const uid = ok.data.eps_addProductsToCart.cart.items[0].uid
    const upd = await gql(`mutation($c:String!,$u:String!){ eps_updateCartItems(cartId:$c, uid:$u, quantity:0){ cart{ total_quantity } user_errors{ code } } }`, { c: cartId, u: uid })
    expect(upd.data.eps_updateCartItems.user_errors[0].code).toBe('BAD_QUANTITY')
    expect(upd.data.eps_updateCartItems.cart.total_quantity).toBe(2)
  })

  it('refuses a product with stock 0 (Review Focus 5)', async () => {
    const cartId = (await gql(`mutation { eps_createEmptyCart }`)).data.eps_createEmptyCart
    const r = await gql(ADD, { c: cartId, i: [{ sku: partySku, quantity: 1 }] })
    expect(r.data.eps_addProductsToCart.user_errors[0].code).toBe('OUT_OF_STOCK')
  })

  it('updates, removes, sets e-mail and applies coupons', async () => {
    const cartId = (await gql(`mutation { eps_createEmptyCart }`)).data.eps_createEmptyCart
    const uid = (await gql(ADD, { c: cartId, i: [{ sku: gaSku, quantity: 1 }] })).data.eps_addProductsToCart.cart.items[0].uid
    const upd = await gql(`mutation($c:String!,$u:String!){ eps_updateCartItems(cartId:$c, uid:$u, quantity:4){ cart{ total_quantity } } }`, { c: cartId, u: uid })
    expect(upd.data.eps_updateCartItems.cart.total_quantity).toBe(4)
    const mail = await gql(`mutation($c:String!){ eps_setGuestEmailOnCart(cartId:$c, email:"ana@example.test"){ cart{ email } user_errors{ code } } }`, { c: cartId })
    expect(mail.data.eps_setGuestEmailOnCart.cart.email).toBe('ana@example.test')
    const badMail = await gql(`mutation($c:String!){ eps_setGuestEmailOnCart(cartId:$c, email:"x"){ user_errors{ code } } }`, { c: cartId })
    expect(badMail.data.eps_setGuestEmailOnCart.user_errors[0].code).toBe('BAD_EMAIL')
    const coupon = await gql(`mutation($c:String!){ eps_applyCouponToCart(cartId:$c, code:"andru27"){ cart{ applied_coupons{ code } } } }`, { c: cartId })
    expect(coupon.data.eps_applyCouponToCart.cart.applied_coupons).toEqual([{ code: 'ANDRU27' }])
    const rm = await gql(`mutation($c:String!,$u:String!){ eps_removeItemFromCart(cartId:$c, uid:$u){ cart{ total_quantity } } }`, { c: cartId, u: uid })
    expect(rm.data.eps_removeItemFromCart.cart.total_quantity).toBe(0)
  })
})

describe('twin: order, tickets, instalments, wristband', () => {
  it('places an order once (Review Focus 1) and exposes the tickets', async () => {
    const cartId = (await gql(`mutation { eps_createEmptyCart }`)).data.eps_createEmptyCart
    await gql(ADD, { c: cartId, i: [{ sku: gaSku, quantity: 2 }] })
    await gql(`mutation($c:String!){ eps_setGuestEmailOnCart(cartId:$c, email:"ana@example.test"){ user_errors{ code } } }`, { c: cartId })
    const PLACE = `mutation($c:String!){ eps_placeRedirectPaymentOrder(cartId:$c){ order{ order_number grand_total{ value currency } } redirect_url user_errors{ code } } }`
    const first = (await gql(PLACE, { c: cartId })).data.eps_placeRedirectPaymentOrder
    const second = (await gql(PLACE, { c: cartId })).data.eps_placeRedirectPaymentOrder
    expect(first.user_errors).toEqual([])
    expect(first.order.grand_total).toEqual({ value: 1951.1, currency: 'RON' })
    expect(second.order.order_number).toBe(first.order.order_number)
    expect(list(store, { type: 'order.placed' })).toHaveLength(1)
    const tickets = (await gql(`{ customerTickets(email:"ana@example.test"){ barcode mapping_name checkin_deadline checkin_fee_amount available_upgrades{ to_product_name upgrade_price } } }`)).data.customerTickets
    expect(tickets).toHaveLength(2)
    expect(tickets[0].checkin_fee_amount).toBe(75)
    expect(tickets[0].available_upgrades.length).toBeGreaterThan(0)
  })

  it('serves instalment options and wristband transactions', async () => {
    const cartId = (await gql(`mutation { eps_createEmptyCart }`)).data.eps_createEmptyCart
    await gql(ADD, { c: cartId, i: [{ sku: gaSku, quantity: 1 }] })
    const o = (await gql(`query($c:String!){ installmentOptionsForCart(cart_id:$c){ available max_installments options{ count installment_amount schedule{ installment_number amount due_date } } } }`, { c: cartId })).data.installmentOptionsForCart
    expect(o.available).toBe(true)
    expect(o.max_installments).toBe(8)
    // from 2026-12-01 the 8th instalment would fall after 2027-06-21, so 8 is not offered but 7 is
    expect(o.options.some((x: { count: number }) => x.count === 8)).toBe(false)
    expect(o.options.find((x: { count: number }) => x.count === 7).schedule[0].due_date).toBe('2026-12-01')
    const none = (await gql(`{ installmentOptionsForCart(cart_id:"nope"){ available options{ count } } }`)).data.installmentOptionsForCart
    expect(none).toEqual({ available: false, options: [] })
    const w = (await gql(`{ getWristbandTransactions(serial:"DEMO-0001"){ vendor amount action date time } }`)).data.getWristbandTransactions
    expect(w.length).toBeGreaterThan(3)
    expect((await gql(`{ getWristbandTransactions(serial:"X"){ vendor } }`)).data.getWristbandTransactions).toEqual([])
  })
})
