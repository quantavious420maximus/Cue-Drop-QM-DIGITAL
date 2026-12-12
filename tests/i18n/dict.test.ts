import { describe, expect, it } from 'vitest'
import { DICT, PARTS, translate, type Key } from '../../src/lib/i18n'
import { formatMoney, formatNumber, parseLang } from '../../src/lib/i18n/lang'

const RO_ONLY = /[ăâîșțşţĂÂÎȘȚŞŢ]/
const keys = Object.keys(DICT.ro) as Key[]

describe('dicționarul RO / EN', () => {
  it('fiecare cheie are text în ambele limbi, nevid', () => {
    expect(keys.length).toBeGreaterThan(50)
    for (const k of keys) {
      expect(DICT.ro[k], `ro ${k}`).toBeTruthy()
      expect(DICT.en[k], `en ${k}`).toBeTruthy()
    }
    expect(Object.keys(DICT.en).sort()).toEqual([...keys].sort())
  })

  it('nicio cheie nu apare în două module', () => {
    const all = PARTS.flatMap((p) => Object.keys(p.ro))
    expect(all.length).toBe(new Set(all).size)
  })

  it('nicio valoare engleză nu are diacritice românești', () => {
    expect(keys.filter((k) => RO_ONLY.test(DICT.en[k]))).toEqual([])
  })

  it('nicio valoare nu are linie lungă de pauză', () => {
    for (const lang of ['ro', 'en'] as const) expect(keys.filter((k) => /[—–]/.test(DICT[lang][k]))).toEqual([])
  })

  it('aceleași locuri de completat în ambele limbi', () => {
    const slots = (s: string): string => (s.match(/\{\w+\}/g) ?? []).sort().join(',')
    expect(keys.filter((k) => slots(DICT.ro[k]) !== slots(DICT.en[k]))).toEqual([])
  })

  it('completează locurile și lasă neatins ce nu are valoare', () => {
    expect(translate('en', 'tour.progress', { at: 3, of: 10 })).toBe('3 of 10')
    expect(translate('ro', 'tour.progress', { at: 3, of: 10 })).toBe('3 din 10')
    expect(translate('en', 'tour.progress', { at: 3 })).toBe('3 of {of}')
  })
})

describe('formate pe limbă', () => {
  it('limba vine din cookie, altfel română', () => {
    expect(parseLang('en')).toBe('en')
    expect(parseLang('fr')).toBe('ro')
    expect(parseLang(undefined)).toBe('ro')
  })
  it('numerele și banii urmează limba', () => {
    expect(formatNumber('en', 12345)).toBe('12,345')
    expect(formatNumber('ro', 12345)).toBe('12.345')
    expect(formatMoney('en', 125000)).toContain('1,250')
    expect(formatMoney('ro', 125000)).toContain('1.250')
  })
})
