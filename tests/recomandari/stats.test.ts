import { beforeEach, describe, expect, it } from 'vitest'
import { acceptOffer, declineOffer } from '../../src/domain/recomandari/decide'
import { offersFor } from '../../src/domain/recomandari/offers'
import { seedRecomandari } from '../../src/domain/recomandari/seed'
import { offerStats, unsoldStock } from '../../src/domain/recomandari/stats'
import type { Store } from '../../src/domain/store'
import { fan, IOANA, MATEI, NOW, setup } from './helpers'

let store: Store
beforeEach(() => {
  store = setup()
  seedRecomandari(store)
})

const stat = (gap: string, since = new Date('2026-01-01T00:00:00Z')) => offerStats(store, since).find((s) => s.gap === gap)!

describe('offerStats', () => {
  it('fără nicio ofertă, fiecare gol are zerouri', () => {
    expect(offerStats(store, NOW)).toEqual([
      { gap: 'transport', shown: 0, accepted: 0, declined: 0 },
      { gap: 'cazare', shown: 0, accepted: 0, declined: 0 },
      { gap: 'fast_lane', shown: 0, accepted: 0, declined: 0 },
      { gap: 'upgrade', shown: 0, accepted: 0, declined: 0 },
    ])
  })

  it('numără din jurnal ce s-a arătat, acceptat și refuzat', () => {
    const matei = offersFor(store, fan(store, MATEI).id, NOW)
    offersFor(store, fan(store, MATEI).id, NOW) // a doua afișare nu se numără din nou
    offersFor(store, fan(store, IOANA).id, NOW)
    acceptOffer(store, matei.find((o) => o.gap === 'transport')!.id, NOW)
    declineOffer(store, matei.find((o) => o.gap === 'fast_lane')!.id, NOW)
    expect(stat('transport')).toEqual({ gap: 'transport', shown: 2, accepted: 1, declined: 0 })
    expect(stat('fast_lane')).toEqual({ gap: 'fast_lane', shown: 2, accepted: 0, declined: 1 })
    expect(stat('upgrade').shown).toBe(2)
  })

  it('numără doar de la `since`', () => {
    offersFor(store, fan(store, MATEI).id, NOW)
    expect(stat('transport', new Date('2026-11-26T12:00:01Z')).shown).toBe(0)
    expect(stat('transport', new Date('2026-11-26T12:00:00Z')).shown).toBe(1)
  })
})

describe('unsoldStock', () => {
  it('articolele cu stoc și zero oferte acceptate, cu câți fani au golul', () => {
    const rows = unsoldStock(store)
    const iasi = rows.find((r) => r.key === 'benefit:recomandari:autocar-iasi')!
    expect(iasi).toMatchObject({ gap: 'transport', stock: 8, stock_kind: 'example', fans_with_gap: 1 }) // Matei
    expect(rows.find((r) => r.key === 'benefit:recomandari:autocar-bucuresti')?.fans_with_gap).toBe(0)
    expect(rows.find((r) => r.key === 'benefit:recomandari:fast-lane')?.fans_with_gap).toBe(3)
    expect(rows.find((r) => r.key === 'BEACHPLEASE_2027_CMP_CAMPING_PLACE')).toMatchObject({ gap: 'cazare', stock_kind: 'real', fans_with_gap: 3 })
  })

  it('ce a acceptat cineva iese din listă', () => {
    const matei = offersFor(store, fan(store, MATEI).id, NOW)
    acceptOffer(store, matei.find((o) => o.gap === 'transport')!.id, NOW)
    expect(unsoldStock(store).some((r) => r.key === 'benefit:recomandari:autocar-iasi')).toBe(false)
  })

  it('ce nu mai are stoc nu apare', () => {
    store.benefits.set('benefit:recomandari:fast-lane', { ...store.benefits.get('benefit:recomandari:fast-lane')!, stock: 0 })
    expect(unsoldStock(store).some((r) => r.key === 'benefit:recomandari:fast-lane')).toBe(false)
  })
})
