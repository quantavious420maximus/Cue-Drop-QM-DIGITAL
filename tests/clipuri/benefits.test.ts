import { describe, expect, it } from 'vitest'
import { CLIP_BENEFITS, defaultPrizes, seedClipBenefits } from '../../src/domain/clipuri/benefits'
import { createMemoryStore } from '../../src/domain/store'

describe('beneficii pentru clipuri', () => {
  it('șapte beneficii, toate „exemplu”, a doua rulare nu adaugă nimic', () => {
    const s = createMemoryStore()
    seedClipBenefits(s)
    expect(s.benefits.size).toBe(7)
    expect([...s.benefits.values()].every((b) => b.example)).toBe(true)
    expect([...s.benefits.values()].map((b) => b.name)).toContain('Acces backstage și timp cu artistul preferat')
    seedClipBenefits(s)
    expect(s.benefits.size).toBe(7)
  })
  it('premiile acoperă locurile 1 până la 10 o singură dată, în ordinea cerută', () => {
    const s = createMemoryStore()
    seedClipBenefits(s)
    const prizes = defaultPrizes()
    const places = prizes.flatMap((p) => Array.from({ length: p.place_to - p.place_from + 1 }, (_, i) => p.place_from + i))
    expect(places).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    expect(prizes.slice(0, 3).map((p) => p.label)).toEqual(['Acces backstage și timp cu artistul preferat', 'Acces backstage', 'Brățări VIP pentru grupul tău'])
    expect(prizes.every((p) => s.benefits.has(p.benefit_id))).toBe(true)
    expect(CLIP_BENEFITS).toHaveLength(7)
  })
})
