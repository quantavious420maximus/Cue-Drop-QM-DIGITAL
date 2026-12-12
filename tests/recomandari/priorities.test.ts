import { describe, expect, it } from 'vitest'
import { list } from '../../src/domain/journal'
import { getPriorities, setPriorities } from '../../src/domain/recomandari/priorities'
import { NOW, setup } from './helpers'

describe('priorități', () => {
  it('implicit toate golurile sunt active, cu pondere egală', () => {
    expect(getPriorities(setup())).toEqual([
      { gap: 'transport', weight: 1, note: '', active: true },
      { gap: 'cazare', weight: 1, note: '', active: true },
      { gap: 'fast_lane', weight: 1, note: '', active: true },
      { gap: 'upgrade', weight: 1, note: '', active: true },
    ])
  })

  it('setPriorities schimbă doar rândurile date și scrie în jurnal', () => {
    const s = setup()
    const r = setPriorities(s, [{ gap: 'cazare', weight: 5, note: ' Săptămâna asta: cazare ', active: true }], NOW)
    expect(r.ok).toBe(true)
    expect(getPriorities(s).find((p) => p.gap === 'cazare')).toEqual({ gap: 'cazare', weight: 5, note: 'Săptămâna asta: cazare', active: true })
    expect(getPriorities(s).find((p) => p.gap === 'transport')?.weight).toBe(1)
    expect(list(s, { type: 'priorities.changed' })).toHaveLength(1)
  })

  it('o valoare greșită nu schimbă nimic', () => {
    const s = setup()
    const before = JSON.stringify(getPriorities(s))
    for (const bad of [
      [{ gap: 'cazare', weight: 1.5, note: '', active: true }],
      [{ gap: 'cazare', weight: -1, note: '', active: true }],
      [{ gap: 'cazare', weight: 101, note: '', active: true }],
      [{ gap: 'cazare', weight: 1, note: 'x'.repeat(201), active: true }],
      [{ gap: 'nu_exista', weight: 1, note: '', active: true }],
      [{ gap: 'cazare', weight: 1, note: '', active: true }, { gap: 'cazare', weight: 2, note: '', active: true }],
    ]) {
      const r = setPriorities(s, bad as never, NOW)
      expect(r.ok).toBe(false)
    }
    expect(JSON.stringify(getPriorities(s))).toBe(before)
    expect(list(s, { type: 'priorities.changed' })).toHaveLength(0)
  })
})
