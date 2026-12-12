import type { Cart, InstallmentPlan, Order, Product, Ticket } from '../types'
import type { TicketingPort } from './port'

const NOT_CONNECTED = 'neconectat'

/**
 * The place for the real adapter. Every method says "neconectat" (not connected): there is no access to the organiser's platform, and this
 * file does not pretend there is. It exists so the contract has a second, named home and so a swap is one line in `index.ts`.
 */
export class PlatformAdapter implements TicketingPort {
  products(): Product[] {
    throw new Error(NOT_CONNECTED)
  }
  product(_sku: string): Product | undefined {
    throw new Error(NOT_CONNECTED)
  }
  hasProduct(_sku: string): boolean {
    throw new Error(NOT_CONNECTED)
  }
  productCount(): number {
    throw new Error(NOT_CONNECTED)
  }
  cart(_cartId: string): Cart | undefined {
    throw new Error(NOT_CONNECTED)
  }
  carts(): Cart[] {
    throw new Error(NOT_CONNECTED)
  }
  order(_orderNumber: string): Order | undefined {
    throw new Error(NOT_CONNECTED)
  }
  orders(): Order[] {
    throw new Error(NOT_CONNECTED)
  }
  orderCount(): number {
    throw new Error(NOT_CONNECTED)
  }
  ticket(_barcode: string): Ticket | undefined {
    throw new Error(NOT_CONNECTED)
  }
  tickets(): Ticket[] {
    throw new Error(NOT_CONNECTED)
  }
  ticketsOfOrder(_orderNumber: string): Ticket[] {
    throw new Error(NOT_CONNECTED)
  }
  ticketCount(): number {
    throw new Error(NOT_CONNECTED)
  }
  couponOwner(_code: string): string | undefined {
    throw new Error(NOT_CONNECTED)
  }
  hasCoupon(_code: string): boolean {
    throw new Error(NOT_CONNECTED)
  }
  couponCodeOf(_owner: string): string | null {
    throw new Error(NOT_CONNECTED)
  }
  installmentPlan(_planId: string): InstallmentPlan | undefined {
    throw new Error(NOT_CONNECTED)
  }
  customerByRef(_customerRef: string): { email: string } | undefined {
    throw new Error(NOT_CONNECTED)
  }
}
