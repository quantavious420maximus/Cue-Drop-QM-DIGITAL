import { describe, expect, it } from 'vitest'
import { setDepartmentEnabled } from '../../src/domain/structura/edit'
import { DEMO_RATES, NIGHT_SUPPLEMENT_PERCENT, PAYROLL_STATE, payrollCsv, payrollDraft, SHIFT_HOURS, totalsByDepartment, totalsByFirm } from '../../src/domain/financiar/payroll'
import { NOW, freshStore } from './helpers'

const store = freshStore()
const rows = payrollDraft(store)

describe('ciorna de salarizare din ture', () => {
  it('are un rând pe post, cu orele din tura postului înmulțite cu cele cinci zile', () => {
    expect(rows.length).toBe(store.posts.size)
    for (const r of rows) {
      expect(r.days).toBe(5)
      expect(r.hours).toBe(SHIFT_HOURS[r.shift] * 5)
    }
    const night = rows.find((r) => r.shift === 'C' && r.level === 'executie')!
    const day = rows.find((r) => r.shift === 'A' && r.level === 'executie')!
    expect(night.rate).toBe(Math.round((DEMO_RATES.executie * (100 + NIGHT_SUPPLEMENT_PERCENT)) / 100))
    expect(day.rate).toBe(DEMO_RATES.executie)
  })

  it('totalul fiecărui om e în bani întregi, ore înmulțite cu tarif, și totalurile se adună la fel pe departamente și pe firme', () => {
    for (const r of rows) {
      expect(Number.isInteger(r.total)).toBe(true)
      expect(r.total).toBe(r.hours * r.rate)
    }
    const grand = rows.reduce((n, r) => n + r.total, 0)
    expect(totalsByDepartment(rows).reduce((n, t) => n + t.total, 0)).toBe(grand)
    expect(totalsByFirm(rows).reduce((n, t) => n + t.total, 0)).toBe(grand)
    expect(totalsByDepartment(rows).reduce((n, t) => n + t.people, 0)).toBe(rows.length)
  })

  it('totalul pe firmă numără angajatorii din structură, organizatorul printre ei', () => {
    const firms = totalsByFirm(rows)
    expect(firms.map((f) => f.name)).toContain('Organizator')
    expect(firms.map((f) => f.name)).toContain('Scena Demo Trei SRL')
    expect(firms.find((f) => f.name === 'Scena Demo Trei SRL')?.people).toBe(126)
  })

  it('un departament oprit nu mai e în ciornă', () => {
    const s = freshStore()
    const before = payrollDraft(s).length
    const on = payrollDraft(s).filter((r) => r.department_id === 'dep-47').length
    setDepartmentEnabled(s, 'dep-47', false, 'test', NOW)
    expect(payrollDraft(s).length).toBe(before - on)
  })

  it('CSV-ul spune ce e, are un rând pe post și sume cu virgulă, separate prin punct și virgulă', () => {
    const csv = payrollCsv(rows)
    const lines = csv.trimEnd().split('\r\n')
    expect(lines[0]).toContain(PAYROLL_STATE)
    expect(lines[1]).toMatch(/neaprobată/)
    expect(lines[2].split(';').length).toBe(11)
    expect(lines.length).toBe(3 + rows.length)
    expect(lines[3].split(';')[10]).toMatch(/^\d+(\.\d{3})*,\d{2}$/)
  })

  it('e aceeași la fiecare calcul', () => {
    expect(payrollDraft(store)).toEqual(rows)
  })
})
