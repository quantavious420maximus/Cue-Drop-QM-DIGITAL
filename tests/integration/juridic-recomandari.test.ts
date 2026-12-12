import { describe, expect, it } from 'vitest'
import { changeRule } from '../../src/domain/juridic/change'
import { offersFor } from '../../src/domain/recomandari/offers'
import { setPriorities } from '../../src/domain/recomandari/priorities'
import { CAMPANIE, fanId, FESTIVAL, fullStore, MATEI, NOW, ruleOf, SARA, signalsLike } from './helpers'

const accommodation = (store: ReturnType<typeof fullStore>, email: string) => offersFor(store, fanId(store, email), NOW).filter((o) => o.gap === 'cazare')

describe('legătura 5: contradicția de vârstă rezolvată în Juridic aduce ofertele de cazare', () => {
  it('cât timp regulamentele spun 16 și 18, nu se oferă cazare; după ce un om aliniază valoarea, ofertele apar și semnalul dispare', () => {
    const store = fullStore()
    expect(signalsLike(store, '„age”')).toHaveLength(1)
    expect(accommodation(store, SARA)).toEqual([])
    // the other gaps are still offered: only accommodation is held back by the age rule
    expect(offersFor(store, fanId(store, SARA), NOW).map((o) => o.gap)).toEqual(['upgrade', 'fast_lane'])

    const campaign = ruleOf(store, 'age', CAMPANIE)
    const festival = ruleOf(store, 'age', FESTIVAL)
    expect(changeRule(store, campaign.id, festival.value, 'jurist:test', NOW).ok).toBe(true)

    const offers = accommodation(store, SARA)
    expect(offers.length).toBe(1)
    expect(offers.every((o) => o.status === 'shown')).toBe(true)
    expect(signalsLike(store, '„age”')).toEqual([])

    // a new contradiction takes them away again
    expect(changeRule(store, campaign.id, '21', 'jurist:test', NOW).ok).toBe(true)
    expect(signalsLike(store, '„age”')).toHaveLength(1)
    expect(accommodation(store, SARA)).toEqual([])
  })

  it('un grup de patru are cel mult trei oferte; cazarea intră când organizatorul îi dă pondere', () => {
    const store = fullStore()
    const campaign = ruleOf(store, 'age', CAMPANIE)
    changeRule(store, campaign.id, ruleOf(store, 'age', FESTIVAL).value, 'jurist:test', NOW)
    // equal weights: the three cheapest gaps for four people fill the three places
    expect(offersFor(store, fanId(store, MATEI), NOW)).toHaveLength(3)
    expect(accommodation(store, MATEI)).toEqual([])
    expect(setPriorities(store, [{ gap: 'cazare', weight: 5, note: '', active: true }], NOW).ok).toBe(true)
    expect(accommodation(store, MATEI)).toHaveLength(1)
  })
})
