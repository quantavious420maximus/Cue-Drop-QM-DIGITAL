import { describe, expect, it } from 'vitest'
import seed from '../../seed/bp-catalog.json'
import { addProducts, createCart, setGuestEmail } from '../../src/domain/cart'
import { loadSeed } from '../../src/domain/catalog'
import { DEMO_COUPON, createSeededStore } from '../../src/domain/demo-data'
import { setInstallmentsOnCart } from '../../src/domain/installments'
import { placeOrder } from '../../src/domain/orders'
import { ticketing, type TicketingPort } from '../../src/domain/platform'
import { DemoTwinAdapter } from '../../src/domain/platform/demo-twin-adapter'
import { standInCustomerRef } from '../../src/domain/platform/customer-ref'
import { PlatformAdapter } from '../../src/domain/platform/platform-adapter'
import { createMemoryStore, type Store } from '../../src/domain/store'

const now = new Date('2026-11-10T10:00:00Z')

/** A store with the demo data and one more order bought in instalments, so every kind of record exists. */
function fixture(): Store {
  const store = createSeededStore(createMemoryStore(), now)
  const cart = createCart(store, now)
  addProducts(store, cart.id, [{ sku: 'BEACHPLEASE_2027_GA', quantity: 2 }], now)
  setGuestEmail(store, cart.id, 'contract@example.test', now)
  setInstallmentsOnCart(store, cart.id, 4, now)
  const placed = placeOrder(store, cart.id, now)
  expect(placed.ok).toBe(true)
  return store
}

/** What any implementation of the port must do. Written against the interface only: a real adapter has to pass the same lines with its own fixture. */
function portContract(name: string, make: () => TicketingPort) {
  describe(`TicketingPort: ${name}`, () => {
    const port = make()

    it('lists and counts agree', () => {
      expect(port.products().length).toBe(port.productCount())
      expect(port.orders().length).toBe(port.orderCount())
      expect(port.tickets().length).toBe(port.ticketCount())
      expect(port.productCount()).toBeGreaterThan(0)
      expect(port.orderCount()).toBeGreaterThan(0)
      expect(port.ticketCount()).toBeGreaterThan(0)
    })

    it('every listed record is found again by its key', () => {
      for (const p of port.products()) {
        expect(port.product(p.sku)).toEqual(p)
        expect(port.hasProduct(p.sku)).toBe(true)
      }
      for (const o of port.orders()) expect(port.order(o.order_number)).toEqual(o)
      for (const t of port.tickets()) expect(port.ticket(t.barcode)).toEqual(t)
      for (const c of port.carts()) expect(port.cart(c.id)).toEqual(c)
    })

    it('a key that is not there answers undefined or false, and never throws', () => {
      expect(port.product('NU-EXISTA')).toBeUndefined()
      expect(port.hasProduct('NU-EXISTA')).toBe(false)
      expect(port.order('SCN-999999')).toBeUndefined()
      expect(port.ticket('NU-EXISTA')).toBeUndefined()
      expect(port.cart('nu-exista')).toBeUndefined()
      expect(port.couponOwner('NU-EXISTA')).toBeUndefined()
      expect(port.hasCoupon('NU-EXISTA')).toBe(false)
      expect(port.installmentPlan('PLAN-NU-EXISTA')).toBeUndefined()
    })

    it('the tickets of an order are the tickets that name the order, and together they are every ticket', () => {
      let seen = 0
      for (const o of port.orders()) {
        const ts = port.ticketsOfOrder(o.order_number)
        for (const t of ts) expect(t.order_increment_id).toBe(o.order_number)
        seen += ts.length
      }
      expect(seen).toBe(port.ticketCount())
      expect(port.ticketsOfOrder('SCN-999999')).toEqual([])
    })

    it('a coupon code and its owner point at each other', () => {
      const owner = port.couponOwner(DEMO_COUPON)
      expect(owner).toBeDefined()
      expect(port.hasCoupon(DEMO_COUPON)).toBe(true)
      expect(port.couponCodeOf(owner as string)).toBe(DEMO_COUPON)
      expect(port.couponCodeOf('nimeni')).toBeNull()
    })

    it('a customer_ref names the buyer of an order, and a ref nobody has answers undefined', () => {
      const order = port.orders()[0]
      const ref = standInCustomerRef(order.email)
      expect(port.customerByRef(ref)).toEqual({ email: order.email.trim().toLowerCase() })
      expect(port.customerByRef(standInCustomerRef('nimeni@example.test'))).toBeUndefined()
      expect(port.customerByRef('')).toBeUndefined()
      expect(port.customerByRef(order.email)).toBeUndefined()
    })

    it('a plan is found by its id', () => {
      const plan = port.installmentPlan('PLAN-' + port.orders().find((o) => port.installmentPlan(`PLAN-${o.order_number}`))?.order_number)
      expect(plan?.installments_count).toBe(4)
    })
  })
}

portContract('DemoTwinAdapter over the seeded demo store', () => new DemoTwinAdapter(fixture()))
portContract('ticketing(store), the one place that picks the adapter', () => ticketing(fixture()))

describe('DemoTwinAdapter serves exactly what the store holds', () => {
  const store = fixture()
  const port = new DemoTwinAdapter(store)

  it('same records, same order, same objects', () => {
    expect(port.products()).toEqual([...store.products.values()])
    expect(port.carts()).toEqual([...store.carts.values()])
    expect(port.orders()).toEqual([...store.orders.values()])
    expect(port.tickets()).toEqual([...store.tickets.values()])
    expect(port.orders()[0]).toBe([...store.orders.values()][0])
    expect(port.ticketCount()).toBe(store.tickets.size)
  })

  it('sees a change made in the store afterwards (it is a view, not a copy)', () => {
    const before = port.orderCount()
    const cart = createCart(store, now)
    addProducts(store, cart.id, [{ sku: 'BEACHPLEASE_2027_GA', quantity: 1 }], now)
    setGuestEmail(store, cart.id, 'dupa@example.test', now)
    expect(placeOrder(store, cart.id, now).ok).toBe(true)
    expect(port.orderCount()).toBe(before + 1)
  })

  it('the catalogue seed alone gives products and no order', () => {
    const bare = createMemoryStore()
    loadSeed(bare, seed)
    const p = ticketing(bare)
    expect(p.productCount()).toBeGreaterThan(0)
    expect(p.orderCount()).toBe(0)
    expect(p.orders()).toEqual([])
    expect(p.tickets()).toEqual([])
  })
})

describe('PlatformAdapter, the empty place for their platform', () => {
  const port = new PlatformAdapter()
  const calls: [string, () => unknown][] = [
    ['products', () => port.products()],
    ['product', () => port.product('x')],
    ['hasProduct', () => port.hasProduct('x')],
    ['productCount', () => port.productCount()],
    ['cart', () => port.cart('x')],
    ['carts', () => port.carts()],
    ['order', () => port.order('x')],
    ['orders', () => port.orders()],
    ['orderCount', () => port.orderCount()],
    ['ticket', () => port.ticket('x')],
    ['tickets', () => port.tickets()],
    ['ticketsOfOrder', () => port.ticketsOfOrder('x')],
    ['ticketCount', () => port.ticketCount()],
    ['couponOwner', () => port.couponOwner('x')],
    ['hasCoupon', () => port.hasCoupon('x')],
    ['couponCodeOf', () => port.couponCodeOf('x')],
    ['installmentPlan', () => port.installmentPlan('x')],
    ['customerByRef', () => port.customerByRef('x')],
  ]

  it.each(calls)('%s says "neconectat" and invents nothing', (_name, call) => {
    expect(call).toThrow('neconectat')
  })

  it('answers every method the port has', () => {
    const methods = Object.getOwnPropertyNames(DemoTwinAdapter.prototype).filter((m) => m !== 'constructor')
    expect(calls.map(([n]) => n).sort()).toEqual(methods.sort())
  })
})
