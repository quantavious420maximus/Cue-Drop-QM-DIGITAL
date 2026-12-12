import { describe, expect, it } from 'vitest'
import { accountsOf, ALL_ACCOUNTS, finViewOf, NO_ACCOUNTS } from '../../src/domain/financiar/access'
import { budgetRows, contractRows, daysLate, firmRows, invoiceRows, statusAt } from '../../src/domain/financiar/views'
import { scopeOf } from '../../src/domain/control/scope'
import { NOW, freshStore } from './helpers'

const store = freshStore()

describe('starea unei facturi', () => {
  const unpaid = [...store.invoices.values()].find((i) => i.status === 'emisa')!
  it('o factură neplătită după scadență e restantă, înainte de scadență rămâne cum e scrisă', () => {
    const before = new Date(`${unpaid.due}T00:00:00Z`)
    const after = new Date(`${unpaid.due}T00:00:00Z`)
    after.setUTCDate(after.getUTCDate() + 1)
    expect(statusAt(unpaid, before)).toBe('emisa')
    expect(statusAt(unpaid, after)).toBe('restanta')
    expect(daysLate(unpaid, after)).toBe(1)
    expect(daysLate(unpaid, before)).toBe(0)
  })
  it('o factură plătită nu e niciodată restantă', () => {
    const paid = [...store.invoices.values()].find((i) => i.status === 'platita')!
    expect(statusAt(paid, new Date('2030-01-01T00:00:00Z'))).toBe('platita')
  })
  it('în seed sunt facturi în toate stările, la data planului', () => {
    const states = new Set(invoiceRows(store, ALL_ACCOUNTS, NOW).map((r) => r.status))
    expect(states).toEqual(new Set(['emisa', 'aprobata', 'platita', 'restanta']))
  })
  it('„restanta” nu se scrie niciodată în magazie', () => {
    for (const i of store.invoices.values()) expect(['emisa', 'aprobata', 'platita']).toContain(i.status)
  })
  it('există și facturi de încasat, de la concesiuni', () => {
    expect(invoiceRows(store, ALL_ACCOUNTS, NOW).some((r) => r.direction === 'de_incasat')).toBe(true)
  })
})

describe('bugetele', () => {
  const rows = budgetRows(store, ALL_ACCOUNTS)
  it('rămas = alocat - angajat, iar depășirea se vede', () => {
    for (const r of rows) {
      expect(r.left).toBe(r.allocated - r.committed)
      expect(r.over).toBe(r.committed > r.allocated)
    }
    expect(rows.some((r) => r.over)).toBe(true)
    expect(rows.some((r) => !r.over)).toBe(true)
  })
  it('angajat nu numără ciornele, iar plătit numără doar facturile plătite', () => {
    const r = rows.find((x) => x.department_id === 'dep-47')!
    const mine = [...store.contracts.values()].filter((c) => c.department_id === 'dep-47' && c.kind === 'prestari')
    expect(r.committed).toBe(mine.filter((c) => c.status !== 'ciorna').reduce((n, c) => n + c.value, 0))
    const ids = new Set(mine.map((c) => c.id))
    expect(r.paid).toBe([...store.invoices.values()].filter((i) => ids.has(i.contract_id) && i.status === 'platita').reduce((n, i) => n + i.amount, 0))
  })
})

describe('partea de contabilitate a fiecărui departament', () => {
  it('un departament vede doar contractele, facturile și bugetul lui', () => {
    const view = accountsOf('dep-47')
    expect(contractRows(store, view).length).toBeGreaterThan(0)
    expect(contractRows(store, view).every((r) => r.contract.department_id === 'dep-47')).toBe(true)
    expect(invoiceRows(store, view, NOW).every((r) => r.department_id === 'dep-47')).toBe(true)
    expect(budgetRows(store, view).map((b) => b.department_id)).toEqual(['dep-47'])
    expect(contractRows(store, view).length).toBeLessThan(contractRows(store, ALL_ACCOUNTS).length)
  })
  it('firmele unui departament apar la el numai cu contractele lui', () => {
    const own = firmRows(store, accountsOf('dep-60'))
    expect(own.length).toBeGreaterThan(0)
    for (const r of own) expect(r.contracts).toBe(contractRows(store, accountsOf('dep-60')).filter((c) => c.contract.firm_id === r.firm.id).length)
  })
  it('șeful unui departament primește partea lui, Financiar și organizatorul tot, un executant nimic', () => {
    expect(finViewOf(scopeOf(store, 'F47'))).toEqual(accountsOf('dep-47'))
    expect(finViewOf(scopeOf(store, 'F14')).all).toBe(true)
    expect(finViewOf(scopeOf(store, 'F13')).all).toBe(true)
    expect(finViewOf(scopeOf(store, 'DG')).all).toBe(true)
    expect(finViewOf(scopeOf(store, '47a.1.1.1')).departments.size).toBe(0)
    expect(finViewOf(scopeOf(store, '47a.1.1.1')).all).toBe(false)
    expect(finViewOf(scopeOf(store, '47a.1'))).toEqual(NO_ACCOUNTS)
    expect(finViewOf(null)).toEqual(NO_ACCOUNTS)
  })
  it('un director de direcție vede departamentele direcției lui', () => {
    const director = [...store.posts.values()].find((p) => p.level === 'director_directie' && p.direction_id === 'dir-7')!
    const view = finViewOf(scopeOf(store, director.id))
    expect(view.departments.has('dep-47')).toBe(true)
    expect(view.departments.has('dep-60')).toBe(false)
  })
})
