import { describe, expect, it } from 'vitest'
import { ERROR_TEXT, STEPS } from '../../src/domain/evenimente/types'
import { WAITING_STATES } from '../../src/domain/evenimente/ready'
import { TEMPLATES } from '../../src/domain/structura/builder/templates'
import { DICT } from '../../src/lib/i18n'
import { eventErrorKey } from '../../src/lib/i18n/dict/evenimente'

const both = (key: string) => {
  expect(DICT.ro[key as 'ev.title'], `ro ${key}`).toBeTruthy()
  expect(DICT.en[key as 'ev.title'], `en ${key}`).toBeTruthy()
}

describe('textele evenimentelor, în ambele limbi', () => {
  it('fiecare cod de refuz are text', () => {
    for (const code of Object.keys(ERROR_TEXT)) {
      expect(eventErrorKey(code)).toBe(`ev.e.${code}`)
      both(`ev.e.${code}`)
    }
    expect(eventErrorKey('COD_NECUNOSCUT')).toBe('ev.e.UNKNOWN')
  })
  it('fiecare pas și fiecare șablon are nume, iar șablonul are și descriere', () => {
    for (const n of STEPS) both(`ev.step.${n}`)
    for (const t of TEMPLATES) {
      both(`ev.tpl.${t.id}.name`)
      both(`ev.tpl.${t.id}.blurb`)
    }
  })
  it('fiecare stare de așteptare din „Gata de lucru” are etichetă', () => {
    for (const s of WAITING_STATES) both(`ev.ready.wait.${s}`)
  })
  it('meniul are intrarea', () => {
    expect(DICT.ro['nav.evenimente']).toBe('Evenimente')
    expect(DICT.en['nav.evenimente']).toBe('Events')
  })
  it('româna are diacriticele la locul lor', () => {
    expect(DICT.ro['ev.s5.finish']).toBe('Termină pregătirea')
    expect(DICT.ro['ev.ready.yes']).toContain('șef')
    expect(DICT.ro['ev.e.NAME_SHORT']).toContain('caractere')
    expect(DICT.ro['ev.only.title']).toContain('doar')
  })
  it('textele pentru oameni nu spun „demo” ca să ascundă ceva: pagina doar-demo spune ce arată și unde duce înapoi', () => {
    expect(DICT.ro['ev.only.body']).toContain('{name}')
    expect(DICT.en['ev.only.body']).toContain('{name}')
    both('ev.bar.back')
  })
})
