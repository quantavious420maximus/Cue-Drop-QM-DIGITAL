import { describe, expect, it } from 'vitest'
import { ERROR_TEXT } from '../../src/domain/oameni/errors'
import { DICT } from '../../src/lib/i18n'
import { errorKey } from '../../src/lib/i18n/dict/oameni'
import { INVITATION_STATES, PERSON_STATUSES } from '../../src/domain/oameni/types'

describe('textele paginii Oameni, în ambele limbi', () => {
  it('fiecare cod de refuz al domeniului are text în română și engleză', () => {
    for (const code of Object.keys(ERROR_TEXT)) {
      const key = errorKey(code)
      expect(key, code).toBe(`oam.e.${code}`)
      expect(DICT.ro[key], `ro ${code}`).toBeTruthy()
      expect(DICT.en[key], `en ${code}`).toBeTruthy()
    }
    expect(errorKey('COD_NECUNOSCUT')).toBe('oam.e.UNKNOWN')
  })

  it('fiecare stare de om și de invitație are etichetă', () => {
    for (const s of [...PERSON_STATUSES, 'demo']) expect(DICT.en[`oam.st.${s}` as 'oam.st.demo']).toBeTruthy()
    for (const s of INVITATION_STATES) expect(DICT.ro[`oam.inv.st.${s}` as 'oam.inv.st.trimisa']).toBeTruthy()
  })

  it('titlul paginii și intrarea din meniu există în ambele limbi', () => {
    expect(DICT.ro['nav.oameni']).toBe('Oameni')
    expect(DICT.en['nav.oameni']).toBe('People')
  })

  it('romana are diacriticele la locul lor în câteva cuvinte-cheie', () => {
    expect(DICT.ro['oam.imp.sample.csv']).toContain('firmă')
    expect(DICT.ro['oam.k.free']).toBe('Fără post')
    expect(DICT.ro['oam.st.invitat']).toBe('Invitat')
    expect(DICT.ro['oam.e.TOO_MANY_ROWS']).toContain('într-un')
  })
})
