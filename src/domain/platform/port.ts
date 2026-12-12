import type { Cart, InstallmentPlan, Order, Product, Ticket } from '../types'

/**
 * The read side of the organiser's ticketing platform, as Scena sees it.
 *
 * In real life the catalogue, the carts, the orders, the tickets and the coupons belong to the platform that already runs the festival's sales.
 * Scena is a layer over it: everything outside `domain/platform/` and the stand-in shop reads those things only through this interface, so a
 * real adapter can replace the demo one without a page or a domain module changing. Today there is exactly one implementation,
 * `DemoTwinAdapter` (a stand-in that serves the invented, public-snapshot data Scena seeds); `PlatformAdapter` is the empty place for the real one.
 *
 * Reads only. The write side (the checkout) stays in the stand-in shop modules until a real platform sandbox exists (CTO audit, "După concurs").
 * Lists come back in the order the platform keeps them (insertion order today), so a caller that took "the first" keeps taking the same one.
 */
export interface TicketingPort {
  /** Every product on sale, in the platform's order. */
  products(): Product[]
  product(sku: string): Product | undefined
  hasProduct(sku: string): boolean
  productCount(): number

  cart(cartId: string): Cart | undefined
  carts(): Cart[]

  order(orderNumber: string): Order | undefined
  orders(): Order[]
  orderCount(): number

  /** By the code the gate reads (the barcode). Exact match; the caller decides about case. */
  ticket(barcode: string): Ticket | undefined
  tickets(): Ticket[]
  /** The tickets of one order (`order_increment_id`), in the platform's order. */
  ticketsOfOrder(orderNumber: string): Ticket[]
  ticketCount(): number

  /** Who a coupon code belongs to (a fan id or an address), by the upper-cased code; undefined when the code does not exist. */
  couponOwner(code: string): string | undefined
  hasCoupon(code: string): boolean
  /** The first code a given owner holds, or null. */
  couponCodeOf(owner: string): string | null

  installmentPlan(planId: string): InstallmentPlan | undefined

  /**
   * Who a `customer_ref` (the opaque hash the platform gives a customer in its events and in a hand-off) is, as far as a session needs it today: the address the
   * client session is keyed by (CTO audit 3.2: the key becomes the `customer_ref` itself after the contest). Undefined when no customer of that ref has bought.
   * The stand-in knows its invented buyers by the hash of their address; a real platform would answer with its own customer and Scena would keep no address at all.
   */
  customerByRef(customerRef: string): { email: string } | undefined
}
