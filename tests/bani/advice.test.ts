import { describe, expect, it } from 'vitest'
import { adviceAt, confirmAdvice } from '../../src/domain/bani/advice'
import { ALL_SCOPE } from '../../src/domain/control/scope'
import { at, controlStore } from '../control/helpers'
import { postOf, scopeFor } from '../mesaje/helpers'

const NOW = at(22, 14)

describe('recomandări de venit', () => {
  it('fiecare are cifrele din care vine și nu se aplică singură', () => {
    const store = controlStore()
    const before = store.decisions.size
    const list = adviceAt(store, NOW)
    expect(list.length).toBeGreaterThan(0)
    expect(new Set(list.map((a) => a.kind))).toContain('stoc')
    for (const a of list) {
      expect(a.figures.length).toBeGreaterThanOrEqual(3)
      expect(a.figures.every((f) => f.label && f.value)).toBe(true)
      expect(a.confirmed).toBe(false)
      expect(a.source).toBe('simulator')
    }
    expect(store.decisions.size).toBe(before)
  })

  it('confirmarea scrie în registru, o singură dată', () => {
    const store = controlStore()
    const list = adviceAt(store, NOW)
    for (const a of list) {
      const before = store.decisions.size
      const r = confirmAdvice(store, ALL_SCOPE, a.id, NOW, true)
      expect(r.ok, a.id).toBe(true)
      expect(store.decisions.size, a.id).toBeGreaterThan(before)
      expect(r.ok && r.value.decision_id).toBeTruthy()
      expect(confirmAdvice(store, ALL_SCOPE, a.id, NOW, true).ok).toBe(false)
    }
    expect(adviceAt(store, NOW).filter((a) => a.confirmed).length).toBeGreaterThan(0)
    expect(store.journal.all().filter((e) => e.type === 'bani.advice_confirmed').length).toBe(list.length)
  })

  it('o recomandare care nu mai e valabilă e refuzată, nu aplicată din memorie', () => {
    const store = controlStore()
    const before = store.decisions.size
    const r = confirmAdvice(store, ALL_SCOPE, 'stoc:bar-2:nu-exista', NOW, true)
    expect(r.ok).toBe(false)
    expect(store.decisions.size).toBe(before)
  })

  it('un post de teren, un șef de echipă sau fără sesiune nu confirmă nimic', () => {
    const store = controlStore()
    const [a] = adviceAt(store, NOW)
    for (const scope of [null, scopeFor(store, postOf(store, '47', 'executie').id), scopeFor(store, postOf(store, '47').id)]) {
      const before = store.decisions.size
      const r = confirmAdvice(store, scope, a.id, NOW, false)
      expect(r.ok).toBe(false)
      expect(store.decisions.size).toBe(before)
    }
  })

  it('șeful Financiar poate confirma', () => {
    const store = controlStore()
    const head = postOf(store, '13')
    const a = adviceAt(store, NOW).find((x) => x.kind === 'stoc')!
    expect(confirmAdvice(store, scopeFor(store, head.id), a.id, NOW, false).ok).toBe(true)
  })
})
