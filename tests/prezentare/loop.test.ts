import { describe, expect, it } from 'vitest'
import { BEATS, beatOf, beatProgress } from '../../src/domain/prezentare/loop'
import { PITCH_STEPS } from '../../src/domain/prezentare/steps'

describe('bucla pitch-ului: miză, întrebare, falsa pistă, reagățare', () => {
  it('are cele patru momente, în ordine', () => {
    expect(BEATS).toEqual(['miza', 'intrebarea', 'falsa-pista', 'reagatarea'])
  })
  it('fiecare pas are un moment, iar momentele vin în ordine, fără întoarceri', () => {
    const seq = PITCH_STEPS.map((s) => BEATS.indexOf(beatOf(s.id)))
    expect(seq.every((v, i) => i === 0 || v >= seq[i - 1])).toBe(true)
    expect(new Set(seq).size).toBe(4)
    expect(beatOf('seara')).toBe('miza')
    expect(beatOf('poarta')).toBe('intrebarea')
    expect(beatOf('tranzitia')).toBe('falsa-pista')
    expect(beatOf('cererea')).toBe('reagatarea')
  })
  it('progresul spune momentul și cât din el a trecut', () => {
    expect(beatProgress(null)).toEqual({ beat: null, index: -1, within: 0 })
    expect(beatProgress('seara')).toMatchObject({ beat: 'miza', index: 0 })
    const last = beatProgress('cererea')
    expect(last).toMatchObject({ beat: 'reagatarea', index: 3, within: 1 })
  })
})
