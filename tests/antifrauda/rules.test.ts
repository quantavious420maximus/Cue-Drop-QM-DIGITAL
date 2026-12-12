import { describe, expect, it } from 'vitest'
import { DEFAULT_RULES, getRiskRules, getThresholds, ruleSentence, setRiskRule, setThresholds } from '../../src/domain/antifrauda/rules'
import { list } from '../../src/domain/journal'
import { createMemoryStore } from '../../src/domain/store'
import { NOW } from './helpers'

describe('regulile de risc ca date', () => {
  it('au cele șase reguli implicite, cu punctele din plan', () => {
    const rules = getRiskRules(createMemoryStore())
    expect(rules.map((r) => [r.id, r.points])).toEqual([
      ['too_fast', 35],
      ['shared_device', 30],
      ['shared_card', 30],
      ['similar_email', 25],
      ['over_limit', 40],
      ['own_code', 20],
    ])
    expect(rules.every((r) => r.label.length > 0 && ruleSentence(r).length > 0)).toBe(true)
  })

  it('setRiskRule schimbă punctele și numerele, scrie în jurnal și lasă restul', () => {
    const store = createMemoryStore()
    const r = setRiskRule(store, 'too_fast', { points: 50, params: { seconds: 5 } }, 'organizator', NOW)
    expect(r).toMatchObject({ ok: true, value: { id: 'too_fast', points: 50, params: { seconds: 5 } } })
    expect(getRiskRules(store).find((x) => x.id === 'too_fast')?.points).toBe(50)
    expect(getRiskRules(store).find((x) => x.id === 'own_code')).toEqual(DEFAULT_RULES.find((x) => x.id === 'own_code'))
    const events = list(store, { type: 'risk.rules_changed' })
    expect(events).toHaveLength(1)
    expect(events[0].data).toMatchObject({ rule: 'too_fast', before: { points: 35 }, after: { points: 50 } })
    expect(ruleSentence(r.ok ? r.value : DEFAULT_RULES[0])).toContain('5 secunde')
  })

  it('refuză reguli necunoscute, puncte și parametri greșiți', () => {
    const store = createMemoryStore()
    const patches: Parameters<typeof setRiskRule>[2][] = [{ points: -1 }, { points: 101 }, { points: 1.5 }, { params: { nu_exista: 3 } }, { params: { seconds: 0 } }]
    for (const patch of patches) {
      expect(setRiskRule(store, 'too_fast', patch, 'o', NOW).ok).toBe(false)
    }
    expect(setRiskRule(store, 'nu-exista', { points: 3 }, 'o', NOW)).toMatchObject({ ok: false, errors: [{ code: 'RULE_NOT_FOUND' }] })
    expect(getRiskRules(store)).toEqual(DEFAULT_RULES)
    expect(list(store, { type: 'risk.rules_changed' })).toHaveLength(0)
  })

  it('pragurile sunt 40 și 70 și se pot schimba, în ordine', () => {
    const store = createMemoryStore()
    expect(getThresholds(store)).toEqual({ verificare: 40, coada_lenta: 70 })
    expect(setThresholds(store, { verificare: 30, coada_lenta: 60 }, 'o', NOW)).toMatchObject({ ok: true, value: { verificare: 30, coada_lenta: 60 } })
    expect(getThresholds(store)).toEqual({ verificare: 30, coada_lenta: 60 })
    for (const bad of [{ verificare: 70, coada_lenta: 40 }, { verificare: 50, coada_lenta: 50 }, { verificare: 0, coada_lenta: 50 }, { verificare: 20, coada_lenta: 101 }, { verificare: 20.5, coada_lenta: 60 }]) {
      expect(setThresholds(store, bad, 'o', NOW).ok).toBe(false)
    }
    expect(getThresholds(store)).toEqual({ verificare: 30, coada_lenta: 60 })
    expect(list(store, { type: 'risk.rules_changed' })).toHaveLength(1)
  })
})
