import { describe, expect, it } from 'vitest'
import { follow, tokens, wordsOf } from '../../src/domain/prezentare/follow'

const lines = ['Așa că ne-am pus o singură întrebare.', 'Poate un singur om să conducă o seară ca asta de pe telefon?']

describe('prompterul urmărește ce spui', () => {
  it('desparte frazele în cuvinte, păstrând textul de afișat', () => {
    const w = wordsOf(lines)
    expect(w[0]).toEqual({ text: 'Așa', key: 'asa', line: 0 })
    expect(w.at(-1)).toEqual({ text: 'telefon?', key: 'telefon', line: 1 })
    expect(w.filter((x) => x.line === 0)).toHaveLength(7)
  })
  it('compară fără diacritice și fără semne', () => {
    expect(tokens('Întrebare, ÎNTREBARE!')).toEqual(['intrebare', 'intrebare'])
  })
  it('înaintează cu cuvintele auzite, în ordine', () => {
    const w = wordsOf(lines)
    expect(follow(w, 0, 'asa ca ne-am pus')).toBe(4)
  })
  it('sare peste un cuvânt înghițit, dar nu mai departe de câteva cuvinte', () => {
    const w = wordsOf(lines)
    expect(follow(w, 0, 'asa ne-am')).toBe(3)
    expect(follow(w, 0, 'telefon')).toBe(0)
  })
  it('un cuvânt care nu e în text nu mișcă nimic', () => {
    expect(follow(wordsOf(lines), 3, 'banana')).toBe(3)
  })
})
