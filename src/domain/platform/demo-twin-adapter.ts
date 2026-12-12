import type { Store } from '../store'
import type { Cart, InstallmentPlan, Order, Product, Ticket } from '../types'
import { standInCustomerRef } from './customer-ref'
import type { TicketingPort } from './port'

/**
 * STAND-IN for the organiser's ticketing platform. It serves the invented demo data that Scena itself keeps (a public catalogue snapshot,
 * test carts, orders and tickets marked `synthetic`), straight from the store the stand-in shop writes. Nothing here talks to any outside
 * platform. A real adapter implements `TicketingPort` against their system; nothing that reads through the port changes.
 */
export class DemoTwinAdapter implements TicketingPort {
  constructor(private readonly store: Store) {}

  products(): Product[] {
    return [...this.store.products.values()]
  }
  product(sku: string): Product | undefined {
    return this.store.products.get(sku)
  }
  hasProduct(sku: string): boolean {
    return this.store.products.has(sku)
  }
  productCount(): number {
    return this.store.products.size
  }

  cart(cartId: string): Cart | undefined {
    return this.store.carts.get(cartId)
  }
  carts(): Cart[] {
    return [...this.store.carts.values()]
  }

  order(orderNumber: string): Order | undefined {
    return this.store.orders.get(orderNumber)
  }
  orders(): Order[] {
    return [...this.store.orders.values()]
  }
  orderCount(): number {
    return this.store.orders.size
  }

  ticket(barcode: string): Ticket | undefined {
    return this.store.tickets.get(barcode)
  }
  tickets(): Ticket[] {
    return [...this.store.tickets.values()]
  }
  ticketsOfOrder(orderNumber: string): Ticket[] {
    return [...this.store.tickets.values()].filter((t) => t.order_increment_id === orderNumber)
  }
  ticketCount(): number {
    return this.store.tickets.size
  }

  couponOwner(code: string): string | undefined {
    return this.store.coupons.get(code)
  }
  hasCoupon(code: string): boolean {
    return this.store.coupons.has(code)
  }
  couponCodeOf(owner: string): string | null {
    for (const [code, o] of this.store.coupons.entries()) if (o === owner) return code
    return null
  }

  installmentPlan(planId: string): InstallmentPlan | undefined {
    return this.store.installmentPlans.get(planId)
  }

  customerByRef(customerRef: string): { email: string } | undefined {
    for (const o of this.store.orders.values()) if (standInCustomerRef(o.email) === customerRef) return { email: o.email.trim().toLowerCase() }
    return undefined
  }
}
