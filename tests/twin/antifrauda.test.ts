import { beforeEach, describe, expect, it } from 'vitest'
import type { NetworkSummarizer } from '../../src/domain/antifrauda/network-writer'
import type { Store } from '../../src/domain/store'
import { createTwinYoga } from '../../src/twin/yoga'
import { fan, MATEI, setup } from '../recomandari/helpers'

let store: Store
let yoga: ReturnType<typeof createTwinYoga>
const NOW = new Date('2026-11-26T12:00:00Z')
let clock = NOW

async function gql(query: string, variables?: Record<string, unknown>) {
  const res = await yoga.fetch('http://twin.test/api/graphql', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  })
  return (await res.json()) as { data: Record<string, any>; errors?: unknown[] } // eslint-disable-line @typescript-eslint/no-explicit-any
}

const START = `mutation($r:Float){ scena_startLaunch(admitPerTick:$r){ launch{ active admit_per_tick started_at } user_errors{ code message } } }`
const STOP = `mutation{ scena_stopLaunch{ launch{ active } user_errors{ code } } }`
const JOIN = `mutation($s:String!){ scena_joinQueue(sessionId:$s){ status{ position ahead admitted token state lane } user_errors{ code message } } }`
const ADMIT = `mutation{ scena_admitNext{ admitted launch{ active } } }`
const STATUS = `query($s:String!){ scena_queueStatus(sessionId:$s){ position ahead admitted token state lane } }`
const ADD = `mutation($c:String!,$i:[eps_CartItemInput!]!,$x:scena_ContextInput){ eps_addProductsToCart(cartId:$c, cartItems:$i, context:$x){ cart{ total_quantity } user_errors{ code message } } }`
const PLACE = `mutation($c:String!,$x:scena_ContextInput){ eps_placeRedirectPaymentOrder(cartId:$c, context:$x){ order{ order_number } redirect_url user_errors{ code message } } }`
const GA = 'BEACHPLEASE_2027_GA'

beforeEach(() => {
  clock = NOW
  store = setup()
  yoga = createTwinYoga(store, () => clock, undefined, undefined, undefined, null, null)
})

async function newCart(quantity = 1, email = 'cumparator@example.test'): Promise<string> {
  const cart = (await gql(`mutation{ eps_createEmptyCart }`)).data.eps_createEmptyCart as string
  await gql(ADD, { c: cart, i: [{ sku: GA, quantity }] })
  await gql(`mutation($c:String!,$e:String!){ eps_setGuestEmailOnCart(cartId:$c,email:$e){ user_errors{ code } } }`, { c: cart, e: email })
  return cart
}

describe('scena_ lansare și coadă', () => {
  it('pornește, oprește și citește lansarea', async () => {
    expect((await gql(`{ scena_launch{ active admit_per_tick started_at } }`)).data.scena_launch).toEqual({ active: false, admit_per_tick: 10, started_at: null })
    const started = (await gql(START, { r: 3 })).data.scena_startLaunch
    expect(started).toEqual({ launch: { active: true, admit_per_tick: 3, started_at: NOW.toISOString() }, user_errors: [] })
    expect((await gql(STOP)).data.scena_stopLaunch.launch.active).toBe(false)
  })

  it('un ritm greșit vine ca user_errors, nu ca excepție', async () => {
    const r = await gql(START, { r: 0 })
    expect(r.errors).toBeUndefined()
    expect(r.data.scena_startLaunch.user_errors[0].code).toBe('BAD_RATE')
    expect(r.data.scena_startLaunch.launch.active).toBe(false)
  })

  it('coada: join, admitNext, token', async () => {
    await gql(START, { r: 1 })
    const a = (await gql(JOIN, { s: 'a' })).data.scena_joinQueue
    const b = (await gql(JOIN, { s: 'b' })).data.scena_joinQueue
    expect(a.status).toMatchObject({ position: 1, ahead: 0, admitted: false, state: 'waiting', lane: 'normal', token: null })
    expect(b.status).toMatchObject({ position: 2, ahead: 1 })
    expect((await gql(JOIN, { s: 'a' })).data.scena_joinQueue.status.position).toBe(1)
    expect((await gql(ADMIT)).data.scena_admitNext.admitted).toBe(1)
    const s = (await gql(STATUS, { s: 'a' })).data.scena_queueStatus
    expect(s).toMatchObject({ admitted: true, state: 'admitted', position: 0 })
    expect(s.token).toMatch(/^\d+\.[0-9a-f]{64}$/)
    expect((await gql(STATUS, { s: 'b' })).data.scena_queueStatus).toMatchObject({ position: 1, ahead: 0 })
  })

  it('id-uri necunoscute: niciodată excepție', async () => {
    const r = await gql(`{ scena_queueStatus(sessionId:"nimeni"){ position state token } scena_launchStats{ in_queue admitted } scena_networks{ id } scena_riskRules{ id } scena_stoppedAttempts{ cart_id } }`)
    expect(r.errors).toBeUndefined()
    expect(r.data.scena_queueStatus).toEqual({ position: 0, state: 'absent', token: null })
    expect(r.data.scena_networks).toEqual([])
    expect((await gql(JOIN, { s: '   ' })).data.scena_joinQueue.user_errors[0].code).toBe('BAD_SESSION')
    const c = await gql(`mutation{ scena_clearRisk(fanId:"fan:nu-exista"){ fan_id risk_score user_errors{ code } } }`)
    expect(c.errors).toBeUndefined()
    expect(c.data.scena_clearRisk).toEqual({ fan_id: null, risk_score: null, user_errors: [{ code: 'FAN_NOT_FOUND' }] })
    const rule = await gql(`mutation{ scena_setRiskRule(id:"nu-exista", points:5){ rule{ id } user_errors{ code } } }`)
    expect(rule.errors).toBeUndefined()
    expect(rule.data.scena_setRiskRule).toEqual({ rule: null, user_errors: [{ code: 'RULE_NOT_FOUND' }] })
  })
})

describe('scena_ reguli de risc', () => {
  it('citește regulile și pragurile și le schimbă', async () => {
    const rules = (await gql(`{ scena_riskRules{ id label points params{ key value } sentence } scena_riskThresholds{ verificare coada_lenta } }`)).data
    expect(rules.scena_riskRules.map((r: { id: string }) => r.id)).toEqual(['too_fast', 'shared_device', 'shared_card', 'similar_email', 'over_limit', 'own_code'])
    expect(rules.scena_riskRules[0]).toMatchObject({ points: 35, params: [{ key: 'seconds', value: 8 }] })
    expect(rules.scena_riskThresholds).toEqual({ verificare: 40, coada_lenta: 70 })
    const set = await gql(`mutation{ scena_setRiskRule(id:"too_fast", points:50, params:[{key:"seconds", value:5}]){ rule{ points params{ key value } sentence } user_errors{ code } } }`)
    expect(set.data.scena_setRiskRule.rule).toMatchObject({ points: 50, params: [{ key: 'seconds', value: 5 }] })
    expect(set.data.scena_setRiskRule.rule.sentence).toContain('5 secunde')
    const th = await gql(`mutation{ scena_setThresholds(verificare:30, coadaLenta:60){ thresholds{ verificare coada_lenta } user_errors{ code } } }`)
    expect(th.data.scena_setThresholds).toEqual({ thresholds: { verificare: 30, coada_lenta: 60 }, user_errors: [] })
    const bad = await gql(`mutation{ scena_setThresholds(verificare:80, coadaLenta:60){ thresholds{ verificare } user_errors{ code } } }`)
    expect(bad.data.scena_setThresholds).toEqual({ thresholds: { verificare: 30 }, user_errors: [{ code: 'BAD_THRESHOLDS' }] })
    const badRule = await gql(`mutation{ scena_setRiskRule(id:"too_fast", points:500){ rule{ id } user_errors{ code } } }`)
    expect(badRule.data.scena_setRiskRule).toEqual({ rule: null, user_errors: [{ code: 'BAD_POINTS' }] })
  })
})

describe('geamănul și poarta', () => {
  it('fără lansare activă nimic nu se schimbă: coș și comandă fără context', async () => {
    const cart = await newCart()
    const placed = (await gql(PLACE, { c: cart })).data.eps_placeRedirectPaymentOrder
    expect(placed.user_errors).toEqual([])
    expect(placed.order.order_number).toMatch(/^SCN-/)
  })

  it('în lansare, fără token, adăugarea și comanda cer coada (QUEUE_REQUIRED)', async () => {
    const cart = (await gql(`mutation{ eps_createEmptyCart }`)).data.eps_createEmptyCart as string
    await gql(START, { r: 5 })
    const add = (await gql(ADD, { c: cart, i: [{ sku: GA, quantity: 1 }] })).data.eps_addProductsToCart
    expect(add.user_errors).toEqual([{ code: 'QUEUE_REQUIRED', message: expect.stringContaining('sala de așteptare') }])
    expect(add.cart.total_quantity).toBe(0)
    const place = (await gql(PLACE, { c: cart })).data.eps_placeRedirectPaymentOrder
    expect(place.order).toBeNull()
    expect(place.user_errors[0].code).toBe('QUEUE_REQUIRED')
    const withBadToken = await gql(ADD, { c: cart, i: [{ sku: GA, quantity: 1 }], x: { session_id: 's1', queue_token: 'gunoi' } })
    expect(withBadToken.data.eps_addProductsToCart.user_errors[0].code).toBe('QUEUE_REQUIRED')
  })

  it('cu token de la coadă, aceeași sesiune cumpără; altă sesiune nu', async () => {
    await gql(START, { r: 5 })
    await gql(JOIN, { s: 'sesiunea-mea' })
    await gql(ADMIT)
    const token = (await gql(STATUS, { s: 'sesiunea-mea' })).data.scena_queueStatus.token as string
    const ctx = { session_id: 'sesiunea-mea', device_id: 'dev-1', queue_token: token }
    const cart = await newCartWith(ctx)
    const placed = (await gql(PLACE, { c: cart, x: ctx })).data.eps_placeRedirectPaymentOrder
    expect(placed.user_errors).toEqual([])
    expect(placed.order.order_number).toMatch(/^SCN-/)
    const other = await gql(ADD, { c: cart, i: [{ sku: GA, quantity: 1 }], x: { ...ctx, session_id: 'alta' } })
    expect(other.data.eps_addProductsToCart.user_errors[0].code).toBe('QUEUE_REQUIRED')
  })

  async function newCartWith(ctx: Record<string, string>, quantity = 1) {
    const cart = (await gql(`mutation{ eps_createEmptyCart }`)).data.eps_createEmptyCart as string
    const add = (await gql(ADD, { c: cart, i: [{ sku: GA, quantity }], x: ctx })).data.eps_addProductsToCart
    expect(add.user_errors).toEqual([])
    await gql(`mutation($c:String!){ eps_setGuestEmailOnCart(cartId:$c,email:"cumparator@example.test"){ user_errors{ code } } }`, { c: cart })
    return cart
  }

  it('o comandă peste limită cere pasul simulat de verificare, cu codul afișat de magazin', async () => {
    await gql(START, { r: 5 })
    await gql(JOIN, { s: 's' })
    await gql(ADMIT)
    const token = (await gql(STATUS, { s: 's' })).data.scena_queueStatus.token as string
    const ctx = { session_id: 's', device_id: 'd', queue_token: token }
    const cart = await newCartWith(ctx, 9)
    clock = new Date(NOW.getTime() + 60_000) // un om se gândește un minut
    const first = (await gql(PLACE, { c: cart, x: ctx })).data.eps_placeRedirectPaymentOrder
    expect(first.user_errors[0].code).toBe('VERIFICATION_REQUIRED')
    expect(first.order).toBeNull()
    const code = store.attempts.get(cart)?.verification_code as string
    expect(code).toMatch(/^\d{6}$/)
    const wrong = (await gql(PLACE, { c: cart, x: { ...ctx, verification_code: '000000' === code ? '111111' : '000000' } })).data.eps_placeRedirectPaymentOrder
    expect(wrong.user_errors[0].code).toBe('VERIFICATION_REQUIRED')
    const ok = (await gql(PLACE, { c: cart, x: { ...ctx, verification_code: code } })).data.eps_placeRedirectPaymentOrder
    expect(ok.user_errors).toEqual([])
    expect(ok.order.order_number).toMatch(/^SCN-/)
  })

  it('un coș deja plasat răspunde și fără token (comanda e idempotentă)', async () => {
    const cart = await newCart()
    await gql(PLACE, { c: cart })
    await gql(START, { r: 5 })
    const again = (await gql(PLACE, { c: cart })).data.eps_placeRedirectPaymentOrder
    expect(again.user_errors).toEqual([])
    expect(again.order.order_number).toBe('SCN-000004')
  })
})

describe('scena_ simulare, statistici, rețele, deblocare', () => {
  it('simulează o lansare, apoi arată statistici, opriri și rețea', async () => {
    const off = await gql(`mutation{ scena_simulateLaunch(humans:5, bots:5, seed:1){ simulation{ humans } user_errors{ code } } }`)
    expect(off.data.scena_simulateLaunch).toEqual({ simulation: null, user_errors: [{ code: 'LAUNCH_NOT_ACTIVE' }] })
    await gql(START, { r: 5 })
    const sim = (await gql(`mutation{ scena_simulateLaunch(humans:20, bots:14, seed:42){ simulation{ humans bots orders by_decision{ trece verificare coada_lenta } average_score{ humans bots } label } user_errors{ code } } }`)).data.scena_simulateLaunch
    expect(sim.user_errors).toEqual([])
    expect(sim.simulation).toMatchObject({ humans: 20, bots: 14, orders: 20, label: 'Boți simulați de noi' })
    expect(sim.simulation.average_score.bots).toBeGreaterThan(sim.simulation.average_score.humans)

    const stats = (await gql(`query($s:String){ scena_launchStats(since:$s){ in_queue admitted sold_tickets stopped{ rule label count } by_decision{ trece verificare coada_lenta } } }`, { s: '2026-01-01T00:00:00Z' })).data.scena_launchStats
    expect(stats.admitted).toBe(34)
    expect(stats.by_decision.trece).toBe(20)
    expect(stats.stopped.length).toBeGreaterThan(0)

    const stopped = (await gql(`{ scena_stoppedAttempts(since:"2026-01-01T00:00:00Z", limit:3){ cart_id buyer fan_id score decision reasons{ rule text } status simulated } }`)).data.scena_stoppedAttempts
    expect(stopped).toHaveLength(3)
    expect(stopped[0].buyer).toContain('***')
    expect(stopped[0].reasons.length).toBeGreaterThan(0)

    const nets = (await gql(`{ scena_networks{ id members{ fan_id email label } links{ type value_hint } orders tickets attempts explanation summary } }`)).data.scena_networks
    expect(nets.length).toBeGreaterThanOrEqual(1)
    expect(nets[0].members.length).toBeGreaterThanOrEqual(14)
    expect(nets[0].summary).toBe(nets[0].explanation)
    expect(JSON.stringify(nets)).not.toMatch(/bilet\d/)
  })

  it('scena_networks.summary folosește scriitorul doar cu numere din fapte', async () => {
    const good: NetworkSummarizer = { summarize: async () => 'O grupare de 3 cumpărători pe același dispozitiv; un om hotărăște.' }
    const bad: NetworkSummarizer = { summarize: async () => 'O grupare de 77 de cumpărători.' }
    for (const [w, expectGood] of [[good, true], [bad, false]] as const) {
      const s = setup()
      const y = createTwinYoga(s, () => NOW, undefined, undefined, undefined, null, w)
      const run = async (q: string) => ((await (await y.fetch('http://twin.test/api/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: q }) })).json()) as { data: Record<string, any> }) // eslint-disable-line @typescript-eslint/no-explicit-any
      await run(`mutation{ scena_startLaunch{ launch{ active } } }`)
      await run(`mutation{ scena_simulateLaunch(humans:0, bots:3, seed:3){ user_errors{ code } } }`)
      const n = (await run(`{ scena_networks{ explanation summary } }`)).data.scena_networks[0]
      expect(n.summary === n.explanation).toBe(!expectGood)
      if (expectGood) expect(n.summary).toContain('un om hotărăște')
    }
  })

  it('scena_clearRisk deblochează un fan', async () => {
    const id = fan(store, MATEI).id
    store.fans.set(id, { ...fan(store, MATEI), risk_score: 80 })
    const r = (await gql(`mutation($f:String!){ scena_clearRisk(fanId:$f){ fan_id risk_score user_errors{ code } } }`, { f: id })).data.scena_clearRisk
    expect(r).toEqual({ fan_id: id, risk_score: 0, user_errors: [] })
    expect(fan(store, MATEI).risk_score).toBe(0)
  })
})
