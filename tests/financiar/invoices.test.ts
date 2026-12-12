import { describe, expect, it } from 'vitest'
import { advanceContract, approveInvoice, departmentApprover, financeApprover, payInvoice } from '../../src/domain/financiar/invoices'
import { NOW, freshStore } from './helpers'

/** An invoice nobody has touched yet, with the head of its department and the treasurer. */
function fresh() {
  const store = freshStore()
  const invoice = [...store.invoices.values()].find((i) => i.status === 'emisa' && !i.approval_department)!
  const contract = store.contracts.get(invoice.contract_id)!
  return { store, invoice, contract, head: departmentApprover(store, contract.department_id)!, finance: financeApprover(store)! }
}

describe('aprobarea în două trepte', () => {
  it('șeful departamentului aprobă întâi, apoi Financiar, și fiecare treaptă e o decizie în registru', () => {
    const { store, invoice, contract, head, finance } = fresh()
    const before = store.decisions.size
    const one = approveInvoice(store, invoice.id, 'departament', head.id, NOW)
    expect(one.ok).toBe(true)
    expect(store.invoices.get(invoice.id)?.status).toBe('emisa')
    const two = approveInvoice(store, invoice.id, 'financiar', finance.id, NOW)
    expect(two.ok).toBe(true)
    const next = store.invoices.get(invoice.id)!
    expect(next.status).toBe('aprobata')
    expect(store.decisions.size).toBe(before + 2)
    for (const a of [next.approval_department!, next.approval_finance!]) {
      const d = store.decisions.get(a.decision_id!)!
      expect(d.decided_by_post_id).toBe(a.by_post_id)
      expect(d.what).toContain(`DEMO-${invoice.id.replace('fct-', '')}`)
      expect(d.where_work_point_id).toBe(contract.work_point_id)
      expect(d.chosen).toMatch(/^Aprobă, pasul/)
      expect(d.proposed_by_post_id).not.toBe(d.decided_by_post_id)
    }
    expect(store.journal.all().filter((e) => e.type === 'financiar.invoice_approved').length).toBe(2)
  })

  it('Financiar nu aprobă înaintea șefului departamentului', () => {
    const { store, invoice, finance } = fresh()
    const r = approveInvoice(store, invoice.id, 'financiar', finance.id, NOW)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.errors[0].code).toBe('STEP_ORDER')
  })

  it('un post care nu e șeful departamentului nu dă prima aprobare, nici șeful altui departament', () => {
    const { store, invoice, contract } = fresh()
    const lead = [...store.posts.values()].find((p) => p.department_id === contract.department_id && p.level === 'executie')!
    const other = [...store.posts.values()].find((p) => p.level === 'sef_departament' && p.department_id !== contract.department_id && p.department_id !== 'dep-14' && p.department_id !== 'dep-13')!
    for (const by of [lead, other]) {
      const r = approveInvoice(store, invoice.id, 'departament', by.id, NOW)
      expect(r.ok).toBe(false)
      if (!r.ok) expect(r.errors[0].code).toBe('NOT_ENTITLED')
    }
    expect(store.invoices.get(invoice.id)?.approval_department).toBeUndefined()
  })

  it('șeful departamentului nu poate da și a doua aprobare', () => {
    const { store, invoice, head } = fresh()
    approveInvoice(store, invoice.id, 'departament', head.id, NOW)
    const r = approveInvoice(store, invoice.id, 'financiar', head.id, NOW)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.errors[0].code).toBe('NOT_ENTITLED')
  })

  it('aceeași treaptă nu se dă de două ori și o factură plătită nu se mai aprobă', () => {
    const { store, invoice, head } = fresh()
    approveInvoice(store, invoice.id, 'departament', head.id, NOW)
    const again = approveInvoice(store, invoice.id, 'departament', head.id, NOW)
    expect(again.ok).toBe(false)
    const paid = [...store.invoices.values()].find((i) => i.status === 'platita')!
    const r = approveInvoice(store, paid.id, 'departament', head.id, NOW)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.errors[0].code).toBe('ALREADY_PAID')
  })

  it('o factură sau un post care nu există sunt refuzate cu un cod', () => {
    const { store, invoice } = fresh()
    expect(approveInvoice(store, 'nu-exista', 'departament', 'F47', NOW).ok).toBe(false)
    const r = approveInvoice(store, invoice.id, 'departament', 'nu-exista', NOW)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.errors[0].code).toBe('POST_NOT_FOUND')
  })
})

describe('plata', () => {
  it('se înregistrează numai după ambele aprobări și numai de Financiar, cu o decizie și o dată', () => {
    const { store, invoice, head, finance } = fresh()
    const early = payInvoice(store, invoice.id, finance.id, NOW)
    expect(early.ok).toBe(false)
    if (!early.ok) expect(early.errors[0].code).toBe('NOT_APPROVED')
    approveInvoice(store, invoice.id, 'departament', head.id, NOW)
    approveInvoice(store, invoice.id, 'financiar', finance.id, NOW)
    const byHead = payInvoice(store, invoice.id, head.id, NOW)
    expect(byHead.ok).toBe(false)
    const r = payInvoice(store, invoice.id, finance.id, NOW)
    expect(r.ok).toBe(true)
    const paid = store.invoices.get(invoice.id)!
    expect(paid.status).toBe('platita')
    expect(paid.paid_at).toBe(NOW.toISOString())
    expect(store.decisions.get(paid.paid_decision_id!)?.what).toMatch(/Plata facturii|Încasarea facturii/)
    expect(payInvoice(store, invoice.id, finance.id, NOW).ok).toBe(false)
  })
})

describe('starea unui contract', () => {
  it('înaintează o treaptă, numai de șeful departamentului lui sau de Financiar', () => {
    const store = freshStore()
    const draft = [...store.contracts.values()].find((c) => c.status === 'ciorna')!
    const head = departmentApprover(store, draft.department_id)!
    const outsider = [...store.posts.values()].find((p) => p.level === 'executie' && p.department_id === draft.department_id)!
    expect(advanceContract(store, draft.id, outsider.id, NOW).ok).toBe(false)
    const r = advanceContract(store, draft.id, head.id, NOW)
    expect(r.ok && r.value).toBe('semnat')
    expect(store.contracts.get(draft.id)?.status).toBe('semnat')
    const ended = [...store.contracts.values()].find((c) => c.status === 'incheiat')!
    expect(advanceContract(store, ended.id, financeApprover(store)!.id, NOW).ok).toBe(false)
  })
})
