import { describe, expect, it } from 'vitest'
import { feeFor, toBani, toRon } from '../../src/domain/money'

describe('money', () => {
  it('converts RON to bani and back without float drift', () => {
    expect(toBani(875.55)).toBe(87555)
    expect(toRon(292665)).toBe(2926.65)
    expect(toBani(875.55) * 3 + toBani(100) * 3).toBe(292665)
  })

  it('computes fees in bani', () => {
    expect(feeFor({ price: 87555, fee_type: 'fixed', fee_amount: 100 })).toBe(10000)
    expect(feeFor({ price: 100000, fee_type: 'percent', fee_amount: 30 })).toBe(30000)
    expect(feeFor({ price: null, fee_type: 'fixed', fee_amount: 0 })).toBe(0)
  })

  it('rounds half up to whole bani', () => {
    expect(feeFor({ price: 1005, fee_type: 'percent', fee_amount: 50 })).toBe(503) // 502.5 -> 503
    expect(feeFor({ price: 100, fee_type: 'fixed', fee_amount: 18.87 })).toBe(1887)
  })
})
