import { describe, expect, it } from 'vitest'
import { ACCREDITATION_TYPES, GATE_REFUSALS } from '../../src/domain/acreditari/types'
import { DICT } from '../../src/lib/i18n'
import { refusalKey } from '../../src/lib/i18n/dict/acreditari'

describe('textele acreditărilor, în ambele limbi', () => {
  it('fiecare motiv de refuz, tip și stare are text în română și engleză', () => {
    for (const code of GATE_REFUSALS) {
      expect(refusalKey(code)).toBe(`acr.refuse.${code}`)
      expect(DICT.ro[refusalKey(code)], code).toBeTruthy()
      expect(DICT.en[refusalKey(code)], code).toBeTruthy()
    }
    expect(refusalKey('COD_NECUNOSCUT')).toBe('acr.refuse.UNKNOWN')
    for (const t of ACCREDITATION_TYPES) expect(DICT.en[`acr.type.${t}` as 'acr.type.staff']).toBeTruthy()
    for (const s of ['activa', 'retrasa', 'expirata', 'inca_nevalabila']) expect(DICT.ro[`acr.st.${s}` as 'acr.st.activa']).toBeTruthy()
  })

  it('fără linii lungi de pauză în text; diacriticele la locul lor', () => {
    for (const lang of ['ro', 'en'] as const) for (const [k, v] of Object.entries(DICT[lang])) if (k.startsWith('acr.') || k.startsWith('nav.acr') || k === 'nav.poarta') expect(v, `${lang} ${k}`).not.toMatch(/—/)
    expect(DICT.ro['acr.title']).toBe('Acreditări')
    expect(DICT.ro['acr.st.inca_nevalabila']).toBe('Încă nevalabilă')
    expect(DICT.ro['acr.type.presa']).toBe('Presă')
    expect(DICT.ro['nav.poarta']).toBe('Poartă')
  })
})
