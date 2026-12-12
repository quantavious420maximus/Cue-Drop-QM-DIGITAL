import { describe, expect, it } from 'vitest'
import { reasonText } from '../../src/domain/recomandari/reasons'
import { tr } from '../../src/lib/i18n/glossary-pages'

const RO_ONLY = /[ăâîșțĂÂÎȘȚ]|\b(mai|sunt|vii|din|cu|și|nu|ai|în)\b/

describe('ofertele de pe „Biletul meu”, în engleză', () => {
  const cases = [
    { gap: 'transport', city: 'Cluj-Napoca', group: 1, title: 'Autocar din Cluj', places_left: 12 },
    { gap: 'transport', city: 'Iași', group: 3, title: 'Autocar din Iași', places_left: 1 },
    { gap: 'transport', city: null, group: 1, title: 'Autocar', places_left: null },
    { gap: 'cazare', city: 'Timișoara', group: 2, title: 'Camping Pass', places_left: 25 },
    { gap: 'fast_lane', city: 'Cluj-Napoca', group: 1, title: 'Fast lane', places_left: 40 },
    { gap: 'fast_lane', city: null, group: 4, title: 'Fast lane', places_left: null },
    { gap: 'upgrade', city: 'București', group: 12, title: 'Upgrade', places_left: null, upgrade_to: 'VIP — 5 Days Pass', upgrade_price: 7085 },
  ] as const

  it('fiecare formă pe care o scrie domeniul are engleză, fără cuvinte românești rămase', () => {
    for (const c of cases) {
      const ro = reasonText({ ...c })
      const en = tr('en', ro)
      expect(en, ro).not.toBe(ro)
      expect(en.replace(/Cluj-Napoca|Iași|Timișoara|București|VIP — 5 Days Pass|Camping Pass/g, ''), ro).not.toMatch(RO_ONLY)
      expect(tr('ro', ro)).toBe(ro)
    }
  })

  it('exemple exacte', () => {
    expect(tr('en', reasonText({ gap: 'transport', city: 'Cluj-Napoca', group: 1, title: 'x', places_left: 12 }))).toBe('You come from Cluj-Napoca: 12 places left on the coach.')
    expect(tr('en', reasonText({ gap: 'upgrade', city: 'Cluj-Napoca', group: 1, title: 'x', places_left: null, upgrade_to: 'Plus Pass', upgrade_price: 7085 }))).toBe('You come from Cluj-Napoca: the ticket can go up to Plus Pass, for 70.85 RON more per ticket.')
    expect(tr('en', 'Upgrade la Plus Pass')).toBe('Upgrade to Plus Pass')
    expect(tr('en', 'Autocar din Cluj')).toBe('Coach from Cluj')
  })
})
