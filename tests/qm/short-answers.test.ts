import { describe, expect, it } from 'vitest'
import { alleyDistance } from '../../src/domain/qm/alleys'
import { CONTRACTS_READ_OUT } from '../../src/domain/qm/know-tools'
import { speechText } from '../../src/domain/qm/speech'
import { toolByName } from '../../src/domain/qm/tools'
import { runTurn } from '../../src/domain/qm/turn'
import { ALL_SCOPE, controlStore, ctxFor, NIGHT, SECRET } from './helpers'

/**
 * The answers that were too long to listen to (rehearsal, item 12): the people of one place with a field of their record, and the contracts of one firm.
 * What is the same for everybody is said once; one count; the offer for what is not read out says how many, and what to ask.
 */
const store = controlStore()
const ask = async (text: string, lang: 'ro' | 'en') => runTurn({ store, scope: ALL_SCOPE, now: NIGHT, who: 'owner', actor_label: 'Proprietar', secret: SECRET, distance: alleyDistance(store), lang, text })
const count = (hay: string, needle: string): number => hay.split(needle).length - 1

describe('oamenii unui loc, cu un câmp din dosar: contractul comun o dată, o singură numărătoare', () => {
  for (const lang of ['ro', 'en'] as const) {
    it(`${lang}: „când s-a născut omul de la blocul sanitar 3 și ce contract are”`, async () => {
      const r = await ask('Când s-a născut omul de la blocul sanitar 3 și ce contract are?', lang)
      expect(r.meta.tools).toEqual(['people_with'])
      // the firm contract and its signing date are said once, not once per person
      expect(count(r.text, 'CTR-2026-033')).toBe(1)
      expect(count(r.text, '4 aprilie 2026') + count(r.text, '4 April 2026')).toBe(1)
      // one count: three people, of whom one is on shift now (the same number „who is on shift” gives)
      expect(r.text).toMatch(lang === 'ro' ? /^3 persoane la Bloc sanitar 3 \(1 de tură acum\)\./ : /^3 people at Bloc sanitar 3 \(1 on shift now\)\./)
      const shift = await ask('cine e de tură la blocul sanitar 3', lang)
      expect(shift.text).toMatch(lang === 'ro' ? /este 1 om de tură/ : /is 1 person on shift/)
      // every birth date is still there, one per person
      for (const born of lang === 'ro' ? ['1 iulie 1998', '3 martie 2005', '18 mai 2001'] : ['1 July 1998', '3 March 2005', '18 May 2001']) expect(r.text).toContain(born)
      // the spoken copy is the shorter text, with the same single contract
      expect(count(speechText(r.text, lang), lang === 'ro' ? 'ce te er' : 'C T R')).toBe(1)
      expect(r.text.length).toBeLessThan(400)
    })
  }
})

describe('contractele unei firme: câte se citesc, câte nu, ce se cere pentru restul', () => {
  for (const lang of ['ro', 'en'] as const) {
    it(`${lang}: firma e numită o dată, oferta spune numerele`, () => {
      const ctx = ctxFor(store, ALL_SCOPE, NIGHT)
      ctx.lang = lang
      const r = toolByName('contracts_info')!.run(ctx, { firm: 'Paza Demo Unu' })
      expect(r.ok).toBe(true)
      const total = Number(r.data.total)
      expect(total).toBeGreaterThan(CONTRACTS_READ_OUT)
      const said = String(r.data.said)
      expect(count(said, 'Paza Demo Unu SRL')).toBe(1)
      expect((r.data.items as unknown[]).length).toBe(CONTRACTS_READ_OUT)
      expect(said).toContain(lang === 'ro' ? `Citesc primele ${CONTRACTS_READ_OUT}; celelalte ${total - CONTRACTS_READ_OUT} nu le citesc` : `I read out the first ${CONTRACTS_READ_OUT}; the other ${total - CONTRACTS_READ_OUT} I do not read out`)
      expect(said).toMatch(lang === 'ro' ? /numărul sau obiectul/ : /number or the subject/)
    })
  }
})
