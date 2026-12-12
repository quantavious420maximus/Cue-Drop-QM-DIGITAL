import { describe, expect, it } from 'vitest'
import { SCENARIOS } from '../../src/domain/scenarii/catalog'
import { STUDIO_WAITS } from '../../src/domain/scenarii/studio'
import { knownScenario, trScenario } from '../../src/lib/i18n/glossary-scenarios'

const RO_ONLY = /[ăâîșțşţĂÂÎȘȚŞŢ]/

describe('scenariile din Regie, în engleză', () => {
  const strings = SCENARIOS.flatMap((s) => [s.title, s.summary, ...s.cast.map((p) => p.title), ...s.steps.flatMap((st) => [st.label, st.caption, st.decision ?? ''])]).filter(Boolean)

  it('fiecare titlu, rezumat, pas, legendă și decizie are engleză', () => {
    expect(strings.length).toBeGreaterThan(250)
    expect([...new Set(strings)].filter((x) => !knownScenario(x))).toEqual([])
  })

  it('engleza nu are diacritice românești în afara numelor proprii și a celor între ghilimele, nici linii de pauză', () => {
    for (const x of new Set(strings)) {
      const en = trScenario('en', x)
      expect(en, x).not.toMatch(/[—–]/)
      expect(en.replace(/Nisipul Cântă|Timișoara|Valul de vară/g, '').replace(/“[^”]*”/g, ''), x).not.toMatch(RO_ONLY)
    }
  })

  it('motivele pentru care un pas Studio așteaptă au engleză', () => {
    expect(STUDIO_WAITS.length).toBeGreaterThan(5)
    expect(STUDIO_WAITS.filter((x) => !knownScenario(x))).toEqual([])
  })

  it('romana ramane neatinsa', () => {
    for (const x of strings) expect(trScenario('ro', x)).toBe(x)
  })

  it('motivele pentru care un scenariu nu pornește se traduc', () => {
    expect(trScenario('en', 'Structura nu e încărcată. Apasă „Pornește de la zero”.')).toContain('Start from zero')
    expect(trScenario('en', '„Nisipul Cântă” a fost deja schimbat în program. Apasă „Pornește de la zero” ca să joci scenariul din nou.')).toContain('already changed')
  })
})
