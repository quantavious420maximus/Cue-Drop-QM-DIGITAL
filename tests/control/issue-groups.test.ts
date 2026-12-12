import { describe, expect, it } from 'vitest'
import { financeGroups, isFinanceKind, issueCountText, splitIssues } from '../../src/domain/control/issue-groups'
import { ALL_SCOPE, scopeOf } from '../../src/domain/control/scope'
import { controlView } from '../../src/domain/control/view'
import { findPost } from '../../src/domain/structura/roles'
import { controlStore } from './helpers'

const NOW = new Date('2026-11-26T12:00:00Z')
const store = controlStore()
const everything = controlView(store, NOW, ALL_SCOPE, null)

describe('F1: „Ce cere atenție” în două liste, Operațional și Financiar', () => {
  it('problemele conturilor se despart de cele de pe teren, fără să se piardă niciuna', () => {
    const { operational, financiar } = splitIssues(everything.issues)
    expect(financiar.length).toBeGreaterThan(0)
    expect(financiar.every((c) => isFinanceKind(c.kind))).toBe(true)
    expect(operational.some((c) => isFinanceKind(c.kind))).toBe(false)
    expect(operational.length + financiar.length).toBe(everything.issues.length)
  })

  it('Financiar e grupat pe departamente, cu totalul banilor din spatele fiecăruia, cel mai mare întâi', () => {
    const { financiar } = splitIssues(everything.issues)
    const groups = financeGroups(financiar)
    expect(groups.length).toBeGreaterThan(0)
    expect(groups.reduce((n, g) => n + g.cards.length, 0)).toBe(financiar.length)
    for (const g of groups) {
      expect(g.cards.every((c) => c.finance?.department_id === g.department_id)).toBe(true)
      expect(g.total).toBe(g.cards.reduce((n, c) => n + (c.finance?.amount ?? 0), 0))
      expect(g.total_text).toMatch(/ lei$/)
      expect(Number.isInteger(g.total)).toBe(true)
    }
    for (let i = 1; i < groups.length; i++) expect(groups[i - 1].total).toBeGreaterThanOrEqual(groups[i].total)
    expect(new Set(groups.map((g) => g.department_id)).size).toBe(groups.length)
  })

  it('contorul „Probleme deschise” arată ambele numere', () => {
    const { operational, financiar } = splitIssues(everything.issues.filter((c) => c.progress?.stage !== 'rezolvat'))
    expect(financiar.length).toBeGreaterThan(0)
    expect(everything.counters.issues.value).toBe(`${operational.length} operaționale · ${financiar.length} financiare`)
  })

  it('fără probleme de conturi contorul rămâne simplu', () => {
    expect(issueCountText([{ kind: 'sector_aglomerat' }, { kind: 'coada_poarta' }])).toBe('2')
    expect(issueCountText([{ kind: 'sector_aglomerat' }, { kind: 'factura_restanta' }, { kind: 'buget_depasit' }])).toBe('1 operaționale · 2 financiare')
    expect(issueCountText([])).toBe('0')
  })

  it('regulile de acces nu s-au schimbat: o sesiune fără post în lanțul conturilor nu primește nicio problemă financiară', () => {
    const outsider = [...store.posts.values()].find((p) => p.level === 'sef_departament' && p.department_id === 'dep-52')!
    const mine = controlView(store, NOW, scopeOf(store, outsider.id)!, outsider.id)
    expect(mine.issues.some((c) => isFinanceKind(c.kind))).toBe(false)
    expect(mine.counters.issues.value).toMatch(/^\d+$/)
  })

  it('Financiar vede conturile din lanțul lui, nu și pe ale altora', () => {
    const treasurer = findPost(store, 'Trezorier-șef')!
    const v = controlView(store, NOW, scopeOf(store, treasurer.id)!, treasurer.id)
    const mineCount = v.issues.filter((c) => c.kind === 'factura_restanta').length
    expect(mineCount).toBe(everything.issues.filter((c) => c.kind === 'factura_restanta').length)
  })
})
