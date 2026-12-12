import { describe, expect, it } from 'vitest'
import { clearRisk, confirmVerification, pendingVerification, recordAttempt, recentRisk, verificationCode } from '../../src/domain/antifrauda/attempts'
import { startLaunch } from '../../src/domain/antifrauda/launch'
import { admitNext, joinQueue, queueStatus } from '../../src/domain/antifrauda/queue'
import { setRiskRule } from '../../src/domain/antifrauda/rules'
import { list } from '../../src/domain/journal'
import { getFan } from '../../src/domain/spine/fans'
import { attempt, ms, NOW, setup } from './helpers'

/** An attempt that scores exactly `points` through the over_limit rule. */
function scoring(store: ReturnType<typeof setup>, points: number, over = {}) {
  setRiskRule(store, 'over_limit', { points }, 'o', NOW)
  return attempt({ quantity: 9, ...over })
}

describe('încercările înregistrate', () => {
  it('păstrează încercarea, scrie risk.scored și ridică scorul fanului', () => {
    const store = setup()
    const a = attempt({ started_at: ms(-1000), email: 'ruxi@example.test', name: 'Ruxi' })
    const r = recordAttempt(store, a, NOW)
    expect(r).toMatchObject({ score: 35, decision: 'trece', verification_code: null, cleared: false, synthetic: true })
    expect(store.attempts.get(a.cart_id)).toEqual(r)
    const ev = list(store, { type: 'risk.scored' })
    expect(ev).toHaveLength(1)
    expect(ev[0].data).toMatchObject({ score: 35, decision: 'trece', session_id: a.session_id, reasons: [{ rule: 'too_fast', points: 35 }] })
    expect(getFan(store, 'ruxi@example.test')).toMatchObject({ risk_score: 35, display_name: 'Ruxi' })
  })

  it('scorul fanului e cel mai mare dintre cele recente și nu coboară singur', () => {
    const store = setup()
    const email = 'dani@example.test'
    recordAttempt(store, scoring(store, 65, { email }), NOW)
    expect(getFan(store, email)?.risk_score).toBe(65)
    recordAttempt(store, attempt({ email, quantity: 1 }), NOW)
    expect(getFan(store, email)?.risk_score).toBe(65)
    expect(recentRisk(store, email, NOW)).toBe(65)
    expect(recentRisk(store, email, new Date(NOW.getTime() + 25 * 3600_000))).toBe(0) // peste o zi nu mai e recent
  })

  it('nu schimbă numele unui fan care există deja', () => {
    const store = setup()
    recordAttempt(store, attempt({ email: 'fan.demo@example.test', name: 'Alt nume' }), NOW)
    expect(getFan(store, 'fan.demo@example.test')?.display_name).toBe('Fan demo')
  })

  it('verificare: cod simulat de 6 cifre, mereu același pentru același coș', () => {
    const store = setup()
    const a = scoring(store, 45)
    const r = recordAttempt(store, a, NOW)
    expect(r.decision).toBe('verificare')
    expect(r.verification_code).toMatch(/^\d{6}$/)
    expect(r.verification_code).toBe(verificationCode(a.cart_id))
    expect(verificationCode('alt-cos')).not.toBe(verificationCode(a.cart_id))
    expect(pendingVerification(store, a.cart_id)).toEqual({ code: r.verification_code })
  })

  it('codul greșit nu deblochează, cel corect da, o singură dată în jurnal', () => {
    const store = setup()
    const a = scoring(store, 45)
    const { verification_code } = recordAttempt(store, a, NOW)
    expect(confirmVerification(store, a.cart_id, '000000' === verification_code ? '111111' : '000000', NOW)).toMatchObject({ ok: false, errors: [{ code: 'VERIFICATION_REQUIRED' }] })
    expect(pendingVerification(store, a.cart_id)).not.toBeNull()
    expect(confirmVerification(store, a.cart_id, ` ${verification_code} `, NOW).ok).toBe(true)
    confirmVerification(store, a.cart_id, verification_code as string, NOW)
    expect(pendingVerification(store, a.cart_id)).toBeNull()
    expect(list(store, { type: 'risk.verified' })).toHaveLength(1)
    expect(confirmVerification(store, 'nu-exista', '123456', NOW).ok).toBe(false)
  })

  it('coada lentă mută sesiunea în coada lentă, unde o ia al treilea tick', () => {
    const store = setup()
    startLaunch(store, { admit_per_tick: 1 }, 'o', NOW)
    const a = scoring(store, 80, { session_id: 'sesiune-rea' })
    joinQueue(store, 'sesiune-rea', NOW)
    admitNext(store, NOW)
    expect(queueStatus(store, 'sesiune-rea', NOW).admitted).toBe(true)
    expect(recordAttempt(store, a, NOW).decision).toBe('coada_lenta')
    expect(queueStatus(store, 'sesiune-rea', NOW)).toMatchObject({ lane: 'slow', state: 'waiting', admitted: false })
    admitNext(store, NOW) // tick 2
    expect(queueStatus(store, 'sesiune-rea', NOW).admitted).toBe(false)
    admitNext(store, NOW) // tick 3
    expect(queueStatus(store, 'sesiune-rea', NOW)).toMatchObject({ lane: 'slow', admitted: true })
  })

  it('trece nu cere nimic: fără cod și fără mutare în coadă', () => {
    const store = setup()
    const a = attempt()
    const r = recordAttempt(store, a, NOW)
    expect(r).toMatchObject({ decision: 'trece', verification_code: null })
    expect(store.queue.size).toBe(0)
    expect(pendingVerification(store, a.cart_id)).toBeNull()
  })
})

describe('clearRisk', () => {
  it('un om șterge riscul: scorul fanului revine la 0, încercările vechi nu mai contează, jurnal risk.cleared', () => {
    const store = setup()
    const email = 'marius@example.test'
    recordAttempt(store, scoring(store, 65, { email }), NOW)
    const r = clearRisk(store, getFan(store, email)?.id as string, 'jurist:demo', NOW)
    expect(r).toMatchObject({ ok: true, value: { risk_score: 0 } })
    expect(getFan(store, email)?.risk_score).toBe(0)
    expect(recentRisk(store, email, NOW)).toBe(0)
    expect([...store.attempts.values()].every((x) => x.cleared)).toBe(true)
    const ev = list(store, { type: 'risk.cleared' })
    expect(ev).toHaveLength(1)
    expect(ev[0]).toMatchObject({ actor: 'jurist:demo', data: { previous_score: 65 } })
    recordAttempt(store, attempt({ email }), NOW) // o încercare nouă și calmă
    expect(getFan(store, email)?.risk_score).toBe(0)
  })

  it('merge și după e-mail; un fan necunoscut dă eroare, nu excepție', () => {
    const store = setup()
    recordAttempt(store, scoring(store, 65, { email: 'e@example.test' }), NOW)
    expect(clearRisk(store, 'e@example.test', 'o', NOW).ok).toBe(true)
    expect(clearRisk(store, 'fan:nu-exista', 'o', NOW)).toMatchObject({ ok: false, errors: [{ code: 'FAN_NOT_FOUND' }] })
  })
})
