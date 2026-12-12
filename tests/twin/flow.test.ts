import { describe, expect, it } from 'vitest'
import { list } from '../../src/domain/journal'
import { getFan } from '../../src/domain/spine/fans'
import { createSeededStore } from '../../src/twin/context'
import { createTwinYoga } from '../../src/twin/yoga'

describe('end-to-end flow through GraphQL only', () => {
  it('cart to order to tickets, idempotent on retry', async () => {
    const store = createSeededStore()
    const yoga = createTwinYoga(store, () => new Date('2026-12-01T10:00:00Z'))
    const gql = async (query: string, variables?: Record<string, unknown>) =>
      (await (
        await yoga.fetch('http://twin.test/api/graphql', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ query, variables }),
        })
      ).json()) as { data: Record<string, any>; errors?: unknown[] } // eslint-disable-line @typescript-eslint/no-explicit-any

    const cartId = (await gql(`mutation { eps_createEmptyCart }`)).data.eps_createEmptyCart
    const add = await gql(
      `mutation($c:String!){ eps_addProductsToCart(cartId:$c, cartItems:[{sku:"BEACHPLEASE_2027_GA", quantity:2}]){ user_errors{ code } } }`,
      { c: cartId },
    )
    expect(add.data.eps_addProductsToCart.user_errors).toEqual([])
    const mail = await gql(`mutation($c:String!){ eps_setGuestEmailOnCart(cartId:$c, email:"ana@example.test"){ user_errors{ code } } }`, { c: cartId })
    expect(mail.data.eps_setGuestEmailOnCart.user_errors).toEqual([])
    const coupon = await gql(`mutation($c:String!){ eps_applyCouponToCart(cartId:$c, code:"ANDRU27"){ cart{ applied_coupons{ code } } user_errors{ code } } }`, { c: cartId })
    expect(coupon.data.eps_applyCouponToCart.cart.applied_coupons).toEqual([{ code: 'ANDRU27' }])

    const PLACE = `mutation($c:String!){ eps_placeRedirectPaymentOrder(cartId:$c){ order{ order_number coupon_owner } redirect_url user_errors{ code } } }`
    const first = (await gql(PLACE, { c: cartId })).data.eps_placeRedirectPaymentOrder
    expect(first.user_errors).toEqual([])
    expect(first.order.coupon_owner).toBe('fan:demo')
    expect(first.redirect_url).toBe(`/plata-simulata?order=${first.order.order_number}`)

    const tickets = (await gql(`{ customerTickets(email:"ana@example.test"){ barcode checkin_deadline } }`)).data.customerTickets
    expect(tickets).toHaveLength(2)
    for (const t of tickets) expect(t.checkin_deadline).not.toBeNull()

    const second = (await gql(PLACE, { c: cartId })).data.eps_placeRedirectPaymentOrder
    expect(second.order.order_number).toBe(first.order.order_number)
    expect((await gql(`{ customerTickets(email:"ana@example.test"){ barcode } }`)).data.customerTickets).toHaveLength(2)

    // the spine saw the same purchase
    expect(getFan(store, 'ana@example.test')!.ticket_barcodes).toHaveLength(2)
    expect(list(store, { type: 'order.placed' })).toHaveLength(1)
  })
})
