import { beforeEach, describe, expect, it } from 'vitest'
import { list } from '../../src/domain/journal'
import { ticketsForCustomer } from '../../src/domain/orders'
import type { Store } from '../../src/domain/store'
import { addToCart, applyCouponCode, cartView, chooseInstallments, openCart, orderView, payAndPlace, readyForPayment, removeLine, setEmail, setQuantity } from '../../src/lib/shop'
import { createSeededStore } from '../../src/twin/context'

const NOW = new Date('2026-11-26T12:00:00Z')
const GA = 'BEACHPLEASE_2027_GA'
const CAMPING = 'BEACHPLEASE_2027_CMP_CAMPING_PLACE'

let store: Store
beforeEach(() => {
  store = createSeededStore()
})

/** The sequence of calls the shop pages make, in the order a shopper triggers them. */
describe('cumpărare cap-coadă prin funcțiile paginilor', () => {
  it('două bilete și o cazare, cu cupon, ajung la comandă și la bilete', () => {
    let cookie: string | undefined
    for (const [sku, qty] of [[GA, 1], [GA, 1], [CAMPING, 1]] as const) {
      const r = addToCart(store, cookie, sku, qty, NOW)
      if (!r.ok) throw new Error(r.errors[0].message)
      cookie = r.value.cart_id
    }
    const open = openCart(store, cookie)!
    expect(open.items.map((i) => [i.sku, i.quantity])).toEqual([[GA, 2], [CAMPING, 1]])

    // the stepper
    const plus = setQuantity(store, open.id, open.items[0].uid, 3, NOW)
    expect(plus.ok).toBe(true)
    const minus = setQuantity(store, open.id, open.items[0].uid, 2, NOW)
    expect(minus.ok).toBe(true)

    expect(applyCouponCode(store, open.id, 'andru27', NOW).ok).toBe(true)
    expect(setEmail(store, open.id, 'Cumparator.Test@example.test', NOW).ok).toBe(true)

    const view = cartView(store, openCart(store, cookie)!, NOW)
    expect(view.coupons).toEqual(['ANDRU27'])
    expect(view.totals.subtotal).toBe(2 * 87555 + 40875)
    expect(view.totals.booking_fee).toBe(2 * 10000)
    // ANDRU27 is a demo code worth 10% of the subtotal; the booking fee is not discounted
    expect(view.totals.discount).toBe(Math.round(view.totals.subtotal * 0.1))
    expect(view.totals.grand_total).toBe(view.totals.subtotal - view.totals.discount + view.totals.booking_fee)

    expect(readyForPayment(store, cookie, NOW).ok).toBe(true)
    const stockBefore = store.products.get(GA)!.stock
    const paid = payAndPlace(store, cookie, NOW)
    if (!paid.ok) throw new Error(paid.errors[0].message)

    const summary = orderView(store, paid.value.order_number, NOW)!
    expect(summary.order.email).toBe('cumparator.test@example.test')
    expect(summary.order.totals.grand_total).toBe(view.totals.grand_total)
    expect(summary.order.coupon_owner).toBe('fan:demo')
    expect(summary.lines.map((l) => [l.quantity])).toEqual([[2], [1]])
    expect(summary.tickets).toHaveLength(2) // cazarea nu e bilet
    expect(summary.plan).toBeNull()
    for (const t of summary.tickets) expect(store.tickets.get(t.barcode)?.customer_email).toBe('cumparator.test@example.test')
    expect(ticketsForCustomer(store, 'cumparator.test@example.test')).toHaveLength(2)
    expect(store.products.get(GA)!.stock).toBe(stockBefore - 2)
    expect(list(store, { type: 'order.placed' })).toHaveLength(1)

    // a second click on „Plătește” returns the same order and issues nothing more
    const again = payAndPlace(store, cookie, NOW)
    expect(again).toEqual(paid)
    expect(store.tickets.size).toBe(2)

    // after the order the cookie's cart is closed: the next add starts a new one
    expect(openCart(store, cookie)).toBeNull()
    const next = addToCart(store, cookie, GA, 1, NOW)
    expect(next.ok && next.value.cart_id).not.toBe(cookie)
  })

  it('plata în rate dă un plan cu prima rată plătită', () => {
    const r = addToCart(store, undefined, GA, 1, NOW)
    if (!r.ok) throw new Error('add')
    const id = r.value.cart_id
    setEmail(store, id, 'rate@example.test', NOW)
    const count = cartView(store, openCart(store, id)!, NOW).installments.options.at(-1)!.count
    expect(chooseInstallments(store, id, count, NOW).ok).toBe(true)
    const paid = payAndPlace(store, id, NOW)
    if (!paid.ok) throw new Error('pay')
    const summary = orderView(store, paid.value.order_number, NOW)!
    expect(summary.plan?.installments_count).toBe(count)
    expect(summary.plan?.paid_count).toBe(1)
    expect(summary.tickets).toHaveLength(1)
  })

  it('o plată fără e-mail sau cu coș gol nu produce nimic', () => {
    expect(payAndPlace(store, undefined, NOW).ok).toBe(false)
    const r = addToCart(store, undefined, GA, 1, NOW)
    if (!r.ok) throw new Error('add')
    const noMail = payAndPlace(store, r.value.cart_id, NOW)
    expect(!noMail.ok && noMail.errors[0].code).toBe('EMAIL_REQUIRED')
    removeLine(store, r.value.cart_id, store.carts.get(r.value.cart_id)!.items[0].uid, NOW)
    setEmail(store, r.value.cart_id, 'x@example.test', NOW)
    const empty = payAndPlace(store, r.value.cart_id, NOW)
    expect(!empty.ok && empty.errors[0].code).toBe('EMPTY_CART')
    expect(store.orders.size).toBe(0)
    expect(store.tickets.size).toBe(0)
  })

  it('comandă necunoscută: fără rezumat', () => {
    expect(orderView(store, 'SCN-999999', NOW)).toBeNull()
  })
})
