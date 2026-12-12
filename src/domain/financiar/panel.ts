import { isAll, type Scope } from '../control/scope'
import { placesOf, zoneAllowed, zoneByParam } from '../control/zone-level'
import type { Store } from '../store'
import { finViewOf, mayAccount } from './access'
import { financeNow } from './clock'
import { stockAt, type PlaceStock } from './stock'
import { CONTRACT_STATUS_LABEL, FIRM_KIND_LABEL, type Bani } from './types'
import { daysLate, directionOf, invoiceNumber, statusAt } from './views'

/** The compact block a place or a zone panel of Event Control carries: the firms and contracts there, the late invoices, the stock. Cut to the session. */
export interface FinPanel {
  id: string
  name: string
  kind: 'place' | 'zone'
  places: string[]
  firms: { id: string; name: string; kind: string; contracts: number; contact: string }[]
  contracts: { id: string; firm: string; subject: string; status: string; value: Bani; end: string; department: string; place: string }[]
  overdue: { id: string; number: string; firm: string; amount: Bani; due: string; days_late: number; department: string; place: string; incoming: boolean }[]
  /** Every bar and stand of the places that is the session's, with its low products. */
  stock: { work_point_id: string; name: string; level: number; low: number; products: number; low_products: { name: string; qty: number; unit: string; threshold: number }[]; units: string; open_requests: number }[]
  /** Whether the session sees the accounts at all (firms, contracts, invoices): a team lead or a person at a place sees the stock only. */
  accounts: boolean
  totals: { contracts_value: Bani; overdue_amount: Bani }
}

const lite = (s: PlaceStock): FinPanel['stock'][number] => ({
  work_point_id: s.work_point_id,
  name: s.name,
  level: s.level,
  low: s.low,
  products: s.rows.length,
  low_products: s.rows.filter((r) => r.low).map((r) => ({ name: r.name, qty: r.qty, unit: r.unit, threshold: r.threshold })),
  units: s.units.map((u) => `${u.count} × ${u.name.toLowerCase()}`).join(', '),
  open_requests: s.requests.filter((r) => r.status === 'ceruta').length,
})

/**
 * The accounts and the stock of one place or one zone, for the session's scope. The accounts follow `finViewOf` (a department owns its own,
 * Financiar everything); the stock follows the places of the scope. `level` says which the id is (a sector is both a place and a zone). Null for an id that is not one, and for a place or a
 * zone the session may not open. A read: it writes nothing.
 *
 * `now` is the real instant, the same one Event Control's view is read at. The stock goes to `stockAt` as it is (the telemetry adds the demo
 * clock itself), so a bar shows here the level it shows on the right column at the same moment; only the invoices are read on the accounts'
 * calendar (`financeNow`). Passing an accounts instant in would add the demo clock twice.
 */
export function finPanel(store: Store, id: string, level: 'place' | 'zone', now: Date, scope: Scope | null): FinPanel | null {
  if (!scope) return null
  const point = level === 'place' ? store.workPoints.get(id) : undefined
  const zone = level === 'zone' ? zoneByParam(store, id) : null
  if (!point && !zone) return null
  if (point && !isAll(scope) && !scope.work_point_ids.has(point.id)) return null
  if (zone && !zoneAllowed(store, scope, zone)) return null
  const places = point ? [point.id] : placesOf(store, zone!)
  const here = new Set(places)
  const view = finViewOf(scope)
  const accounts = view.all || view.departments.size > 0
  const placeName = (p: string): string => store.workPoints.get(p)?.display_name ?? p

  const contracts = [...store.contracts.values()].filter((c) => here.has(c.work_point_id) && mayAccount(view, c.department_id)).sort((a, b) => a.id.localeCompare(b.id))
  const firmIds = new Set(contracts.map((c) => c.firm_id))
  for (const f of store.firms.values()) if (mayAccount(view, f.department_id) && f.work_point_ids.some((p) => here.has(p))) firmIds.add(f.id)
  const firms = [...firmIds].map((fid) => store.firms.get(fid)).filter((f): f is NonNullable<typeof f> => !!f).sort((a, b) => a.id.localeCompare(b.id))
  const contractIds = new Set(contracts.map((c) => c.id))
  const accountsAt = financeNow(store, now)
  const overdue = [...store.invoices.values()]
    .filter((i) => contractIds.has(i.contract_id) && statusAt(i, accountsAt) === 'restanta')
    .map((i) => {
      const c = store.contracts.get(i.contract_id)!
      return { id: i.id, number: invoiceNumber(i), firm: store.firms.get(c.firm_id)?.name ?? c.firm_id, amount: i.amount, due: i.due, days_late: daysLate(i, accountsAt), department: store.departments.get(c.department_id)?.name ?? c.department_id, place: placeName(c.work_point_id), incoming: directionOf(c) === 'de_incasat' }
    })
    .sort((a, b) => b.days_late - a.days_late || a.id.localeCompare(b.id))
  const mine = new Set(places.filter((p) => isAll(scope) || scope.work_point_ids.has(p)))
  const stock = mine.size === 0 ? [] : stockAt(store, now, mine).map(lite)

  return {
    id,
    name: point?.display_name ?? zone!.name,
    kind: point ? 'place' : 'zone',
    places,
    firms: firms.map((f) => ({ id: f.id, name: f.name, kind: FIRM_KIND_LABEL[f.kind], contracts: contracts.filter((c) => c.firm_id === f.id).length, contact: `${f.contact.name}, ${f.contact.role}` })),
    contracts: contracts.map((c) => ({ id: c.id, firm: store.firms.get(c.firm_id)?.name ?? c.firm_id, subject: c.subject, status: CONTRACT_STATUS_LABEL[c.status], value: c.value, end: c.end, department: store.departments.get(c.department_id)?.name ?? c.department_id, place: placeName(c.work_point_id) })),
    overdue,
    stock,
    accounts,
    totals: { contracts_value: contracts.filter((c) => c.status !== 'ciorna').reduce((n, c) => n + c.value, 0), overdue_amount: overdue.reduce((n, o) => n + o.amount, 0) },
  }
}
