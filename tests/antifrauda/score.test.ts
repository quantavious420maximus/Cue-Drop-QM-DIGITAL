import { describe, expect, it } from 'vitest'
import { addRule } from '../../src/domain/spine/rules'
import { registerCoupon } from '../../src/domain/cart'
import { setRiskRule, setThresholds } from '../../src/domain/antifrauda/rules'
import { emailFamily, normaliseEmail, scoreAttempt, ticketLimit } from '../../src/domain/antifrauda/score'
import { upsertFan } from '../../src/domain/spine/fans'
import { attempt, buy, ms, NOW, remember, setup } from './helpers'

const rulesOf = (r: ReturnType<typeof scoreAttempt>) => r.reasons.map((x) => x.rule)

describe('scorul: o regulă pe test', () => {
  it('o încercare calmă are scorul 0 și trece', () => {
    expect(scoreAttempt(setup(), attempt(), NOW)).toEqual({ score: 0, reasons: [], decision: 'trece' })
  })

  it('too_fast: sub 8 secunde, 35 de puncte; la 8 secunde exact nu', () => {
    const store = setup()
    const fast = scoreAttempt(store, attempt({ started_at: ms(-7_999) }), NOW)
    expect(fast.reasons).toEqual([{ rule: 'too_fast', label: 'Cumpărare prea rapidă', points: 35 }])
    expect(fast.score).toBe(35)
    expect(scoreAttempt(store, attempt({ started_at: ms(-8_000) }), NOW).reasons).toEqual([])
  })

  it('shared_device: peste 3 coșuri de pe un dispozitiv în 10 minute', () => {
    const store = setup()
    for (let i = 0; i < 2; i++) remember(store, attempt({ device_id: 'dev-x', started_at: ms(-60_000 * (i + 1)) }))
    expect(rulesOf(scoreAttempt(store, attempt({ device_id: 'dev-x' }), NOW))).toEqual([]) // al treilea coș
    remember(store, attempt({ device_id: 'dev-x', started_at: ms(-30_000) }))
    const fourth = scoreAttempt(store, attempt({ device_id: 'dev-x' }), NOW)
    expect(fourth.reasons).toEqual([{ rule: 'shared_device', label: 'Mai multe coșuri de pe același dispozitiv', points: 30 }])
  })

  it('shared_device: coșurile mai vechi de 10 minute și alte dispozitive nu se numără', () => {
    const store = setup()
    for (let i = 0; i < 3; i++) remember(store, attempt({ device_id: 'dev-x', started_at: ms(-11 * 60_000 - i) }))
    for (let i = 0; i < 3; i++) remember(store, attempt({ device_id: 'dev-y' }))
    expect(rulesOf(scoreAttempt(store, attempt({ device_id: 'dev-x' }), NOW))).toEqual([])
  })

  it('shared_card: aceeași amprentă pe mai mult de 2 adrese diferite', () => {
    const store = setup()
    remember(store, attempt({ card_fingerprint: 'fp-1', email: 'a@example.test' }))
    remember(store, attempt({ card_fingerprint: 'fp-1', email: 'b@example.test' }))
    expect(rulesOf(scoreAttempt(store, attempt({ card_fingerprint: 'fp-1', email: 'b@example.test' }), NOW))).toEqual([])
    const third = scoreAttempt(store, attempt({ card_fingerprint: 'fp-1', email: 'c@example.test' }), NOW)
    expect(third.reasons).toEqual([{ rule: 'shared_card', label: 'Același card pe mai multe adrese de e-mail', points: 30 }])
    expect(rulesOf(scoreAttempt(store, attempt({ card_fingerprint: 'fp-2', email: 'c@example.test' }), NOW))).toEqual([])
    expect(rulesOf(scoreAttempt(store, attempt({ card_fingerprint: null, email: 'c@example.test' }), NOW))).toEqual([])
  })

  it('similar_email: puncte, plus și cifre la final dau aceeași familie, peste 2 cumpărători', () => {
    expect(normaliseEmail('Ana.Pop+bilet@Example.test')).toBe('anapop@example.test')
    expect(emailFamily('ana.pop3@example.test')).toBe('anapop@example.test')
    expect(emailFamily('1234@example.test')).toBe('1234@example.test')
    const store = setup()
    remember(store, attempt({ email: 'anapop1@example.test' }))
    remember(store, attempt({ email: 'ana.pop2@example.test' }))
    expect(rulesOf(scoreAttempt(store, attempt({ email: 'ana.pop2@example.test' }), NOW))).toEqual([]) // doar doi cumpărători
    const third = scoreAttempt(store, attempt({ email: 'ana.pop+x@example.test' }), NOW)
    expect(third.reasons).toEqual([{ rule: 'similar_email', label: 'Adrese de e-mail asemănătoare', points: 25 }])
    expect(rulesOf(scoreAttempt(store, attempt({ email: 'altcineva@example.test' }), NOW))).toEqual([])
    expect(rulesOf(scoreAttempt(store, attempt({ email: 'anapop3@altdomeniu.test' }), NOW))).toEqual([])
  })

  it('similar_email numără și cumpărătorii din comenzile deja plasate', () => {
    const store = setup()
    buy(store, 'dan.m1@example.test')
    buy(store, 'dan.m2@example.test')
    expect(rulesOf(scoreAttempt(store, attempt({ email: 'danm3@example.test' }), NOW))).toEqual(['similar_email'])
  })

  it('over_limit: biletele din comenzi plus cele din coș peste 6', () => {
    const store = setup()
    expect(rulesOf(scoreAttempt(store, attempt({ quantity: 6 }), NOW))).toEqual([])
    const seven = scoreAttempt(store, attempt({ quantity: 7 }), NOW)
    expect(seven.reasons).toEqual([{ rule: 'over_limit', label: 'Peste limita de bilete pe persoană', points: 40 }])
    buy(store, 'cumpar.tor@example.test', 4)
    expect(rulesOf(scoreAttempt(store, attempt({ email: 'cumpartor@example.test', quantity: 3 }), NOW))).toEqual(['over_limit'])
    expect(rulesOf(scoreAttempt(store, attempt({ email: 'cumpartor+x@example.test', quantity: 3 }), NOW))).toEqual(['over_limit'])
  })

  it('over_limit: limita vine din regula confirmată tickets.limit, nu din cea implicită', () => {
    const store = setup()
    const rule = { key: 'tickets.limit', statement: 'Maximum 4 bilete pe persoană.', value: '4', valid_from: null, valid_to: null, document: 'regulament', source_sentence: 'Maximum 4 bilete pe persoană.' }
    addRule(store, { ...rule, confirmed_by: null }) // neconfirmată: nu contează
    expect(ticketLimit(store, NOW)).toBe(6)
    addRule(store, { ...rule, confirmed_by: 'jurist:demo' })
    expect(ticketLimit(store, NOW)).toBe(4)
    expect(rulesOf(scoreAttempt(store, attempt({ quantity: 5 }), NOW))).toEqual(['over_limit'])
    expect(rulesOf(scoreAttempt(store, attempt({ quantity: 4 }), NOW))).toEqual([])
  })

  it('own_code: cuponul e al cumpărătorului (după e-mail normalizat)', () => {
    const store = setup()
    const fan = upsertFan(store, { email: 'vlad.cod@example.test' })
    registerCoupon(store, 'VLAD1', fan.id)
    const own = scoreAttempt(store, attempt({ email: 'vladcod+bilete@example.test', coupon_code: 'vlad1' }), NOW)
    expect(own.reasons).toEqual([{ rule: 'own_code', label: 'Codul propriu folosit de cumpărător', points: 20 }])
    expect(rulesOf(scoreAttempt(store, attempt({ email: 'altcineva@example.test', coupon_code: 'VLAD1' }), NOW))).toEqual([])
    expect(rulesOf(scoreAttempt(store, attempt({ email: 'vladcod@example.test', coupon_code: 'NU-EXISTA' }), NOW))).toEqual([])
    expect(rulesOf(scoreAttempt(store, attempt({ email: 'vladcod@example.test', coupon_code: null }), NOW))).toEqual([])
  })
})

describe('scorul: total și decizie', () => {
  it('se adună și se oprește la 100', () => {
    const store = setup()
    remember(store, attempt({ card_fingerprint: 'fp', email: 'x1@example.test', device_id: 'd' }))
    remember(store, attempt({ card_fingerprint: 'fp', email: 'x2@example.test', device_id: 'd' }))
    remember(store, attempt({ card_fingerprint: 'fp', email: 'x3@example.test', device_id: 'd' }))
    const r = scoreAttempt(store, attempt({ card_fingerprint: 'fp', email: 'x4@example.test', device_id: 'd', started_at: ms(-1000), quantity: 9 }), NOW)
    // too_fast 35 + shared_device 30 + shared_card 30 + similar_email 25 + over_limit 40 = 160
    expect(rulesOf(r)).toEqual(['too_fast', 'shared_device', 'shared_card', 'similar_email', 'over_limit'])
    expect(r.reasons.reduce((n, x) => n + x.points, 0)).toBe(160)
    expect(r.score).toBe(100)
    expect(r.decision).toBe('coada_lenta')
  })

  it('deciziile la praguri: 39 trece, 40 verificare, 69 verificare, 70 coada lentă', () => {
    const store = setup()
    const at = (points: number) => {
      setRiskRule(store, 'over_limit', { points }, 'o', NOW)
      return scoreAttempt(store, attempt({ quantity: 9 }), NOW)
    }
    expect(at(39)).toMatchObject({ score: 39, decision: 'trece' })
    expect(at(40)).toMatchObject({ score: 40, decision: 'verificare' })
    expect(at(69)).toMatchObject({ score: 69, decision: 'verificare' })
    expect(at(70)).toMatchObject({ score: 70, decision: 'coada_lenta' })
  })

  it('pragurile editate schimbă decizia', () => {
    const store = setup()
    const a = attempt({ started_at: ms(-1000) }) // doar too_fast: 35
    expect(scoreAttempt(store, a, NOW).decision).toBe('trece')
    setThresholds(store, { verificare: 30, coada_lenta: 35 }, 'o', NOW)
    expect(scoreAttempt(store, a, NOW).decision).toBe('coada_lenta')
  })

  it('o regulă cu 0 puncte nu se declanșează', () => {
    const store = setup()
    setRiskRule(store, 'too_fast', { points: 0 }, 'o', NOW)
    expect(scoreAttempt(store, attempt({ started_at: ms(-1000) }), NOW).reasons).toEqual([])
  })

  it('nu se numără pe sine când e deja în magazin', () => {
    const store = setup()
    const a = remember(store, attempt({ card_fingerprint: 'fp', email: 'a@example.test' }))
    remember(store, attempt({ card_fingerprint: 'fp', email: 'b@example.test' }))
    expect(rulesOf(scoreAttempt(store, a, NOW))).toEqual([])
  })

  it('nu scrie nimic în magazin', () => {
    const store = setup()
    const before = store.journal.all().length
    scoreAttempt(store, attempt({ quantity: 9 }), NOW)
    expect(store.attempts.size).toBe(0)
    expect(store.journal.all().length).toBe(before)
  })
})
