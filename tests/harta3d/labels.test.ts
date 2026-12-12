import { describe, expect, it } from 'vitest'
import { labelRank, MAX_TEXT_PX, resolveLabels, TEXT_PX, tierOf, type LabelRect } from '../../src/components/harta3d/labels'

describe('niveluri de detaliu pentru etichete', () => {
  it('cele patru scene și cele două intrări se văd mereu; barurile, standurile și restul doar de aproape', () => {
    expect(tierOf({ kind: 'scena', size: 'mare', label: 'Nibiru Arena' })).toBe('major')
    expect(tierOf({ kind: 'scena', size: 'acoperita', label: 'The Fool Stand-up Comedy' })).toBe('major')
    expect(tierOf({ kind: 'scena', size: 'platforma', label: 'The Bus' })).toBe('minor')
    expect(tierOf({ kind: 'poarta', size: null, label: 'Intrarea de nord-vest' })).toBe('major')
    expect(tierOf({ kind: 'poarta', size: null, label: 'Fast Lane sud-est' })).toBe('minor')
    for (const kind of ['bar', 'stand', 'magazin', 'bloc_sanitar', 'punct_info', 'central', 'generic'] as const) expect(tierOf({ kind, size: null, label: 'x' }), kind).toBe('minor')
    expect(tierOf({ kind: 'sector', size: null, label: 'Zona 1' })).toBe('zone')
  })

  it('textul unei etichete nu trece de 18 px, nici la hover', () => {
    for (const px of Object.values(TEXT_PX)) expect(px * 1.1).toBeLessThanOrEqual(MAX_TEXT_PX)
    expect(MAX_TEXT_PX).toBeLessThanOrEqual(18)
  })
})

describe('etichetele nu se mai suprapun', () => {
  const rect = (x0: number, y0: number, rank: number, wanted = true): LabelRect => ({ x0, y0, x1: x0 + 100, y1: y0 + 24, rank, wanted })

  it('din două etichete care se calcă, cea mai importantă rămâne, iar cealaltă cedează', () => {
    const hidden = resolveLabels(new Map([['zona-essence', rect(10, 10, 5)], ['essence-stage', rect(40, 14, 10)], ['poarta', rect(400, 300, 10)]]))
    expect([...hidden]).toEqual(['zona-essence'])
  })

  it('una deschisă sau sub cursor bate scena, iar o etichetă care nu vrea să se vadă nu ia loc', () => {
    expect([...resolveLabels(new Map([['scena', rect(10, 10, 11)], ['deschisa', rect(30, 12, 100)]]))]).toEqual(['scena'])
    expect([...resolveLabels(new Map([['scena', rect(10, 10, 11)], ['mica', rect(30, 12, 1, false)]]))]).toEqual([])
  })

  it('aceeași alegere la fiecare cadru, chiar dacă rangurile sunt egale: decide id-ul', () => {
    const entries = new Map([['b', rect(10, 10, 5)], ['a', rect(20, 12, 5)]])
    expect([...resolveLabels(entries)]).toEqual(['b'])
    expect([...resolveLabels(new Map([...entries].reverse()))]).toEqual(['b'])
  })

  it('două etichete la distanță una de alta rămân amândouă, iar rangul urmează nivelul', () => {
    expect(resolveLabels(new Map([['a', rect(0, 0, 5)], ['b', rect(0, 200, 5)]])).size).toBe(0)
    const stage = { kind: 'scena', main: false } as const
    expect(labelRank('major', stage, false, false)).toBeGreaterThan(labelRank('zone', { kind: 'sector', main: false }, false, false))
    expect(labelRank('minor', { kind: 'bar', main: false }, true, false)).toBeGreaterThan(labelRank('zone', { kind: 'sector', main: false }, false, false))
    expect(labelRank('minor', { kind: 'bar', main: false }, false, true)).toBe(100)
  })
})
