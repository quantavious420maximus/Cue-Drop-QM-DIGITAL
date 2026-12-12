import { describe, expect, it } from 'vitest'
import type { MessagesClient } from '../../src/domain/juridic/claude-extractor'
import { claudeClassifier, keywordClassifier, normalize, pickClassifier } from '../../src/domain/suport/classifier'
import type { Intent } from '../../src/domain/suport/types'
import { FAQ } from './faq'

const EXTRA: [string, Intent][] = [
  ['Până când pot face check-in?', 'checkin_deadline'],
  ['Cât costă taxa de check-in?', 'checkin_fee'],
  ['Până când îmi pot personaliza biletul?', 'personalize_deadline'],
  ['Câte rate mai am de plătit?', 'installments'],
  ['Care este soldul brățării mele?', 'wristband_balance'],
  ['Vreau să știu ce meniu e la bar', 'other'],
  ['How do I get my money back?', 'refund'],
  ['I lost my ticket', 'lost_ticket'],
  ['What is the age limit?', 'age'],
]

describe('clasificatorul pe cuvinte-cheie', () => {
  it.each(FAQ)('întrebarea din FAQ „%s” este %s', async (q, intent) => {
    expect(await keywordClassifier.classify(q)).toBe(intent)
  })

  it.each(EXTRA)('„%s” este %s', async (q, intent) => {
    expect(await keywordClassifier.classify(q)).toBe(intent)
  })

  it('nu ține cont de diacritice sau de majuscule', async () => {
    expect(await keywordClassifier.classify('CARE ESTE LIMITA DE VARSTA?')).toBe('age')
    expect(await keywordClassifier.classify('Ce se intampla daca evenimentul e anulat')).toBe('event_cancelled')
    expect(normalize('Brățară ȘȚâî')).toBe('bratara stai')
  })
})

describe('clasificatorul Claude', () => {
  const fake = (text: string | Error): MessagesClient => ({
    messages: {
      create: async () => {
        if (text instanceof Error) throw text
        return { content: [{ type: 'text', text }], stop_reason: 'end_turn' }
      },
    },
  })

  it('folosește intenția din răspunsul modelului', async () => {
    expect(await claudeClassifier(fake('{"intent":"transfer"}')).classify('Cum dau biletul unui prieten?')).toBe('transfer')
  })

  it('răspuns invalid, intenție necunoscută sau eroare cad pe cuvintele-cheie', async () => {
    const q = 'Care este limita de vârstă?'
    expect(await claudeClassifier(fake('nu e json')).classify(q)).toBe('age')
    expect(await claudeClassifier(fake('{"intent":"inventat"}')).classify(q)).toBe('age')
    expect(await claudeClassifier(fake(new Error('rețea căzută'))).classify(q)).toBe('age')
  })

  it('fără ANTHROPIC_API_KEY se alege clasificatorul pe cuvinte-cheie', () => {
    expect(pickClassifier({})).toBe(keywordClassifier)
    expect(pickClassifier({ ANTHROPIC_API_KEY: '  ' })).toBe(keywordClassifier)
    expect(pickClassifier({ ANTHROPIC_API_KEY: 'cheie-de-test' })).not.toBe(keywordClassifier)
  })
})
