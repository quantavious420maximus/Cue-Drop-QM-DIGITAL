import { beforeEach, describe, expect, it } from 'vitest'
import type { Store } from '../../src/domain/store'
import { createSeededStore } from '../../src/twin/context'
import { createTwinYoga } from '../../src/twin/yoga'

let store: Store
let yoga: ReturnType<typeof createTwinYoga>

async function gql(query: string, variables?: Record<string, unknown>) {
  const res = await yoga.fetch('http://twin.test/api/graphql', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  })
  return (await res.json()) as { data: Record<string, any>; errors?: unknown[] } // eslint-disable-line @typescript-eslint/no-explicit-any
}

beforeEach(() => {
  store = createSeededStore()
  yoga = createTwinYoga(store, () => new Date('2026-11-10T10:00:00Z'))
})

describe('twin: rate', () => {
  it('drum cap-coadă: alege rate, plasează comanda, citește planul, plătește o rată', async () => {
    const cartId = (await gql(`mutation { eps_createEmptyCart }`)).data.eps_createEmptyCart
    await gql(`mutation($c:String!){ eps_addProductsToCart(cartId:$c, cartItems:[{sku:"BEACHPLEASE_2027_GA", quantity:1}]){ user_errors{ code } } }`, { c: cartId })
    await gql(`mutation($c:String!){ eps_setGuestEmailOnCart(cartId:$c, email:"gql@example.test"){ user_errors{ code } } }`, { c: cartId })
    const set = (await gql(`mutation($c:String!){ setInstallmentsOnCart(cartId:$c, installmentsCount:4){ success installments_count first_installment_amount schedule{ installment_number amount due_date } user_errors{ code message } } }`, { c: cartId })).data.setInstallmentsOnCart
    expect(set.success).toBe(true)
    expect(set.schedule).toHaveLength(4)
    expect(set.first_installment_amount).toBe(set.schedule[0].amount)
    const placed = (await gql(`mutation($c:String!){ eps_placeRedirectPaymentOrder(cartId:$c){ order{ order_number grand_total{ value } } user_errors{ code } } }`, { c: cartId })).data.eps_placeRedirectPaymentOrder
    const plans = (await gql(`{ customerInstallmentPlans(email:"gql@example.test"){ plan_id order_increment_id total_amount installments_count paid_count status payments{ installment_number amount status paid_at } } }`)).data.customerInstallmentPlans
    expect(plans).toHaveLength(1)
    expect(plans[0].order_increment_id).toBe(placed.order.order_number)
    expect(plans[0].paid_count).toBe(1)
    const sum = plans[0].payments.reduce((n: number, p: { amount: number }) => n + p.amount, 0)
    expect(Math.round(sum * 100)).toBe(Math.round(placed.order.grand_total.value * 100))
    const paid = (await gql(`mutation($p:String!){ payInstallmentNow(planId:$p){ success plan{ paid_count status } user_errors{ code } } }`, { p: plans[0].plan_id })).data.payInstallmentNow
    expect(paid.success).toBe(true)
    expect(paid.plan.paid_count).toBe(2)
  })

  it('valori greșite și id-uri necunoscute dau user_errors, nu excepții', async () => {
    const cartId = (await gql(`mutation { eps_createEmptyCart }`)).data.eps_createEmptyCart
    for (const [q, v] of [
      [`mutation($c:String!){ setInstallmentsOnCart(cartId:$c, installmentsCount:4){ success user_errors{ code } } }`, { c: cartId }],
      [`mutation { setInstallmentsOnCart(cartId:"nu-exista", installmentsCount:4){ success user_errors{ code } } }`, {}],
      [`mutation($c:String!){ setInstallmentsOnCart(cartId:$c, installmentsCount:-3.5){ success user_errors{ code } } }`, { c: cartId }],
      [`mutation { payInstallmentNow(planId:"nu-exista"){ success user_errors{ code } } }`, {}],
    ] as const) {
      const r = await gql(q, v as Record<string, unknown>)
      expect(r.errors).toBeUndefined()
      const payload = Object.values(r.data)[0] as { success: boolean; user_errors: { code: string }[] }
      expect(payload.success).toBe(false)
      expect(payload.user_errors.length).toBeGreaterThan(0)
    }
    expect((await gql(`{ customerInstallmentPlans(email:"nimeni@example.test"){ plan_id } }`)).data.customerInstallmentPlans).toEqual([])
  })
})
