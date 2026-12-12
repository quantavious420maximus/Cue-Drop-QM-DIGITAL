import { beforeEach, describe, expect, it } from 'vitest'
import { detectConflicts, recordConflicts } from '../../src/domain/juridic/conflicts'
import { seedJuridic } from '../../src/domain/juridic/seed'
import { list } from '../../src/domain/journal'
import { addRule } from '../../src/domain/spine/rules'
import { createMemoryStore, type Store } from '../../src/domain/store'

const now = new Date('2026-12-01T10:00:00Z')
let s: Store
beforeEach(() => {
  s = createMemoryStore()
  seedJuridic(s, now)
})

describe('detectConflicts', () => {
  it('cele patru contradicții din seed sunt detectate', () => {
    const c = detectConflicts(s, { dataset: 'inventat' })
    expect(c.map((x) => x.key).sort()).toEqual(['age', 'checkin.fee', 'personalize.deadline', 'refund.deadline'])
    const fee = c.find((x) => x.key === 'checkin.fee')!
    expect(fee.rules.map((r) => r.value).sort()).toEqual(['50 RON', '75 RON'])
    expect(fee.rules.every((r) => r.document !== '' && r.source_sentence !== '')).toBe(true)
    expect(new Set(fee.rules.map((r) => r.document)).size).toBe(2)
  })

  it('niciuna nu e raportată pentru setul real', () => {
    expect(detectConflicts(s, { dataset: 'real' })).toEqual([])
    expect(detectConflicts(s)).toHaveLength(4)
  })

  it('regulile cu cheia generală „other” nu se contrazic între ele', () => {
    for (const [value, document] of [['5 zile', 'Contract A'], ['14 zile', 'Contract B']]) {
      addRule(s, { key: 'other.deadline', statement: 'x', value, valid_from: null, valid_to: null, document, source_sentence: 'x', confirmed_by: 'test' })
    }
    expect(detectConflicts(s)).toHaveLength(4)
  })

  it('valabilități disjuncte sau valori egale nu intră în conflict', () => {
    const base = { key: 'x.fee', statement: 's', document: 'D', source_sentence: 'f', confirmed_by: 'u' }
    addRule(s, { ...base, value: '1', valid_from: '2027-01-01', valid_to: '2027-01-31' })
    addRule(s, { ...base, value: '2', valid_from: '2027-02-01', valid_to: null })
    addRule(s, { ...base, key: 'y.fee', value: '5', valid_from: null, valid_to: null })
    addRule(s, { ...base, key: 'y.fee', value: '5', valid_from: null, valid_to: null })
    expect(detectConflicts(s).map((c) => c.key)).not.toContain('x.fee')
    expect(detectConflicts(s).map((c) => c.key)).not.toContain('y.fee')
  })

  it('recordConflicts scrie conflict.detected o singură dată', () => {
    recordConflicts(s, now)
    recordConflicts(s, now)
    expect(list(s, { type: 'conflict.detected' })).toHaveLength(4)
  })
})
