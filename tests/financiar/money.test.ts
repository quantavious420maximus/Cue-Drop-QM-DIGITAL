import { describe, expect, it } from 'vitest'
import { formatLei, parseLei } from '../../src/domain/financiar/money'

describe('banii în lei, cu formatul românesc', () => {
  it('pune puncte la mii și virgulă la zecimale', () => {
    expect(formatLei(0)).toBe('0,00 lei')
    expect(formatLei(5)).toBe('0,05 lei')
    expect(formatLei(123456)).toBe('1.234,56 lei')
    expect(formatLei(100_000_000)).toBe('1.000.000,00 lei')
    expect(formatLei(-250)).toBe('-2,50 lei')
    expect(formatLei(1200, false)).toBe('12,00')
  })
  it('citește ce scrie un om și respinge ce nu e sumă', () => {
    expect(parseLei('1.234,50')).toBe(123450)
    expect(parseLei('1234,5 lei')).toBe(123450)
    expect(parseLei('12')).toBe(1200)
    expect(parseLei('abc')).toBeNull()
    expect(parseLei('1,234,5')).toBeNull()
  })
  it('nu pierde bani la rotunjire: suma pe bani întregi se citește înapoi la fel', () => {
    for (const bani of [1, 99, 100, 101, 99_999, 123_456_789]) expect(parseLei(formatLei(bani))).toBe(bani)
  })
})
