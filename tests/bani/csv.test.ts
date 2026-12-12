import { describe, expect, it } from 'vitest'
import { BOM, field, line, toCsv } from '../../src/domain/bani/csv'

describe('CSV: UTF-8 cu BOM, ghilimele corecte', () => {
  it('fișierul începe cu BOM și păstrează diacriticele', () => {
    const out = toCsv(['Loc', 'Sumă'], [['Țară și șoapte', 12.5]])
    expect(out.startsWith(BOM)).toBe(true)
    expect(out).toContain('Țară și șoapte')
    expect(Buffer.from(out, 'utf8').subarray(0, 3).toString('hex')).toBe('efbbbf')
    expect(out.endsWith('\r\n')).toBe(true)
  })
  it('ghilimelele, separatorul și rândurile noi sunt scăpate', () => {
    expect(field('a;b')).toBe('"a;b"')
    expect(field('spune "da"')).toBe('"spune ""da"""')
    expect(field('două\nrânduri')).toBe('două rânduri')
    expect(field(' margine ')).toBe('" margine "')
    expect(field('simplu')).toBe('simplu')
  })
  it('numerele au virgulă zecimală, nulul e gol, o formulă nu se execută', () => {
    expect(line([1.5, 2, null, 'x'])).toBe('1,5;2;;x')
    expect(field('=SUM(A1:A9)')).toBe("'=SUM(A1:A9)")
    expect(field('+40 700')).toBe("'+40 700")
    expect(field('@cmd')).toBe("'@cmd")
    expect(field('-ceva')).toBe("'-ceva")
    expect(field(-5)).toBe('-5')
  })
})
