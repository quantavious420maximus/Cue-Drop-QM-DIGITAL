import { describe, expect, it } from 'vitest'
import { CONSENT_KINDS, CONSENT_TEXT, DEMO_NOTE } from '../../src/domain/locatie/consent'
import { translate, type Key } from '../../src/lib/i18n'

/** The location page shows the agreements from the dictionary; the domain writes the same Romanian for the API. The two must not drift apart. */
describe('pagina de locație: româna din dicționar este cea a domeniului', () => {
  it('titlul, paragrafele și răspunsurile fiecărui acord', () => {
    for (const kind of CONSENT_KINDS) {
      const text = CONSENT_TEXT[kind]
      expect(translate('ro', `loc.c.${kind}.title`)).toBe(text.title)
      expect(translate('ro', `loc.c.${kind}.yes`)).toBe(text.yes)
      expect(translate('ro', 'loc.c.no')).toBe(text.no)
      text.body.forEach((p, i) => expect(translate('ro', `loc.c.${kind}.b${i + 1}` as Key)).toBe(p))
      // and no paragraph of the dictionary is left over
      expect(translate('ro', `loc.c.${kind}.b${text.body.length + 1}` as Key)).toBe(`loc.c.${kind}.b${text.body.length + 1}`)
    }
  })
  it('nota de demo a acordurilor este în propoziția paginii', () => {
    expect(translate('ro', 'loc.c.note')).toContain(DEMO_NOTE)
    expect(translate('en', 'loc.c.note')).toContain('demo text')
  })
})
