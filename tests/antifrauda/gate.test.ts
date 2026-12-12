import { describe, expect, it } from 'vitest'
import { addProducts, createCart, setGuestEmail } from '../../src/domain/cart'
import { recordAttempt, verificationCode } from '../../src/domain/antifrauda/attempts'
import { checkAddToCart, checkPlaceOrder, type PurchaseContext } from '../../src/domain/antifrauda/gate'
import { startLaunch, stopLaunch } from '../../src/domain/antifrauda/launch'
import { admitNext, joinQueue, queueStatus } from '../../src/domain/antifrauda/queue'
import { setRiskRule } from '../../src/domain/antifrauda/rules'
import type { Store } from '../../src/domain/store'
import { GA, NOW, setup } from './helpers'

/** A launch with one admitted session; `quantity` tickets in a cart with an e-mail. */
function scene(quantity = 1, email = 'cumparator@example.test') {
  const store = setup()
  startLaunch(store, { admit_per_tick: 5 }, 'o', NOW)
  joinQueue(store, 'sesiune', NOW)
  admitNext(store, NOW)
  const token = queueStatus(store, 'sesiune', NOW).token as string
  const cart = createCart(store, new Date(NOW.getTime() - 60_000)) // un om, nu un bot: coșul are un minut
  addProducts(store, cart.id, [{ sku: GA, quantity }], NOW)
  setGuestEmail(store, cart.id, email, NOW)
  const ctx: PurchaseContext = { session_id: 'sesiune', device_id: 'dispozitiv-1', queue_token: token }
  return { store, cartId: cart.id, ctx, token }
}

const codes = (e: { code: string }[]) => e.map((x) => x.code)

describe('poarta: token', () => {
  it('fără lansare activă nu cere nimic', () => {
    const store = setup()
    expect(checkAddToCart(store, null, NOW)).toEqual([])
    expect(checkPlaceOrder(store, 'orice', undefined, NOW)).toEqual([])
    expect(store.attempts.size).toBe(0)
  })

  it('în lansare, fără token sau cu token greșit: QUEUE_REQUIRED', () => {
    const { store, cartId, ctx } = scene()
    expect(codes(checkAddToCart(store, undefined, NOW))).toEqual(['QUEUE_REQUIRED'])
    expect(codes(checkAddToCart(store, { session_id: 'sesiune' }, NOW))).toEqual(['QUEUE_REQUIRED'])
    expect(codes(checkAddToCart(store, { ...ctx, session_id: 'alta' }, NOW))).toEqual(['QUEUE_REQUIRED'])
    expect(codes(checkPlaceOrder(store, cartId, { ...ctx, queue_token: 'gunoi' }, NOW))).toEqual(['QUEUE_REQUIRED'])
    expect(checkAddToCart(store, ctx, NOW)).toEqual([])
  })

  it('tokenul expirat nu mai merge', () => {
    const { store, ctx } = scene()
    expect(codes(checkAddToCart(store, ctx, new Date(NOW.getTime() + 11 * 60_000)))).toEqual(['QUEUE_REQUIRED'])
  })

  it('după oprirea lansării totul trece din nou fără token', () => {
    const { store } = scene()
    stopLaunch(store, 'o', NOW)
    expect(checkAddToCart(store, null, NOW)).toEqual([])
  })
})

describe('poarta: decizii', () => {
  it('o încercare calmă trece și e păstrată', () => {
    const { store, cartId, ctx } = scene()
    expect(checkPlaceOrder(store, cartId, ctx, NOW)).toEqual([])
    expect(store.attempts.get(cartId)).toMatchObject({ decision: 'trece', score: 0 })
  })

  it('verificare: cere codul, refuză unul greșit, primește cel afișat', () => {
    const { store, cartId, ctx } = scene(9) // peste limită: 40 de puncte
    expect(codes(checkPlaceOrder(store, cartId, ctx, NOW))).toEqual(['VERIFICATION_REQUIRED'])
    expect(store.attempts.get(cartId)).toMatchObject({ decision: 'verificare', verified: false })
    expect(codes(checkPlaceOrder(store, cartId, { ...ctx, verification_code: '12' }, NOW))).toEqual(['VERIFICATION_REQUIRED'])
    expect(checkPlaceOrder(store, cartId, { ...ctx, verification_code: verificationCode(cartId) }, NOW)).toEqual([])
    expect(checkPlaceOrder(store, cartId, ctx, NOW)).toEqual([]) // verificat: nu mai cere
  })

  it('coada lentă: mesaj calm, apoi trece după ce coada lentă îl admite', () => {
    const { store, cartId, ctx } = scene(9)
    setRiskRule(store, 'over_limit', { points: 80 }, 'o', NOW)
    const refused = checkPlaceOrder(store, cartId, ctx, NOW)
    expect(codes(refused)).toEqual(['SLOW_QUEUE'])
    expect(refused[0].message).toContain('Comanda ta e în coada de verificare')
    expect(refused[0].message).not.toMatch(/fraud|bot|suspect|hoț/i)
    expect(queueStatus(store, 'sesiune', NOW)).toMatchObject({ lane: 'slow', admitted: false })
    expect(codes(checkPlaceOrder(store, cartId, ctx, NOW))).toEqual(['SLOW_QUEUE'])
    admitNext(store, NOW)
    admitNext(store, NOW)
    admitNext(store, NOW) // al treilea tick
    expect(checkPlaceOrder(store, cartId, ctx, NOW)).toEqual([])
  })

  it('un om care a șters riscul lasă comanda să treacă', () => {
    const { store, cartId, ctx } = scene(9)
    setRiskRule(store, 'over_limit', { points: 80 }, 'o', NOW)
    expect(codes(checkPlaceOrder(store, cartId, ctx, NOW))).toEqual(['SLOW_QUEUE'])
    const r = store.attempts.get(cartId)
    if (r) store.attempts.set(cartId, { ...r, cleared: true })
    expect(checkPlaceOrder(store, cartId, ctx, NOW)).toEqual([])
  })

  it('coșul schimbat după o încercare calmă se scorează din nou', () => {
    const { store, cartId, ctx } = scene(1)
    expect(checkPlaceOrder(store, cartId, ctx, NOW)).toEqual([])
    addProducts(store, cartId, [{ sku: GA, quantity: 8 }], NOW)
    expect(codes(checkPlaceOrder(store, cartId, ctx, NOW))).toEqual(['VERIFICATION_REQUIRED'])
  })

  it('un coș fără e-mail sau necunoscut nu e scorat: comanda își dă singură eroarea', () => {
    const { store, ctx } = scene()
    expect(checkPlaceOrder(store, 'nu-exista', ctx, NOW)).toEqual([])
    const bare = createCart(store, NOW)
    expect(checkPlaceOrder(store, bare.id, ctx, NOW)).toEqual([])
    expect(store.attempts.size).toBe(0)
  })

  it('un coș deja plasat trece (comanda e idempotentă)', () => {
    const { store, cartId, ctx } = scene()
    store.carts.set(cartId, { ...(store.carts.get(cartId) as NonNullable<ReturnType<Store['carts']['get']>>), order_number: 'SCN-000001' })
    expect(checkPlaceOrder(store, cartId, ctx, NOW)).toEqual([])
  })

  it('recordAttempt direct: același coș, aceeași încercare, nu dublează cheia', () => {
    const { store, cartId, ctx } = scene()
    checkPlaceOrder(store, cartId, ctx, NOW)
    expect(store.attempts.size).toBe(1)
    expect(recordAttempt(store, (store.attempts.get(cartId) as NonNullable<ReturnType<Store['attempts']['get']>>).attempt, NOW)).toBeTruthy()
    expect(store.attempts.size).toBe(1)
  })
})
