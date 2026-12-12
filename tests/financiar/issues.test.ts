import { describe, expect, it } from 'vitest'
import { canView, type Access } from '../../src/domain/acces/access'
import { postSub } from '../../src/domain/acces/token'
import { controlView } from '../../src/domain/control/view'
import { issueAllowed, issueInScope, scopeAllows, scopeIssues, scopeOf, ALL_SCOPE } from '../../src/domain/control/scope'
import { issuesAt } from '../../src/domain/control/issues'
import { takeAction } from '../../src/domain/control/take'
import { financeIssues, isFinanceIssue } from '../../src/domain/financiar/issues'
import { approveInvoice, departmentApprover, financeApprover, payInvoice } from '../../src/domain/financiar/invoices'
import { ALL_ACCOUNTS } from '../../src/domain/financiar/access'
import { invoiceRows } from '../../src/domain/financiar/views'
import { NOW, freshStore } from './helpers'

const store = freshStore()
const all = issuesAt(store, NOW)
const late = (dep: string) => all.find((i) => i.key === `factura_restanta:${dep}`)
const over = (dep: string) => all.find((i) => i.key === `buget_depasit:${dep}`)

describe('conturile ridică probleme prin același model', () => {
  it('facturile restante și depășirile de buget apar printre problemele Event Control, la clădirea de comandă', () => {
    expect(all.some((i) => i.kind === 'factura_restanta')).toBe(true)
    expect(all.some((i) => i.kind === 'buget_depasit')).toBe(true)
    for (const i of financeIssues(store, NOW)) {
      expect(isFinanceIssue(i.kind)).toBe(true)
      expect(i.work_point_id).toBe('central')
      expect([1, 2, 3]).toContain(i.severity)
      expect(i.suggested_actions).toEqual([])
      expect(i.headline).toMatch(/lei/)
    }
  })

  it('sunt ale departamentului Financiar: lanțul pornește din Financiar și deciderul e din Financiar', () => {
    const issue = late('dep-39') ?? all.find((i) => i.kind === 'factura_restanta')!
    expect(issue.chain.noticed_by?.department_id).toBe('dep-14')
    expect(issue.chain.decides?.title).toBe('Trezorier-șef')
    const budget = over('dep-47')!
    expect(budget.chain.decides?.title).toBe('Director financiar')
    expect(budget.chain.noticed_by?.department_id).toBe('dep-13')
  })

  it('o problemă pentru fiecare departament cu restanțe, la un loc cu suma lor', () => {
    const rows = invoiceRows(store, ALL_ACCOUNTS, NOW).filter((r) => r.status === 'restanta')
    const departments = new Set(rows.map((r) => r.department_id))
    expect(all.filter((i) => i.kind === 'factura_restanta').length).toBe(departments.size)
  })

  it('o problemă dispare când ultima factură restantă e plătită', () => {
    const s = freshStore()
    const target = issuesAt(s, NOW).find((i) => i.kind === 'factura_restanta')!
    const dep = target.key.split(':')[1]
    const finance = financeApprover(s)!
    for (const r of invoiceRows(s, ALL_ACCOUNTS, NOW).filter((x) => x.status === 'restanta' && x.department_id === dep)) {
      const head = departmentApprover(s, dep)!
      if (!r.invoice.approval_department) expect(approveInvoice(s, r.invoice.id, 'departament', head.id, NOW).ok).toBe(true)
      if (!s.invoices.get(r.invoice.id)!.approval_finance) expect(approveInvoice(s, r.invoice.id, 'financiar', finance.id, NOW).ok).toBe(true)
      expect(payInvoice(s, r.invoice.id, finance.id, NOW).ok).toBe(true)
    }
    expect(issuesAt(s, NOW).some((i) => i.key === target.key)).toBe(false)
  })

  it('nu au acțiune de teren: o încercare de a acționa e refuzată cu un cod', () => {
    const issue = all.find((i) => i.kind === 'factura_restanta')!
    const r = takeAction(store, issue.key, 'anunt', issue.chain.decides!.id, NOW)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.errors[0].code).toBe('ACTION_NOT_AVAILABLE')
  })
})

describe('cine le vede', () => {
  const fin = scopeOf(store, 'F14')!
  const treasury = scopeOf(store, 'F13')!
  const crowd = scopeOf(store, 'F47')!
  const bars = scopeOf(store, 'F60')!
  const exec = scopeOf(store, '47a.1.1.1')!

  it('Financiar le vede pe toate', () => {
    for (const i of all.filter((x) => isFinanceIssue(x.kind))) {
      expect(issueInScope(fin, i), i.key).toBe(true)
      expect(issueInScope(treasury, i), i.key).toBe(true)
    }
  })

  it('șeful departamentului vede doar problemele de conturi ale departamentului lui', () => {
    const own = over('dep-47')!
    expect(issueInScope(crowd, own)).toBe(true)
    expect(issueInScope(bars, own)).toBe(false)
    expect(issueInScope(exec, own)).toBe(false)
    const ownLate = late('dep-47')
    if (ownLate) expect(issueInScope(crowd, ownLate)).toBe(true)
    const otherLate = all.find((i) => i.kind === 'factura_restanta' && i.key !== 'factura_restanta:dep-47' && i.key !== 'factura_restanta:dep-60')!
    expect(issueInScope(crowd, otherLate)).toBe(false)
  })

  it('un post din afara lanțului nu le vede nici ca linie estompată la locurile lui', () => {
    const central = [...store.posts.values()].find((p) => p.work_point_id === 'central' && p.level === 'executie' && p.department_id === 'dep-60')!
    const scope = scopeOf(store, central.id)!
    expect(scope.work_point_ids.has('central')).toBe(true)
    const split = scopeIssues(store, scope, all)
    expect(split.visible.some((i) => isFinanceIssue(i.kind))).toBe(false)
    expect(split.muted.some((m) => m.key.startsWith('factura_restanta') || m.key.startsWith('buget_depasit'))).toBe(false)
  })

  it('vederea compactă a Event Control pentru un post din afară nu le conține deloc', () => {
    const outsider = [...store.posts.values()].find((p) => p.level === 'sef_departament' && p.department_id === 'dep-52')!
    const view = controlView(store, NOW, scopeOf(store, outsider.id)!, outsider.id)
    expect(view.issues.some((i) => i.kind === 'factura_restanta' || i.kind === 'buget_depasit')).toBe(false)
    expect(JSON.stringify(view.muted)).not.toMatch(/restant|buget/i)
    const mine = controlView(store, NOW, crowd, 'F47')
    expect(mine.issues.some((i) => i.key === 'buget_depasit:dep-47')).toBe(true)
    const everything = controlView(store, NOW, ALL_SCOPE, null)
    expect(everything.issues.filter((i) => i.kind === 'factura_restanta').length).toBeGreaterThan(0)
  })

  it('predicatul comun de acțiune e același: un post din afară nu poate atinge problema', () => {
    const own = over('dep-47')!
    expect(issueAllowed(store, crowd, own.key, NOW)).toBe(true)
    expect(issueAllowed(store, bars, own.key, NOW)).toBe(false)
  })

  it('doar organizatorul și proprietarul deschid paginile conturilor, un post nu', () => {
    const asPost = (id: string): Access => ({ kind: 'role', claim: { role: 'post', sub: postSub(id) } })
    expect(canView(store, asPost('F14'), { page: 'harta' }, new Date())).toBe(false)
    expect(scopeAllows(fin, 'department', 'dep-14')).toBe(true)
  })
})
