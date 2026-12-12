import { describe, expect, it } from 'vitest'
import { ALL_SCOPE } from '../../src/domain/control/scope'
import { issuesAt } from '../../src/domain/control/issues'
import { setDemoClock } from '../../src/domain/control/take'
import { controlView } from '../../src/domain/control/view'
import { ALL_ACCOUNTS } from '../../src/domain/financiar/access'
import { financeNow } from '../../src/domain/financiar/clock'
import { REFERENCE_DAY } from '../../src/domain/financiar/seed'
import { invoiceRows } from '../../src/domain/financiar/views'
import { freshStore } from './helpers'

const lateOf = (store: ReturnType<typeof freshStore>, now: Date) => issuesAt(store, now).filter((i) => i.kind === 'factura_restanta').map((i) => i.headline)

describe('F3: conturile se citesc la momentul simulat, nu la data reală', () => {
  it('pe ceasul real, în afara festivalului, ziua conturilor nu depinde de data reală: peste o săptămână arată la fel', () => {
    const store = freshStore()
    const today = new Date('2026-11-26T14:30:00Z')
    const nextWeek = new Date('2026-12-03T14:30:00Z')
    const aMonthOn = new Date('2027-01-11T14:30:00Z')
    expect(financeNow(store, today).toISOString()).toBe(`${REFERENCE_DAY}T14:30:00.000Z`)
    expect(financeNow(store, nextWeek).toISOString()).toBe(financeNow(store, today).toISOString())
    expect(financeNow(store, aMonthOn).toISOString()).toBe(financeNow(store, today).toISOString())
    // so every number the accounts show is the same, whatever the real date
    expect(lateOf(store, nextWeek)).toEqual(lateOf(store, today))
    const days = (n: Date) => invoiceRows(store, ALL_ACCOUNTS, financeNow(store, n)).map((r) => `${r.invoice.id}:${r.status}:${r.days_late}`)
    expect(days(aMonthOn)).toEqual(days(today))
  })

  it('hora simulată merge mai departe: noaptea de după miezul nopții ține de ziua dinainte', () => {
    const store = freshStore()
    // 03:00 belongs to the festival day that began the day before, so on the accounts' calendar it is the night after the reference day
    expect(financeNow(store, new Date('2026-11-26T03:00:00Z')).toISOString()).toBe('2026-11-27T03:00:00.000Z')
    expect(financeNow(store, new Date('2026-11-26T23:30:00Z')).toISOString()).toBe('2026-11-26T23:30:00.000Z')
  })

  it('ceasul demo mută conturile odată cu restul vederii: ziua aleasă a festivalului dă ziua ei din calendarul conturilor', () => {
    const store = freshStore()
    const real = new Date('2026-11-26T12:00:00Z')
    expect(setDemoClock(store, { day: '2026-07-10', minute: 20 * 60 }, real).ok).toBe(true)
    expect(financeNow(store, real).toISOString()).toBe('2026-11-28T20:00:00.000Z')
    expect(setDemoClock(store, { day: '2026-07-12', minute: 25 * 60 + 30 }, real).ok).toBe(true)
    expect(financeNow(store, real).toISOString()).toBe('2026-12-01T01:30:00.000Z')
    expect(setDemoClock(store, null, real).ok).toBe(true)
    expect(financeNow(store, real).toISOString()).toBe(`${REFERENCE_DAY}T12:00:00.000Z`)
  })

  it('o factură scadentă mâine devine restantă când ceasul demo trece peste scadență, în vederea de control și în paginile de facturi', () => {
    const store = freshStore()
    const real = new Date('2026-11-26T12:00:00Z')
    const open = [...store.invoices.values()].filter((i) => i.status !== 'platita').sort((a, b) => a.due.localeCompare(b.due))
    const upcoming = open.find((i) => i.due > REFERENCE_DAY)!
    const before = invoiceRows(store, ALL_ACCOUNTS, financeNow(store, real)).find((r) => r.invoice.id === upcoming.id)!
    expect(before.status).not.toBe('restanta')
    // five festival days on, the accounts' day is REFERENCE_DAY plus four
    const lastDay = new Date(`${REFERENCE_DAY}T00:00:00Z`).getTime() + 4 * 86_400_000
    const dueOn = new Date(`${upcoming.due}T00:00:00Z`).getTime()
    if (dueOn <= lastDay) {
      expect(setDemoClock(store, { day: '2026-07-12', minute: 20 * 60 }, real).ok).toBe(true)
      expect(invoiceRows(store, ALL_ACCOUNTS, financeNow(store, real)).find((r) => r.invoice.id === upcoming.id)!.status).toBe('restanta')
    }
    // the control view reports the same lateness as the pages do
    const view = controlView(store, real, ALL_SCOPE, null)
    expect(view.issues.filter((i) => i.kind === 'factura_restanta').length).toBe(lateOf(store, real).length)
  })
})
