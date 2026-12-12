import { describe, expect, it } from 'vitest'
import { list } from '../../src/domain/journal'
import { RECOMANDARI_BENEFITS, seedRecomandari } from '../../src/domain/recomandari/seed'
import { createSeededStore, openTwinStore } from '../../src/twin/context'
import { getFan } from '../../src/domain/spine/fans'

describe('seedRecomandari', () => {
  it('patru autocare și fast lane, toate exemple', () => {
    const s = createSeededStore()
    expect(seedRecomandari(s)).toBe(5)
    const mine = RECOMANDARI_BENEFITS.map((b) => s.benefits.get(b.id)!)
    expect(mine.filter((b) => b.kind === 'transport').map((b) => b.name)).toEqual(['Autocar din Cluj', 'Autocar din Iași', 'Autocar din Timișoara', 'Autocar din București'])
    expect(mine.filter((b) => b.kind === 'fast_lane').map((b) => b.name)).toEqual(['Fast lane'])
    expect(mine.every((b) => b.example && b.stock > 0 && b.value !== null && b.value > 0)).toBe(true)
  })

  it('a doua rulare nu schimbă nimic', () => {
    const s = createSeededStore()
    seedRecomandari(s)
    const before = JSON.stringify([...s.benefits.entries()])
    const events = s.journal.all().length
    expect(seedRecomandari(s)).toBe(0)
    expect(JSON.stringify([...s.benefits.entries()])).toBe(before)
    expect(s.journal.all().length).toBe(events)
  })

  it('un stoc scăzut de o acceptare nu e refăcut la a doua rulare', () => {
    const s = createSeededStore()
    seedRecomandari(s)
    s.benefits.set('benefit:recomandari:fast-lane', { ...s.benefits.get('benefit:recomandari:fast-lane')!, stock: 7 })
    seedRecomandari(s)
    expect(s.benefits.get('benefit:recomandari:fast-lane')?.stock).toBe(7)
  })

  it('magazinul aplicației are seed-ul și doi cumpărători cu oraș', () => {
    const s = openTwinStore()
    expect(s.benefits.has('benefit:recomandari:autocar-cluj')).toBe(true)
    expect(getFan(s, 'ioana.vasilescu@example.test')?.city).toBe('Cluj-Napoca')
    expect(getFan(s, 'matei.dragan@example.test')?.city).toBe('Iași')
    expect(list(s, { type: 'offer.shown' })).toEqual([])
  })
})
