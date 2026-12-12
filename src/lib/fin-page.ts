import { ALL_ACCOUNTS, accountsOf, type FinView } from '../domain/financiar/access'
import { formatLei } from '../domain/financiar/money'
import type { Store } from '../domain/store'
import { tr } from './i18n/glossary-pages'
import { formatMoney, localeOf, type Lang } from './i18n/lang'

/** The view of the accounts a page shows: everything (Financiar), or one department's own part when the address says `?dep=`. */
export function finViewFor(store: Store, dep: string | string[] | undefined): { view: FinView; dep: string } {
  const id = typeof dep === 'string' ? dep : ''
  return store.departments.has(id) ? { view: accountsOf(id), dep: id } : { view: ALL_ACCOUNTS, dep: '' }
}

/** The departments that have accounts (a budget, a contract or a firm), for the department choice. */
export function accountDepartments(store: Store): { id: string; name: string }[] {
  const ids = new Set<string>([...[...store.budgets.values()].map((b) => b.department_id), ...[...store.contracts.values()].map((c) => c.department_id)])
  return [...ids].map((id) => ({ id, name: `${store.departments.get(id)?.code ?? ''} · ${store.departments.get(id)?.name ?? id}` })).sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }))
}

/** An amount on an accounts page: the Romanian way it always had (whole lei without „,00”, as the detail pages write them), or the English way of the rest of the app. */
export const leiIn = (lang: Lang) => (bani: number): string => (lang === 'en' ? formatMoney('en', bani) : formatLei(bani).replace(/,00(?= lei$)/, ''))

/** A day in a list of the accounts pages, short: `2 apr. 2026` or `2 Apr 2026`. The detail pages write the month in full. */
export const shortDay = (lang: Lang, iso: string): string => {
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso)
  return Number.isNaN(d.getTime()) ? iso : new Intl.DateTimeFormat(localeOf(lang), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Europe/Bucharest' }).format(d)
}

/** The fixed name of a contract term („Avans”, „Livrare și montaj”) in the reader's language. */
export const termLabel = (lang: Lang, label: string): string => tr(lang, label)
