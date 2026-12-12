import { beforeEach, describe, expect, it } from 'vitest'
import { cartTotals } from '../../src/domain/cart'
import { list } from '../../src/domain/journal'
import { acceptOffer, declineOffer } from '../../src/domain/recomandari/decide'
import { planGaps } from '../../src/domain/recomandari/gaps'
import { offersFor } from '../../src/domain/recomandari/offers'
import { setPriorities } from '../../src/domain/recomandari/priorities'
import { seedRecomandari } from '../../src/domain/recomandari/seed'
import type { Store } from '../../src/domain/store'
import { CAMPING, fan, MATEI, NOW, setup } from './helpers'

let store: Store
beforeEach(() => {
  store = setup()
  seedRecomandari(store)
  for (const r of [...store.rules.values()]) if (r.key === 'age') store.rules.delete(r.id) // the invented age conflict blocks accommodation
})

const find = (email: string, gap: string) => offersFor(store, fan(store, email).id, NOW).find((o) => o.gap === gap)!

describe('acceptOffer', () => {
  it('un articol cu sku face un coș în geamăn cu cantitatea grupului și întoarce id-ul lui', () => {
    setPriorities(store, [{ gap: 'cazare', weight: 9, note: '', active: true }], NOW)
    const offer = find(MATEI, 'cazare')
    expect(offer.sku).toBe(CAMPING)
    const r = acceptOffer(store, offer.id, NOW)
    if (!r.ok) throw new Error(r.errors[0].message)
    const cart = store.carts.get(r.value.cart_id as string)!
    expect(cart.items).toEqual([expect.objectContaining({ sku: CAMPING, quantity: 4 })])
    expect(cart.email).toBe(MATEI)
    expect(cartTotals(store, cart).total_quantity).toBe(4)
    expect(r.value.offer.status).toBe('accepted')
    expect(store.offers.get(offer.id)?.decided_at).toBe(NOW.toISOString())
  })

  it('un beneficiu fără sku se rezervă și scade stocul cu cantitatea grupului', () => {
    const carts = store.carts.size // the demo buyers' own carts
    const offer = find(MATEI, 'transport')
    expect(offer.sku).toBeNull()
    const r = acceptOffer(store, offer.id, NOW)
    if (!r.ok) throw new Error(r.errors[0].message)
    expect(r.value.cart_id).toBeNull()
    expect(store.benefits.get('benefit:recomandari:autocar-iasi')?.stock).toBe(8 - 4)
    expect(store.carts.size).toBe(carts)
  })

  it('golul se închide după acceptare', () => {
    const id = fan(store, MATEI).id
    expect(planGaps(store, id)).toContain('transport')
    acceptOffer(store, find(MATEI, 'transport').id, NOW)
    expect(planGaps(store, id)).not.toContain('transport')
  })

  it('un upgrade e doar marcat acceptat', () => {
    const offer = find(MATEI, 'upgrade')
    const r = acceptOffer(store, offer.id, NOW)
    expect(r.ok && r.value.cart_id).toBeNull()
  })

  it('stocul s-a terminat între timp: eroare, nimic schimbat', () => {
    const offer = find(MATEI, 'transport')
    store.benefits.set('benefit:recomandari:autocar-iasi', { ...store.benefits.get('benefit:recomandari:autocar-iasi')!, stock: 2 })
    const r = acceptOffer(store, offer.id, NOW)
    expect(r.ok).toBe(false)
    expect(store.offers.get(offer.id)?.status).toBe('shown')
    expect(store.benefits.get('benefit:recomandari:autocar-iasi')?.stock).toBe(2)
  })

  it('un produs epuizat între timp nu lasă un coș orfan', () => {
    setPriorities(store, [{ gap: 'cazare', weight: 9, note: '', active: true }], NOW)
    const offer = find(MATEI, 'cazare')
    const carts = store.carts.size
    store.products.set(CAMPING, { ...store.products.get(CAMPING)!, stock: 1 })
    const r = acceptOffer(store, offer.id, NOW)
    expect(r.ok).toBe(false)
    expect(store.carts.size).toBe(carts)
  })

  it('id necunoscut și a doua acceptare dau eroare', () => {
    expect(acceptOffer(store, 'nu-exista', NOW)).toEqual({ ok: false, errors: [{ code: 'OFFER_NOT_FOUND', message: expect.any(String) }] })
    const offer = find(MATEI, 'transport')
    expect(acceptOffer(store, offer.id, NOW).ok).toBe(true)
    const again = acceptOffer(store, offer.id, NOW)
    expect(again.ok).toBe(false)
    expect(store.benefits.get('benefit:recomandari:autocar-iasi')?.stock).toBe(4)
  })

  it('scrie offer.accepted în jurnal', () => {
    acceptOffer(store, find(MATEI, 'transport').id, NOW)
    expect(list(store, { type: 'offer.accepted' })).toHaveLength(1)
  })
})

describe('declineOffer', () => {
  it('refuzul se ține minte: oferta nu mai apare', () => {
    const offer = find(MATEI, 'transport')
    const r = declineOffer(store, offer.id, NOW)
    expect(r.ok && r.value.status).toBe('declined')
    const later = offersFor(store, fan(store, MATEI).id, new Date('2026-12-01T10:00:00Z'))
    expect(later.map((o) => o.id)).not.toContain(offer.id)
    expect(later.some((o) => o.gap === 'transport')).toBe(false)
    expect(list(store, { type: 'offer.declined' })).toHaveLength(1)
  })

  it('un refuz nu atinge stocul și un id necunoscut dă eroare', () => {
    declineOffer(store, find(MATEI, 'transport').id, NOW)
    expect(store.benefits.get('benefit:recomandari:autocar-iasi')?.stock).toBe(8)
    expect(declineOffer(store, 'nu-exista', NOW).ok).toBe(false)
  })

  it('o ofertă acceptată nu se mai poate refuza', () => {
    const offer = find(MATEI, 'transport')
    acceptOffer(store, offer.id, NOW)
    expect(declineOffer(store, offer.id, NOW).ok).toBe(false)
  })
})
