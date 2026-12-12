import { clockText } from '../control/curves'
import { issueSpans } from '../control/day'
import { festivalMinute, FESTIVAL_DAYS, DAY_LABELS, instantOf } from '../control/programme'
import { ALL_SCOPE } from '../control/scope'
import { controlClock, controlState } from '../control/state'
import { DAY, simulatedTrace, telemetryTrace } from '../control/telemetry'
import type { Telemetry } from '../control/types'
import { dataSourceOf } from '../ingest/config'
import type { Store } from '../store'
import { terenState } from '../teren/state'
import { revenueView, type RevenueView } from './revenue'
import { translator, type Key } from '../../lib/i18n'
import { tr } from '../../lib/i18n/glossary-pages'
import { DEFAULT_LANG, formatNumber, type Lang } from '../../lib/i18n/lang'

const MIN = 60_000

export interface DayFacts {
  label: string
  state: 'incheiata' | 'in_curs' | 'urmeaza'
  entered: number
  peak_inside: number
  peak_inside_at: string
  peak_fill: { place: string; pct: number; at: string } | null
  longest_queue: { place: string; people: number; at: string } | null
}

export interface ReportFacts {
  title: string
  /** `simulator` or `live`: the text must say „simulat” for the first. */
  source: 'simulator' | 'live'
  clock: string
  day: string
  attendance: { days: DayFacts[]; total_entered: number; busiest_day: string | null }
  issues: { total: number; resolved: number; open: number; average_minutes_to_resolve: number | null; acted: number; average_minutes_to_first_action: number | null; worst: { place: string; kind: string; minutes: number } | null }
  dispatch: { requests: number; answered_real: number; simulated: number; no_answer: number; median_seconds_real: number | null }
  revenue: { spend_lei: number; spend_lei_text: string; topup_lei: number | null; payments: number; basket_lei: number | null; tickets_lei: number; best_place: string | null; best_place_lei: number | null; top_product: string | null; top_product_units: number | null; previous_full_lei: number | null; delta_pct: number | null }
  lessons: string[]
}

const num = (n: number): string => new Intl.NumberFormat('ro-RO').format(Math.round(n))
const leiOf = (bani: number): number => Math.round(bani / 100)

const KIND: Record<string, string> = { sector_aglomerat: 'sector aglomerat', coada_poarta: 'coadă la poartă', stoc_scazut: 'stoc scăzut', bloc_sanitar: 'bloc sanitar indisponibil', intarziere_artist: 'artist întârziat', coada_inainte_de_scena: 'coadă înainte de scenă', sector_final_noapte: 'sector la final de noapte', fluxuri_incrucisate: 'fluxuri care se încrucișează', raport_coada: 'coadă raportată', raport_stoc: 'lipsă stoc raportată', raport_incident: 'incident raportat', raport_ajutor: 'cerere de ajutor' }

function dayFacts(store: Store, trace: Telemetry[], label: string, state: DayFacts['state']): DayFacts {
  const name = (id: string): string => store.workPoints.get(id)?.display_name ?? id
  const hh = (iso: string): string => clockText(festivalMinute(new Date(iso)))
  let peak = { n: 0, at: '' }
  let fill: DayFacts['peak_fill'] = null
  let queue: DayFacts['longest_queue'] = null
  for (const s of trace) {
    if (s.totals.inside > peak.n) peak = { n: s.totals.inside, at: hh(s.clock) }
    for (const x of s.sectors) if (!fill || x.fill * 100 > fill.pct) fill = { place: name(x.id), pct: Math.round(x.fill * 100), at: hh(s.clock) }
    for (const g of s.gates) if (g.queue > 0 && (!queue || g.queue > queue.people)) queue = { place: name(g.id), people: g.queue, at: hh(s.clock) }
  }
  const last = trace[trace.length - 1]
  return { label, state, entered: last?.totals.entered ?? 0, peak_inside: peak.n, peak_inside_at: peak.at, peak_fill: fill, longest_queue: queue }
}

const median = (v: number[]): number | null => {
  if (v.length === 0) return null
  const s = [...v].sort((a, b) => a - b)
  return Math.round(s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2)
}

/**
 * Everything the after-event report says, as plain facts: attendance and peaks per day, the issues and how fast they were answered, the people
 * sent and how they answered, the money and the lessons. The text of the summary (Claude's or the template's) draws its numbers from here and
 * from nowhere else. The simulation has the five days of the programme; Live has the day it received.
 */
export function reportFacts(store: Store, now: Date, rev: RevenueView = revenueView(store, now)): ReportFacts {
  const source = dataSourceOf(store) === 'live' ? 'live' : 'simulator'
  const offset = controlState(store).clock_offset_min
  const days: DayFacts[] =
    source === 'live'
      ? [dayFacts(store, telemetryTrace(store, now), 'Ziua de azi', 'in_curs')]
      : FESTIVAL_DAYS.map((d) => {
          const here = new Date(controlClock(store, now).getTime() - 6 * 60 * MIN).toISOString().slice(0, 10)
          const mine = d === here
          const at = mine ? now : new Date(instantOf(d, DAY.closed - 1).getTime() - offset * MIN)
          const idx = (FESTIVAL_DAYS as readonly string[]).indexOf(d)
          const hereIdx = (FESTIVAL_DAYS as readonly string[]).indexOf(here)
          return dayFacts(store, simulatedTrace(store, at, 24 * 60), DAY_LABELS[d] ?? d, mine ? 'in_curs' : hereIdx >= 0 && idx > hereIdx ? 'urmeaza' : 'incheiata')
        })
  const counted = days.filter((d) => d.state !== 'urmeaza')
  const busiest = [...counted].sort((a, b) => b.entered - a.entered)[0]

  const spans = issueSpans(store, now, ALL_SCOPE).filter((s) => !s.kind.startsWith('factura') && !s.kind.startsWith('buget'))
  const handled = controlState(store).handled
  const dur = (a: string, b: string): number => Math.max(0, Math.round((Date.parse(b) - Date.parse(a)) / MIN))
  const resolved = spans.filter((s) => s.end !== null)
  const reaction: number[] = []
  for (const h of handled) {
    const span = spans.find((s) => s.key === h.key || s.key === `${h.key}@${h.at}`)
    if (span) reaction.push(dur(span.start, h.at))
  }
  const longest = [...spans].map((s) => ({ s, m: dur(s.start, s.end ?? now.toISOString()) })).sort((a, b) => b.m - a.m)[0]
  const requests = terenState(store).requests
  const real = requests.filter((r) => r.mode === 'real' && r.answer && r.answer.reason !== 'fara_raspuns')
  const avg = (v: number[]): number | null => (v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null)

  const best = rev.places[0] ?? null
  const topProduct = rev.products[0] ?? null
  const prevFull = rev.compare?.previous_full ?? null
  const facts: ReportFacts = {
    title: 'Raportul de după eveniment',
    source,
    clock: rev.clock,
    day: rev.day_label,
    attendance: { days, total_entered: counted.reduce((n, d) => n + d.entered, 0), busiest_day: busiest?.label ?? null },
    issues: {
      total: spans.length,
      resolved: resolved.length,
      open: spans.length - resolved.length,
      average_minutes_to_resolve: avg(resolved.map((s) => dur(s.start, s.end as string))),
      acted: handled.length,
      average_minutes_to_first_action: avg(reaction),
      worst: longest ? { place: store.workPoints.get(longest.s.work_point_id)?.display_name ?? longest.s.work_point_id, kind: KIND[longest.s.kind] ?? longest.s.kind, minutes: longest.m } : null,
    },
    dispatch: {
      requests: requests.length,
      answered_real: real.length,
      simulated: requests.filter((r) => r.mode === 'simulat').length,
      no_answer: requests.filter((r) => r.answer?.reason === 'fara_raspuns').length,
      median_seconds_real: median(real.map((r) => Math.round((Date.parse((r.answer as { at: string }).at) - Date.parse(r.created_at)) / 1000))),
    },
    revenue: {
      spend_lei: leiOf(rev.totals.spend),
      spend_lei_text: num(leiOf(rev.totals.spend)),
      topup_lei: rev.totals.topup === null ? null : leiOf(rev.totals.topup),
      payments: rev.totals.payments,
      basket_lei: rev.totals.basket === null ? null : Math.round(rev.totals.basket / 100),
      tickets_lei: leiOf(rev.tickets.total),
      best_place: best?.name ?? null,
      best_place_lei: best ? leiOf(best.bani) : null,
      top_product: topProduct?.name ?? null,
      top_product_units: topProduct?.units ?? null,
      previous_full_lei: prevFull === null ? null : leiOf(prevFull),
      delta_pct: rev.compare?.same_hour.delta_pct ?? null,
    },
    lessons: [],
  }
  facts.lessons = lessonsOf(facts)
  return facts
}

/** A figure of the report that can be missing. */
export type MissingFigure = 'first_action' | 'resolve' | 'median_answer' | 'topup' | 'basket' | 'best_place' | 'top_product' | 'peak'

/**
 * Why a figure of the report has no value, as the dictionary key of a few words (never a bare „n/a”): there was nothing to count (no issue, no decision,
 * no real answer, no payment, no sale) or the source does not send that figure.
 */
export function whyMissing(f: ReportFacts, what: MissingFigure): Key {
  switch (what) {
    case 'first_action':
      return f.issues.total === 0 ? 'pg.rep.na.noIssues' : 'pg.rep.na.noDecision'
    case 'resolve':
      return f.issues.total === 0 ? 'pg.rep.na.noIssues' : 'pg.rep.na.noneResolved'
    case 'median_answer':
      return 'pg.rep.na.noRealAnswer'
    case 'basket':
      return 'pg.rep.na.noPayments'
    case 'best_place':
    case 'top_product':
      return f.revenue.payments === 0 ? 'pg.rep.na.noPayments' : 'pg.rep.na.noSales'
    case 'topup':
    case 'peak':
      return 'pg.rep.na.notMeasured'
  }
}

/** What to do differently, each rule tied to the figure that triggers it. No lesson without a number behind it. Names of places stay as they are. */
export function lessonsOf(f: ReportFacts, lang: Lang = DEFAULT_LANG): string[] {
  const t = translator(lang)
  const n = (v: number): string => formatNumber(lang, Math.round(v))
  const out: string[] = []
  const worstQueue = [...f.attendance.days].filter((d) => d.longest_queue).sort((a, b) => (b.longest_queue?.people ?? 0) - (a.longest_queue?.people ?? 0))[0]?.longest_queue
  if (worstQueue && worstQueue.people >= 200) out.push(t('pg.rep.l.queue', { place: worstQueue.place, n: n(worstQueue.people), at: worstQueue.at }))
  const hot = [...f.attendance.days].filter((d) => d.peak_fill).sort((a, b) => (b.peak_fill?.pct ?? 0) - (a.peak_fill?.pct ?? 0))[0]?.peak_fill
  if (hot && hot.pct >= 85) out.push(t('pg.rep.l.fill', { place: hot.place, pct: hot.pct, at: hot.at }))
  if (f.issues.average_minutes_to_first_action !== null && f.issues.average_minutes_to_first_action >= 5) out.push(t('pg.rep.l.first', { n: n(f.issues.average_minutes_to_first_action) }))
  if (f.dispatch.no_answer > 0) out.push(t('pg.rep.l.noAnswer', { n: n(f.dispatch.no_answer) }))
  if (f.revenue.top_product && f.revenue.top_product_units) out.push(t('pg.rep.l.product', { product: tr(lang, f.revenue.top_product), n: n(f.revenue.top_product_units) }))
  if (f.revenue.best_place && f.revenue.best_place_lei !== null) out.push(t('pg.rep.l.place', { place: f.revenue.best_place, n: n(f.revenue.best_place_lei) }))
  return out.slice(0, 5)
}

/**
 * The summary from templates: the same facts in plain sentences. Always available, never wrong about a number, labelled „rezumat local”.
 * In English the lessons are written again in English from the same facts; day labels and issue kinds go through the glossary.
 */
export function templateReport(f: ReportFacts, lang: Lang = DEFAULT_LANG): string {
  const t = translator(lang)
  const n = (v: number): string => formatNumber(lang, Math.round(v))
  const sim = f.source === 'simulator' ? ` ${t('pg.rep.simulated')}` : ''
  const counted = f.attendance.days.filter((d) => d.state !== 'urmeaza')
  const title = lang === 'ro' ? f.title : t('pg.rep.title')
  const busiest = f.attendance.busiest_day ? t('pg.rep.t.busiest', { d: tr(lang, f.attendance.busiest_day) }) : ''
  const a = [t('pg.rep.t.a', { title, clock: f.clock, day: tr(lang, f.day), n: n(f.attendance.total_entered), days: n(counted.length), unit: t(counted.length === 1 ? 'pg.rep.t.day1' : 'pg.rep.t.dayN'), busiest })]
  const peak = [...counted].sort((x, y) => y.peak_inside - x.peak_inside)[0]
  if (peak) a.push(t('pg.rep.t.peak', { n: n(peak.peak_inside), at: peak.peak_inside_at }))
  const i = f.issues
  const b = [i.total === 0 ? t('pg.rep.t.noIssues') : t('pg.rep.t.issues', { n: n(i.total), unit: t(i.total === 1 ? 'pg.rep.t.issue1' : 'pg.rep.t.issueN'), r: n(i.resolved), o: n(i.open) })]
  if (i.average_minutes_to_first_action !== null) b.push(t('pg.rep.t.first', { n: n(i.average_minutes_to_first_action) }))
  if (f.dispatch.requests > 0) b.push(t('pg.rep.t.dispatch', { n: n(f.dispatch.requests), r: n(f.dispatch.answered_real), s: n(f.dispatch.simulated) }))
  const r = f.revenue
  const c = [t('pg.rep.t.spend', { lei: lang === 'ro' ? r.spend_lei_text : n(r.spend_lei), n: n(r.payments), basket: r.basket_lei !== null ? t('pg.rep.t.basket', { n: n(r.basket_lei) }) : '' })]
  if (r.best_place && r.best_place_lei !== null) c.push(t('pg.rep.t.best', { place: r.best_place, n: n(r.best_place_lei) }))
  c.push(t('pg.rep.t.tickets', { n: n(r.tickets_lei) }))
  const lessons = lang === 'ro' ? f.lessons : lessonsOf(f, lang)
  const d = lessons.length > 0 ? [t('pg.rep.t.lessons', { l: lessons.slice(0, 3).join(' ') })] : []
  return [a.join(' ') + sim, b.join(' '), c.join(' '), ...d].join('\n\n')
}
