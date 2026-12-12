import { describe, expect, it } from 'vitest'
import type { Access } from '../../src/domain/acces/access'
import { decideOperation } from '../../src/domain/acces/operations'
import { postSub } from '../../src/domain/acces/token'
import { scopeGuard, scopeOf } from '../../src/domain/control/scope'
import { finPanel } from '../../src/domain/financiar/panel'
import { createFinanciarResolvers } from '../../src/twin/financiar-resolvers'
import { NOW, freshStore } from './helpers'

const store = freshStore()
const asPost = (id: string): Access => ({ kind: 'role', claim: { role: 'post', sub: postSub(id) } })
const role = (r: 'client' | 'artist' | 'echipa' | 'organizator'): Access => ({ kind: 'role', claim: { role: r, sub: '-' } })
const run = (access: Access, query: string, variables: Record<string, unknown> = {}) => decideOperation(access, { query, variables }, () => false, scopeGuard(store, access, NOW))
const PANEL = 'query($id: String!, $level: String) { scena_finPanel(id: $id, level: $level) }'
const FIN = 'query($kind: String!) { scena_finance(kind: $kind) }'

describe('matricea de acces pentru conturi', () => {
  it('clientul, artistul și echipa nu le pot apela, organizatorul și proprietarul da', () => {
    for (const r of ['client', 'artist', 'echipa'] as const) {
      expect(run(role(r), PANEL, { id: 'bar-1' }).ok, r).toBe(false)
      expect(run(role(r), FIN, { kind: 'invoices' }).ok, r).toBe(false)
    }
    expect(run(role('organizator'), PANEL, { id: 'bar-1' }).ok).toBe(true)
    expect(run({ kind: 'owner' }, FIN, { kind: 'invoices' }).ok).toBe(true)
    expect(decideOperation(null, { query: FIN }, () => false).ok).toBe(false)
  })

  it('un post le poate cere, dar un loc din afara domeniului lui e refuzat deja în matrice', () => {
    expect(run(asPost('F60'), FIN, { kind: 'contracts' }).ok).toBe(true)
    expect(run(asPost('F60'), PANEL, { id: 'bar-3', level: 'place' }).ok).toBe(true)
    expect(run(asPost('F60'), PANEL, { id: 'bar-3' }).ok).toBe(true)
    expect(run(asPost('F60'), PANEL, { id: 'scena-1', level: 'place' }).ok).toBe(false)
    expect(run(asPost('47a.1.1.1'), PANEL, { id: 'sector-1', level: 'place' }).ok).toBe(true)
    expect(run(asPost('47a.1.1.1'), PANEL, { id: 'sector-2', level: 'place' }).ok).toBe(false)
  })

  it('o zonă se cere cu level zone, iar răspunsul e tăiat în rezolvator', () => {
    expect(run(asPost('F60'), PANEL, { id: 'sector-1', level: 'zone' }).ok).toBe(true)
  })
})

describe('rezolvatorii taie răspunsul la domeniul sesiunii', () => {
  const resolvers = createFinanciarResolvers(store, () => NOW)
  const ctx = (access: Access) => ({ access })
  const finance = (kind: string, access: Access) => resolvers.Query.scena_finance(null, { kind }, ctx(access)) as { contract?: { department_id: string }; invoice?: unknown; department_id?: string }[] | null

  it('un departament primește doar contractele lui, Financiar și organizatorul pe toate', () => {
    const mine = finance('contracts', asPost('F47'))!
    expect(mine.length).toBeGreaterThan(0)
    expect(mine.every((r) => r.contract?.department_id === 'dep-47')).toBe(true)
    const treasury = finance('contracts', asPost('F14'))!
    const org = finance('contracts', role('organizator'))!
    const owner = finance('contracts', { kind: 'owner' })!
    expect(treasury.length).toBe(store.contracts.size)
    expect(org.length).toBe(store.contracts.size)
    expect(owner.length).toBe(store.contracts.size)
    expect(mine.length).toBeLessThan(treasury.length)
  })

  it('un executant sau un șef de echipă nu primește nicio linie de conturi', () => {
    for (const kind of ['firms', 'contracts', 'invoices', 'budgets']) {
      expect(finance(kind, asPost('47a.1.1.1'))).toEqual([])
      expect(finance(kind, asPost('47a.1'))).toEqual([])
    }
  })

  it('bugetul unui departament e doar al lui; un tip necunoscut sau o sesiune fără domeniu dau nimic', () => {
    expect((finance('budgets', asPost('F47')) as { department_id: string }[]).map((b) => b.department_id)).toEqual(['dep-47'])
    expect(finance('nimic', asPost('F47'))).toBeNull()
    expect(finance('invoices', role('client'))).toBeNull()
    expect(finance('invoices', asPost('nu-exista'))).toBeNull()
  })
})

describe('panoul unui loc și al unei zone', () => {
  it('șeful de la baruri vede stocul barurilor lui și contractele departamentului lui, nu și pe ale altora', () => {
    const scope = scopeOf(store, 'F60')!
    const panel = finPanel(store, 'bar-3', 'place', NOW, scope)!
    expect(panel).not.toBeNull()
    expect(panel.accounts).toBe(true)
    expect(panel.stock.map((s) => s.work_point_id)).toEqual(['bar-3'])
    expect(panel.contracts.every((c) => c.department === store.departments.get('dep-60')?.name)).toBe(true)
  })

  it('un executant la un sector vede stocul locului, fără firme, contracte sau facturi', () => {
    const scope = scopeOf(store, '47a.1.1.1')!
    const panel = finPanel(store, 'sector-1', 'place', NOW, scope)!
    expect(panel.accounts).toBe(false)
    expect(panel.firms).toEqual([])
    expect(panel.contracts).toEqual([])
    expect(panel.overdue).toEqual([])
    expect(finPanel(store, 'bar-3', 'place', NOW, scope)).toBeNull()
  })

  it('organizatorul vede toate firmele și contractele locului, la fel Financiar', () => {
    const all = scopeOf(store, 'DG')!
    const panel = finPanel(store, 'scena-1', 'place', NOW, all)!
    expect(panel.contracts.length).toBeGreaterThan(0)
    expect(panel.firms.length).toBeGreaterThan(0)
    const fin = finPanel(store, 'scena-1', 'place', NOW, scopeOf(store, 'F14')!)
    // Financiar are domeniul departamentului lui, dar vede toate conturile; locul scenei nu e al lui, deci panoul locului e refuzat
    expect(fin).toBeNull()
    const finZone = finPanel(store, 'sector-1', 'zone', NOW, scopeOf(store, 'F14')!)
    expect(finZone === null || finZone.accounts).toBe(true)
  })

  it('o zonă adună locurile din ea; un id necunoscut sau o sesiune fără domeniu dau nimic', () => {
    const all = scopeOf(store, 'DG')!
    const zone = finPanel(store, 'sector-1', 'zone', NOW, all)!
    expect(zone.kind).toBe('zone')
    expect(zone.places.length).toBeGreaterThan(1)
    expect(zone.stock.every((s) => zone.places.includes(s.work_point_id))).toBe(true)
    expect(finPanel(store, 'nu-exista', 'place', NOW, all)).toBeNull()
    expect(finPanel(store, 'nu-exista', 'zone', NOW, all)).toBeNull()
    expect(finPanel(store, 'bar-3', 'place', NOW, null)).toBeNull()
  })

  it('restanțele din panou sunt doar cele ale contractelor de acolo, sortate de la cea mai veche', () => {
    const all = scopeOf(store, 'DG')!
    for (const id of ['scena-1', 'central', 'bar-3', 'poarta-1', 'sector-3']) {
      const panel = finPanel(store, id, 'place', NOW, all)!
      for (let i = 1; i < panel.overdue.length; i++) expect(panel.overdue[i - 1].days_late).toBeGreaterThanOrEqual(panel.overdue[i].days_late)
      expect(panel.totals.overdue_amount).toBe(panel.overdue.reduce((n, o) => n + o.amount, 0))
    }
  })
})
