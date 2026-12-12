import { describe, expect, it } from 'vitest'
import { createSeededStore, seedEverything } from '../../src/domain/demo-data'
import { ALL_ACCOUNTS } from '../../src/domain/financiar/access'
import { firmRows } from '../../src/domain/financiar/views'
import { FINANCIAR_SEED_KEY, seedFinanciar } from '../../src/domain/financiar/seed'
import { productsOf } from '../../src/domain/financiar/stock-profile'
import { buildStore } from '../../src/domain/store'
import { EMPLOYERS_KEY, EMPLOYERS_VERSION, seedStructura } from '../../src/domain/structura/seed'
import { takeSnapshot } from '../../src/domain/snapshot'
import { NOW, freshStore } from './helpers'

describe('datele de pornire ale conturilor', () => {
  const store = freshStore()

  it('au mărimea cerută: 12-18 firme, 40-60 de contracte, 120-200 de facturi', () => {
    expect(store.firms.size).toBeGreaterThanOrEqual(12)
    expect(store.firms.size).toBeLessThanOrEqual(18)
    expect(store.contracts.size).toBeGreaterThanOrEqual(40)
    expect(store.contracts.size).toBeLessThanOrEqual(60)
    expect(store.invoices.size).toBeGreaterThanOrEqual(120)
    expect(store.invoices.size).toBeLessThanOrEqual(200)
  })

  it('firmele au nume vădit inventate și numere de înregistrare false, marcate demo', () => {
    for (const f of store.firms.values()) {
      expect(f.name).toMatch(/Demo/)
      expect(f.cui).toMatch(/^DEMO-\d{4}$/)
      expect(f.contact.email).toMatch(/\.example\.test$/)
      expect(f.synthetic).toBe(true)
    }
    expect(new Set([...store.firms.values()].map((f) => f.name)).size).toBe(store.firms.size)
  })

  it('firmele care sunt deja angajatori ai posturilor au oamenii lor legați prin Angajator', () => {
    const employers = new Set([...store.posts.values()].map((p) => p.employer))
    const linked = [...store.firms.values()].filter((f) => employers.has(f.name))
    expect(linked.map((f) => f.name)).toEqual(expect.arrayContaining(['Paza Demo Unu SRL', 'Scena Demo Trei SRL', 'Gustări Demo Patru SRL', 'Curat Demo Cinci SRL', 'Sanitar Demo Șase SRL']))
    expect(firmRows(store, ALL_ACCOUNTS).find((r) => r.firm.name === 'Scena Demo Trei SRL')?.people).toBe(126)
  })

  it('banii sunt bani întregi și fiecare contract are firmă, departament, post și loc reale', () => {
    for (const c of store.contracts.values()) {
      expect(Number.isInteger(c.value)).toBe(true)
      expect(c.value).toBeGreaterThan(0)
      expect(store.firms.has(c.firm_id), c.id).toBe(true)
      expect(store.departments.has(c.department_id), c.id).toBe(true)
      expect(store.posts.has(c.owner_post_id), c.id).toBe(true)
      expect(store.workPoints.has(c.work_point_id), c.id).toBe(true)
      expect(c.start <= c.end).toBe(true)
    }
    for (const i of store.invoices.values()) {
      expect(Number.isInteger(i.amount)).toBe(true)
      expect(store.contracts.has(i.contract_id)).toBe(true)
      expect(i.issued < i.due).toBe(true)
    }
  })

  it('un contract încheiat se facturează întreg, unul în ciornă sau abia semnat nu are facturi', () => {
    for (const c of store.contracts.values()) {
      const sum = [...store.invoices.values()].filter((i) => i.contract_id === c.id).reduce((n, i) => n + i.amount, 0)
      if (c.status === 'incheiat') expect(sum, c.id).toBe(c.value)
      if (c.status === 'ciorna' || c.status === 'semnat') expect(sum, c.id).toBe(0)
      expect(sum).toBeLessThanOrEqual(c.value)
    }
  })

  it('toate cele patru stări de contract apar', () => {
    expect(new Set([...store.contracts.values()].map((c) => c.status))).toEqual(new Set(['ciorna', 'semnat', 'in_derulare', 'incheiat']))
  })

  it('fiecare bar și stand are 6 până la 10 produse, cu prag și capacitate', () => {
    for (const w of store.workPoints.values()) {
      if (w.kind !== 'bar' && w.kind !== 'stand') continue
      const products = productsOf(w.id, w.kind, 20261212)
      expect(products.length, w.id).toBeGreaterThanOrEqual(6)
      expect(products.length, w.id).toBeLessThanOrEqual(10)
      for (const p of products) {
        expect(p.threshold).toBe(Math.round(p.capacity * 0.2))
        expect(p.capacity).toBeGreaterThan(0)
      }
      const mean = products.reduce((n, p) => n + p.capacity * p.pace, 0) / products.reduce((n, p) => n + p.capacity, 0)
      expect(mean).toBeCloseTo(1, 9)
    }
  })

  it('e versionat: un magazin la zi nu se atinge, iar ce a aprobat cineva rămâne', () => {
    const s = freshStore()
    const first = [...s.invoices.values()].find((i) => i.status === 'emisa' && !i.approval_department)!
    s.invoices.set(first.id, { ...first, approval_department: { by_post_id: 'F47', at: NOW.toISOString(), decision_id: 'decizie-0001' } })
    seedFinanciar(s)
    expect(s.invoices.get(first.id)?.approval_department?.decision_id).toBe('decizie-0001')
    expect(s.counters.get(FINANCIAR_SEED_KEY)).toBe(1)
  })

  it('un magazin fără structură nu primește conturi și nu își marchează versiunea', () => {
    const s = createSeededStore(undefined, NOW)
    seedFinanciar(s)
    expect(s.firms.size).toBe(0)
    expect(s.counters.get(FINANCIAR_SEED_KEY)).toBeUndefined()
  })

  it('trece prin instantaneu și înapoi, iar partea nouă rămâne mică', () => {
    const built = buildStore(() => {})
    createSeededStore(built.store, NOW)
    seedEverything(built.store, NOW)
    const snapshot = JSON.stringify(takeSnapshot(built))
    const own = ['firms', 'contracts', 'invoices', 'budgets'].map((n) => JSON.stringify(takeSnapshot(built).collections[n]).length).reduce((a, b) => a + b, 0)
    expect(own / 1024).toBeLessThan(70)
    expect(snapshot.length / 1024).toBeLessThan(700)
  })
})

describe('F2: firmele contractoare își au oamenii în organigramă acolo unde potrivirea e evidentă', () => {
  const store = freshStore()
  const people = (name: string) => [...store.posts.values()].filter((p) => p.employer === name)

  it('patru firme care nu aveau posturi au acum, fără să se schimbe numărul posturilor', () => {
    expect(store.posts.size).toBe(959)
    for (const name of ['Paza Demo Nord SRL', 'Lumini Demo Alfa SRL', 'Băuturi Demo Eta SRL', 'Catering Demo Delta SRL']) expect(people(name).length, name).toBeGreaterThan(0)
  })

  it('potrivirea e de departament și de rol: controlul accesului la porți, nu și biroul de brățări', () => {
    const nord = people('Paza Demo Nord SRL')
    expect(nord.every((p) => p.department_id === 'dep-54' && /scanner|șef poartă|redirectare/i.test(p.title))).toBe(true)
    expect(nord.length).toBe(20)
    const bracelets = [...store.posts.values()].filter((p) => p.department_id === 'dep-54' && /brățări/i.test(p.title) && p.work_point_id !== 'central')
    expect(bracelets.every((p) => p.employer === 'Organizator')).toBe(true)
  })

  it('luminile la Lumini, barurile la Băuturi, standurile 6 până la 10 la Catering, standurile 1 până la 5 rămân la Gustări', () => {
    expect(new Set(people('Lumini Demo Alfa SRL').map((p) => p.department_id))).toEqual(new Set(['dep-32']))
    expect(new Set(people('Băuturi Demo Eta SRL').map((p) => p.department_id))).toEqual(new Set(['dep-60']))
    expect(new Set(people('Catering Demo Delta SRL').map((p) => p.work_point_id))).toEqual(new Set(['stand-6', 'stand-7', 'stand-8', 'stand-9', 'stand-10']))
    expect(new Set(people('Gustări Demo Patru SRL').map((p) => p.work_point_id))).toEqual(new Set(['stand-1', 'stand-2', 'stand-3', 'stand-4', 'stand-5']))
  })

  it('o firmă care nu are niciun post pe teren rămâne fără personal, nu primește oameni ca să arate bine', () => {
    for (const name of ['Medic Demo Doi SRL', 'Structuri Demo Beta SRL', 'Energie Demo Gamma SRL', 'Deșeuri Demo Epsilon SRL', 'Transport Demo Șapte SRL', 'Navetă Demo Opt SRL']) {
      expect(people(name).length, name).toBe(0)
      expect(firmRows(store, ALL_ACCOUNTS).find((r) => r.firm.name === name)?.people).toBe(0)
    }
    // the command building's posts stay the organiser's
    expect([...store.posts.values()].filter((p) => p.work_point_id === 'central').every((p) => p.employer === 'Organizator')).toBe(true)
  })

  it('o stocare veche (angajatorii de dinainte) e adusă la zi pe loc, o singură dată, fără să piardă structura', () => {
    const old = freshStore()
    // what the first version of the rules gave: nothing in these four departments but their old providers (or the organiser)
    for (const p of [...old.posts.values()]) if (['dep-54', 'dep-60', 'dep-32', 'dep-61'].includes(p.department_id ?? '')) old.posts.set(p.id, { ...p, employer: 'Organizator' })
    old.counters.delete(EMPLOYERS_KEY)
    const ids = [...old.posts.values()].map((p) => p.id).join()
    const holders = [...old.posts.values()].map((p) => p.holder).join()
    seedStructura(old)
    expect(old.counters.get(EMPLOYERS_KEY)).toBe(EMPLOYERS_VERSION)
    expect([...old.posts.values()].map((p) => p.id).join()).toBe(ids)
    expect([...old.posts.values()].map((p) => p.holder).join()).toBe(holders)
    expect([...old.posts.values()].filter((p) => p.employer === 'Paza Demo Nord SRL').length).toBe(20)
    // a second run writes nothing
    const copy = new Map([...old.posts.values()].map((p) => [p.id, p]))
    seedStructura(old)
    expect([...old.posts.values()].every((p) => copy.get(p.id) === p)).toBe(true)
  })
})
