import { beforeEach, describe, expect, it } from 'vitest'
import { seedRecomandari } from '../../src/domain/recomandari/seed'
import type { Store } from '../../src/domain/store'
import { createTwinYoga } from '../../src/twin/yoga'
import { fan, MATEI, setup } from '../recomandari/helpers'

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

const OFFERS = `query($f:String!){ scena_offers(fanId:$f){ id fan_id gap benefit_id sku title quantity unit_price group_price reason status created_at decided_at } }`
const ACCEPT = `mutation($i:String!){ scena_acceptOffer(id:$i){ offer{ id status } cart_id user_errors{ code message } } }`
const DECLINE = `mutation($i:String!){ scena_declineOffer(id:$i){ offer{ id status } user_errors{ code message } } }`

beforeEach(() => {
  store = setup()
  seedRecomandari(store)
  for (const r of [...store.rules.values()]) if (r.key === 'age') store.rules.delete(r.id)
  yoga = createTwinYoga(store, () => new Date('2026-11-26T12:00:00Z'), undefined, undefined, undefined, null)
})

describe('scena_ recomandări', () => {
  it('scena_offers întoarce cel mult trei oferte, cu prețurile în RON', async () => {
    const r = await gql(OFFERS, { f: fan(store, MATEI).id })
    expect(r.errors).toBeUndefined()
    const offers = r.data.scena_offers
    expect(offers).toHaveLength(3)
    const transport = offers.find((o: { gap: string }) => o.gap === 'transport')
    expect(transport).toMatchObject({ title: 'Autocar din Iași', quantity: 4, unit_price: 150, group_price: 600, status: 'shown', sku: null })
    expect(transport.reason).toContain('mai sunt 8 locuri în autocar')
  })

  it('acceptă un articol cu sku și întoarce coșul', async () => {
    await gql(`mutation($p:[scena_PriorityInput!]!){ scena_setPriorities(priorities:$p){ user_errors{ code } } }`, { p: [{ gap: 'cazare', weight: 9, note: '', active: true }] })
    const offers = (await gql(OFFERS, { f: fan(store, MATEI).id })).data.scena_offers
    const stay = offers.find((o: { gap: string }) => o.gap === 'cazare')
    const a = (await gql(ACCEPT, { i: stay.id })).data.scena_acceptOffer
    expect(a.user_errors).toEqual([])
    expect(a.offer.status).toBe('accepted')
    const cart = (await gql(`query($c:String!){ eps_cart(cart_id:$c){ total_quantity items{ quantity product{ sku } } } }`, { c: a.cart_id })).data.eps_cart
    expect(cart.total_quantity).toBe(4)
    expect(cart.items[0].product.sku).toBe(stay.sku)
  })

  it('refuzul se ține minte', async () => {
    const id = fan(store, MATEI).id
    const first = (await gql(OFFERS, { f: id })).data.scena_offers[0]
    const d = (await gql(DECLINE, { i: first.id })).data.scena_declineOffer
    expect(d.offer.status).toBe('declined')
    const again = (await gql(OFFERS, { f: id })).data.scena_offers
    expect(again.map((o: { id: string }) => o.id)).not.toContain(first.id)
  })

  it('priorități: citire, schimbare, valori greșite ca user_errors', async () => {
    const before = (await gql(`{ scena_priorities{ gap weight note active } }`)).data.scena_priorities
    expect(before).toHaveLength(4)
    expect(before.every((p: { weight: number; active: boolean }) => p.weight === 1 && p.active)).toBe(true)
    const set = (await gql(`mutation($p:[scena_PriorityInput!]!){ scena_setPriorities(priorities:$p){ priorities{ gap weight note } user_errors{ code message } } }`, { p: [{ gap: 'transport', weight: 7, note: 'Săptămâna autocarelor', active: true }] })).data.scena_setPriorities
    expect(set.user_errors).toEqual([])
    expect(set.priorities.find((p: { gap: string }) => p.gap === 'transport')).toEqual({ gap: 'transport', weight: 7, note: 'Săptămâna autocarelor' })
    const bad = await gql(`mutation($p:[scena_PriorityInput!]!){ scena_setPriorities(priorities:$p){ user_errors{ code message } } }`, { p: [{ gap: 'transport', weight: 1.5, note: '', active: true }] })
    expect(bad.errors).toBeUndefined()
    expect(bad.data.scena_setPriorities.user_errors[0].code).toBe('BAD_PRIORITY')
    const unknown = await gql(`mutation($p:[scena_PriorityInput!]!){ scena_setPriorities(priorities:$p){ user_errors{ code } } }`, { p: [{ gap: 'nu_exista', weight: 1, note: '', active: true }] })
    expect(unknown.data.scena_setPriorities.user_errors[0].code).toBe('BAD_PRIORITY')
  })

  it('statisticile vin din jurnal', async () => {
    const offers = (await gql(OFFERS, { f: fan(store, MATEI).id })).data.scena_offers
    await gql(ACCEPT, { i: offers.find((o: { gap: string }) => o.gap === 'transport').id })
    const stats = (await gql(`{ scena_offerStats{ gap shown accepted declined } }`)).data.scena_offerStats
    expect(stats).toHaveLength(4)
    expect(stats.find((s: { gap: string }) => s.gap === 'transport')).toEqual({ gap: 'transport', shown: 1, accepted: 1, declined: 0 })
    const later = (await gql(`{ scena_offerStats(since:"2026-11-27T00:00:00Z"){ gap shown } }`)).data.scena_offerStats
    expect(later.every((s: { shown: number }) => s.shown === 0)).toBe(true)
    expect((await gql(`{ scena_offerStats(since:"nu e dată"){ gap } }`)).errors).toBeUndefined()
  })

  it('ids necunoscute nu aruncă niciodată', async () => {
    const o = await gql(OFFERS, { f: 'nu-exista' })
    expect(o.errors).toBeUndefined()
    expect(o.data.scena_offers).toEqual([])
    const a = await gql(ACCEPT, { i: 'nu-exista' })
    expect(a.errors).toBeUndefined()
    expect(a.data.scena_acceptOffer).toEqual({ offer: null, cart_id: null, user_errors: [{ code: 'OFFER_NOT_FOUND', message: expect.any(String) }] })
    const d = await gql(DECLINE, { i: 'nu-exista' })
    expect(d.errors).toBeUndefined()
    expect(d.data.scena_declineOffer.user_errors[0].code).toBe('OFFER_NOT_FOUND')
    expect((await gql(OFFERS, { f: '' })).errors).toBeUndefined()
  })
})
