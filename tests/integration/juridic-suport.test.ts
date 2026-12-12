import { describe, expect, it } from 'vitest'
import { changeRule } from '../../src/domain/juridic/change'
import { ask, CAMPANIE, FESTIVAL, fullStore, NOW, IOANA, ruleOf, signalsLike } from './helpers'

const QUESTION = 'Cât costă taxa de check-in?'

describe('legătura 1: o regulă schimbată în Juridic schimbă răspunsul din Suport', () => {
  it('pe același bilet și aceeași întrebare, răspunsul urmează regula, iar semnalul de contradicție apare și dispare', async () => {
    const store = fullStore()
    const festival = ruleOf(store, 'checkin.fee', FESTIVAL)
    const campaign = ruleOf(store, 'checkin.fee', CAMPANIE)

    // two documents say 75 RON and 50 RON: Suport does not pick one, a person decides
    const before = await ask(store, IOANA, QUESTION)
    expect(before.escalated).toBe(true)
    expect(before.escalation_reason).toBe('conflict')
    expect(before.text).toContain('75 RON')
    expect(before.text).toContain('50 RON')
    expect(signalsLike(store, 'checkin.fee')).toHaveLength(1)

    // the organiser aligns the campaign regulation to the festival one: the same question now has one answer
    expect(changeRule(store, campaign.id, '75 RON', 'jurist:test', NOW).ok).toBe(true)
    const aligned = await ask(store, IOANA, QUESTION)
    expect(aligned.escalated).toBe(false)
    expect(aligned.text).toContain('Taxa de check-in conform regulamentului: 75 RON')
    // the quoted sentence is the document's, and the answer says the value was changed by an organiser
    expect(aligned.text).toContain('valoare schimbată de organizator din 50 RON în 75 RON')
    expect(signalsLike(store, 'checkin.fee')).toEqual([])

    // and when the value changes in both, the answer follows
    expect(changeRule(store, festival.id, '60 RON', 'jurist:test', NOW).ok).toBe(true)
    expect(changeRule(store, campaign.id, '60 RON', 'jurist:test', NOW).ok).toBe(true)
    const changed = await ask(store, IOANA, QUESTION)
    expect(changed.escalated).toBe(false)
    const fromDocuments = changed.facts.filter((f) => 'document' in f.source).map((f) => f.value)
    expect(fromDocuments).toEqual(['60 RON', '60 RON'])
    expect(changed.text).toContain('valoare schimbată de organizator din 75 RON în 60 RON')
    expect(signalsLike(store, 'checkin.fee')).toEqual([])
  })

  it('o schimbare care creează o contradicție ridică semnalul și trimite întrebarea la un om', async () => {
    const store = fullStore()
    const festival = ruleOf(store, 'refund.deadline', FESTIVAL)
    const campaign = ruleOf(store, 'refund.deadline', CAMPANIE)
    changeRule(store, campaign.id, festival.value, 'jurist:test', NOW)
    expect(signalsLike(store, 'refund.deadline')).toEqual([])
    const calm = await ask(store, IOANA, 'Ce fac dacă rambursarea durează mai mult?')
    expect(calm.escalated).toBe(false)
    expect(calm.text).toContain('14 zile')

    changeRule(store, campaign.id, '45 zile', 'jurist:test', NOW)
    const [raised] = signalsLike(store, 'refund.deadline')
    expect(raised).toMatchObject({ severity: 3, source: 'juridic' })
    const torn = await ask(store, IOANA, 'Ce fac dacă rambursarea durează mai mult?')
    expect(torn.escalation_reason).toBe('conflict')
    expect(torn.text).toContain('45 zile')
    // the open case is a second signal, on the Suport side
    expect(signalsLike(store, 'Caz de suport deschis').some((s) => s.severity === 3)).toBe(true)
  })
})
