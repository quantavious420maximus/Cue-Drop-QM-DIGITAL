import type { Store } from '../store'
import { adviceAt } from './advice'
import { lei, toCsv, type Cell } from './csv'
import { partnersView } from './partners'
import { reportFacts } from './report'
import { revenueView } from './revenue'

export const EXPORT_PAGES = ['venituri', 'parteneri', 'raport'] as const
export type ExportPage = (typeof EXPORT_PAGES)[number]
export const isExportPage = (v: string): v is ExportPage => (EXPORT_PAGES as readonly string[]).includes(v)

/** A table of a money page as it is exported: a file name, columns and rows. The page and the export read the same function. */
export interface Table {
  slug: string
  title: string
  columns: string[]
  rows: Cell[][]
}

const sourceWord = (s: 'simulator' | 'live'): string => (s === 'simulator' ? 'simulat' : 'live')

/** Every table of one page. A partner id adds that partner's hours. */
export function tablesOf(store: Store, now: Date, page: ExportPage, partner?: string): Table[] {
  if (page === 'venituri') {
    const v = revenueView(store, now)
    const src = sourceWord(v.source)
    return [
      { slug: 'pe-ore', title: 'Încasări pe oră', columns: ['Ora', 'Bare (lei)', 'Standuri (lei)', 'Încărcări (lei)', 'Plăți', 'Sursa'], rows: v.hours.map((h) => [h.label, lei(h.bars), lei(h.stands), lei(h.topup), h.payments, src]) },
      { slug: 'pe-zile', title: 'Încasări pe zi', columns: ['Ziua', 'Bare (lei)', 'Standuri (lei)', 'Încărcări (lei)', 'Plăți', 'Coș mediu (lei)', 'Stare', 'Sursa'], rows: v.days.map((d) => [d.label, lei(d.bars), lei(d.stands), lei(d.topup), d.payments, lei(d.basket), d.state, src]) },
      { slug: 'locuri', title: 'Locuri după încasări', columns: ['Loc', 'Tip', 'Încasat (lei)', 'Plăți', 'Sursa'], rows: v.places.map((p) => [p.name, p.kind === 'bar' ? 'bar' : 'stand', lei(p.bani), p.payments, src]) },
      { slug: 'produse', title: 'Produse după unități', columns: ['Produs', 'Unități', 'Pondere', 'Sursa'], rows: v.products.map((p) => [p.name, p.units, Math.round(p.share * 1000) / 10, src]) },
      { slug: 'bilete', title: 'Bilete (comenzi de test)', columns: ['Ziua vânzării', 'Comenzi', 'Valoare (lei)'], rows: v.tickets.by_day.map((t) => [t.day, t.orders, lei(t.bani)]) },
      { slug: 'recomandari', title: 'Recomandări de venit', columns: ['Recomandare', 'Acțiune', 'Cifre', 'Confirmată', 'Sursa'], rows: adviceAt(store, now).map((a) => [a.title, a.action, a.figures.map((f) => `${f.label}: ${f.value}`).join(' | '), a.confirmed ? 'da' : 'nu', sourceWord(a.source)]) },
    ]
  }
  if (page === 'parteneri') {
    const v = partnersView(store, now)
    const src = sourceWord(v.source)
    const out: Table[] = [{ slug: 'parteneri', title: 'Trafic pe parteneri', columns: ['Loc', 'Tip', 'Oameni acum', 'Vârf', 'Ora vârfului', 'Medie', 'Sursa'], rows: v.rows.map((r) => [r.name, r.kind === 'stand' ? 'stand' : 'magazin', r.now, r.peak?.people ?? null, r.peak?.at ?? null, r.average, src]) }]
    const one = v.rows.find((r) => r.id === partner)
    if (one) out.push({ slug: `partener-${one.id}`, title: `${one.name}, pe ore`, columns: ['Ora', 'Oameni în medie', 'Sursa'], rows: one.hours.map((h) => [h.label, h.people, src]) })
    return out
  }
  const f = reportFacts(store, now)
  return [
    { slug: 'zile', title: 'Prezență și vârfuri pe zile', columns: ['Ziua', 'Stare', 'Au intrat', 'Vârf în incintă', 'Ora vârfului', 'Cel mai plin loc', 'Plin (%)', 'Cea mai lungă coadă (oameni)', 'Unde'], rows: f.attendance.days.map((d) => [d.label, d.state, d.entered, d.peak_inside, d.peak_inside_at, d.peak_fill?.place ?? null, d.peak_fill?.pct ?? null, d.longest_queue?.people ?? null, d.longest_queue?.place ?? null]) },
    { slug: 'probleme', title: 'Probleme și timpi de răspuns', columns: ['Indicator', 'Valoare'], rows: [['Probleme în total', f.issues.total], ['Rezolvate', f.issues.resolved], ['Deschise', f.issues.open], ['Minute medii până la rezolvare', f.issues.average_minutes_to_resolve], ['Probleme cu decizie', f.issues.acted], ['Minute medii până la prima decizie', f.issues.average_minutes_to_first_action], ['Cereri de trimitere', f.dispatch.requests], ['Răspunsuri reale', f.dispatch.answered_real], ['Răspunsuri simulate', f.dispatch.simulated], ['Fără răspuns', f.dispatch.no_answer], ['Mediană răspuns real (secunde)', f.dispatch.median_seconds_real]] },
    { slug: 'venituri', title: 'Venituri', columns: ['Indicator', 'Valoare'], rows: [['Bare și standuri (lei)', f.revenue.spend_lei], ['Încărcări (lei)', f.revenue.topup_lei], ['Plăți', f.revenue.payments], ['Coș mediu (lei)', f.revenue.basket_lei], ['Bilete, comenzi de test (lei)', f.revenue.tickets_lei], ['Cel mai bun loc', f.revenue.best_place], ['Cel mai vândut produs', f.revenue.top_product], ['Sursa', sourceWord(f.source)]] },
    { slug: 'lectii', title: 'Lecții', columns: ['Lecție'], rows: f.lessons.map((l) => [l]) },
  ]
}

/** The file name and the CSV of one table, or null when the page has no such table. */
export function csvOf(store: Store, now: Date, page: ExportPage, slug: string, partner?: string): { filename: string; body: string } | null {
  const t = tablesOf(store, now, page, partner).find((x) => x.slug === slug)
  return t ? { filename: `scena-${page}-${t.slug}.csv`, body: toCsv(t.columns, t.rows) } : null
}
