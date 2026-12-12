import { describe, expect, it } from 'vitest'
import { summaryText, type SummaryCounts } from '../../src/domain/consola/summary'
import { knownSignal, trSignal } from '../../src/lib/i18n/glossary-signals'

const counts = (c: Omit<SummaryCounts, 'by_source'>): SummaryCounts => ({ ...c, by_source: { juridic: 0, suport: 0, clipuri: 0, recomandari: 0, antifrauda: 0, logistica: 0, lansare: 0 } })

describe('„Ce arde azi” în engleză: rezumatul și semnalele', () => {
  it('rezumatul zilei are engleză pentru zero, unul și mai multe semnale', () => {
    const texts = [
      summaryText(counts({ total: 0, urgent: 0, first_source: null, busiest_source: null, busiest_count: 0 })),
      summaryText(counts({ total: 1, urgent: 1, first_source: 'juridic', busiest_source: 'juridic', busiest_count: 1 })),
      summaryText(counts({ total: 7, urgent: 5, first_source: 'logistica', busiest_source: 'juridic', busiest_count: 4 })),
      summaryText(counts({ total: 3, urgent: 0, first_source: 'suport', busiest_source: 'clipuri', busiest_count: 2 })),
    ]
    for (const t of texts) expect(knownSignal(t), t).toBe(true)
    expect(trSignal('en', texts[2])).toBe('Today there are 7 signals, and 5 are urgent. Most come from Legal: 4 signals. Start with Logistics, because that is where it is most serious.')
    expect(trSignal('en', texts[1])).toBe('Today there is one signal, and one is urgent. Most come from Legal: 1 signal. Start with Legal, because that is where it is most serious.')
  })

  it('titlurile păstrează numele și cheile, restul e în engleză; româna rămâne neatinsă', () => {
    expect(trSignal('en', 'Contradicție la „age”')).toBe('Contradiction on "age"')
    expect(trSignal('en', 'Duo Umbrela Roșie întârzie 20 de minute')).toBe('Duo Umbrela Roșie is 20 minutes late')
    expect(trSignal('en', 'Duo Umbrela Roșie întârzie 1 minut')).toBe('Duo Umbrela Roșie is 1 minute late')
    expect(trSignal('ro', 'Contradicție la „age”')).toBe('Contradicție la „age”')
    expect(trSignal('en', 'O propoziție pe care nu o știe')).toBe('O propoziție pe care nu o știe')
  })

  it('jurnalul de incident și variantele unui incident au engleză, iar un titlu cu două puncte necunoscut rămâne cum e', () => {
    expect(trSignal('en', 'Bar 3: stoc scăzut')).toBe('Bar 3: low stock')
    expect(trSignal('en', 'Sarcină întârziată: Avansul se plătește')).toBe('Overdue task: Avansul se plătește')
    expect(trSignal('en', 'Problema apare la Comandă. Decide: Director financiar, Larisa Scânteieru.')).toBe('The problem appears at Comandă. Decides: Director financiar, Larisa Scânteieru.')
    expect(trSignal('en', 'Mută cu 20 de minute')).toBe('Move by 20 minutes')
    expect(trSignal('en', 'Atinge 0 transporturi, 0 sarcini și 0 bilete de o zi.')).toBe('It touches 0 transports, 0 tasks and 0 one-day tickets.')
    expect(trSignal('en', 'Ceva: altceva')).toBe('Ceva: altceva')
    expect(knownSignal('Ceva: altceva')).toBe(false)
  })
})
