import { operationalJournal } from '../journal'
import type { Store } from '../store'
import { onDuty } from '../structura/duty'
import { tr } from '../../lib/i18n/glossary-control'
import type { Lang } from '../../lib/i18n/lang'
import { clockText } from './curves'
import { issueSpans } from './day'
import { forecastFor, forecastView, predictiveAlerts } from './predictive'
import { festivalMinute } from './programme'
import { isAll, scopeIssues, type Scope } from './scope'
import { issuesAt } from './issues'
import { isFinanceIssue } from '../financiar/issues'
import { controlClock } from './state'
import { telemetryTrace } from './telemetry'

const MIN = 60_000
/** The brief looks this many hours back: it is the history the view holds. */
export const BRIEF_HOURS = 2

const pct = (n: number): number => Math.round(n * 100)

/**
 * Everything the shift brief says, as plain facts for one session's scope: what happened in the last hours, what is open, what the forecast
 * expects, who is on shift next. It is the only thing the text (Claude's or the local template's) may draw its numbers from: a number in the
 * text that is not here is a number that was made up, and the text is thrown away.
 */
export interface BriefFacts {
  scope: string
  /** `HH:MM` of the demo clock, and how far back the brief looks. */
  clock: string
  hours: number
  source: 'simulator' | 'live' | 'mixed'
  happened: {
    inside: number
    entered: number
    hottest: { place: string; fill_pct: number; at: string } | null
    longest_queue: { place: string; people: number; at: string } | null
    issues: { place: string; kind: string; started: string; ended: string | null }[]
    issues_total: number
    decisions: { at: string; label: string }[]
    decisions_total: number
  }
  open: { total: number; items: { place: string; severity: string; minutes: number; headline: string }[]; finance_total: number }
  forecast: { horizons_minutes: [30, 60]; alerts: { headline: string; in_minutes: number; expected: number; unit: string; confidence: string }[]; hottest: { place: string; now_pct: number; in30_pct: number; in60_pct: number } | null }
  next_shift: { window_hours: 2; starting_in_hour: number; starting_in_two_hours: number; ending_in_two_hours: number; by_department: { name: string; count: number }[] }
}

const SEV = ['', 'de urmărit', 'importantă', 'urgentă']
const KIND: Record<string, string> = {
  sector_aglomerat: 'sector aglomerat',
  coada_poarta: 'coadă la poartă',
  stoc_scazut: 'stoc scăzut',
  bloc_sanitar: 'bloc sanitar indisponibil',
  intarziere_artist: 'artist întârziat',
  coada_inainte_de_scena: 'coadă înainte de scenă',
  sector_final_noapte: 'sector la final de noapte',
  fluxuri_incrucisate: 'fluxuri care se încrucișează',
  factura_restanta: 'factură restantă',
  buget_depasit: 'buget depășit',
}

export function briefFacts(store: Store, now: Date, scope: Scope): BriefFacts {
  const trace = telemetryTrace(store, now)
  const t = trace[trace.length - 1]
  const ctl = controlClock(store, now)
  const hh = (iso: string): string => clockText(Math.round(festivalMinute(controlClock(store, new Date(iso)))))
  const name = (id: string): string => store.workPoints.get(id)?.display_name ?? id
  const mine = (id: string): boolean => isAll(scope) || scope.work_point_ids.has(id)
  const from = now.getTime() - BRIEF_HOURS * 60 * MIN
  const recent = trace.filter((x) => Date.parse(x.at) >= from)

  let hottest: BriefFacts['happened']['hottest'] = null
  let queue: BriefFacts['happened']['longest_queue'] = null
  for (const step of recent) {
    for (const s of step.sectors) if (mine(s.id) && (!hottest || s.fill * 100 > hottest.fill_pct)) hottest = { place: name(s.id), fill_pct: pct(s.fill), at: hh(step.at) }
    for (const g of step.gates) if (mine(g.id) && g.queue > 0 && (!queue || g.queue > queue.people)) queue = { place: name(g.id), people: g.queue, at: hh(step.at) }
  }

  const spans = issueSpans(store, now, scope).filter((s) => !isFinanceIssue(s.kind) && (s.end === null || Date.parse(s.end) >= from))
  const decisions = operationalJournal(store)
    .filter((e) => e.type === 'control.action_taken' && Date.parse(e.at) >= from && Date.parse(e.at) <= now.getTime() && Array.isArray(e.data.work_point_ids) && (isAll(scope) || (typeof e.actor === 'string' && scope.post_ids.has(e.actor))))

  const { visible } = scopeIssues(store, scope, issuesAt(store, now, trace))
  const operational = visible.filter((i) => !isFinanceIssue(i.kind))

  const fc = forecastFor(store, trace)
  const view = forecastView(fc, scope)
  const alerts = predictiveAlerts(store, now, scope, null, trace, fc)
  const peak = [...view.sectors].sort((a, b) => Math.max(...b.points.map((p) => p.value)) - Math.max(...a.points.map((p) => p.value)))[0]

  const inScope = (id: string): boolean => isAll(scope) || scope.post_ids.has(id)
  const dutyNow = new Set(onDuty(store, ctl).map((p) => p.id))
  const hour = onDuty(store, new Date(ctl.getTime() + 60 * MIN)).filter((p) => inScope(p.id))
  const two = onDuty(store, new Date(ctl.getTime() + 120 * MIN)).filter((p) => inScope(p.id))
  const starting = two.filter((p) => !dutyNow.has(p.id))
  const byDep = new Map<string, number>()
  for (const p of starting) {
    const d = store.departments.get(p.department_id ?? '')?.name ?? store.directions.get(p.direction_id)?.name ?? 'fără departament'
    byDep.set(d, (byDep.get(d) ?? 0) + 1)
  }
  const stillTwo = new Set(two.map((p) => p.id))

  return {
    scope: scope.label,
    clock: clockText(Math.round(festivalMinute(ctl))),
    hours: BRIEF_HOURS,
    source: t.data?.source ?? 'simulator',
    happened: {
      inside: t.totals.inside,
      entered: t.totals.entered,
      hottest,
      longest_queue: queue,
      issues: spans.slice(-4).map((s) => ({ place: name(s.work_point_id), kind: KIND[s.kind] ?? s.kind, started: hh(s.start), ended: s.end ? hh(s.end) : null })),
      issues_total: spans.length,
      decisions: decisions.slice(-3).map((e) => ({ at: hh(e.at), label: String(e.data.label ?? 'Decizie').slice(0, 90) })),
      decisions_total: decisions.length,
    },
    open: {
      total: operational.length,
      items: operational.slice(0, 5).map((i) => ({ place: name(i.work_point_id), severity: SEV[i.severity], minutes: Math.max(0, Math.round((now.getTime() - Date.parse(i.since)) / MIN)), headline: i.headline.slice(0, 140) })),
      finance_total: visible.length - operational.length,
    },
    forecast: {
      horizons_minutes: [30, 60],
      alerts: alerts.slice(0, 4).map((a) => ({ headline: a.headline, in_minutes: a.eta_min, expected: a.expected, unit: a.unit, confidence: a.confidence })),
      hottest: peak ? { place: name(peak.id), now_pct: pct(peak.now), in30_pct: pct(peak.points[1].value), in60_pct: pct(peak.points[2].value) } : null,
    },
    next_shift: {
      window_hours: 2,
      starting_in_hour: hour.filter((p) => !dutyNow.has(p.id)).length,
      starting_in_two_hours: starting.length,
      ending_in_two_hours: [...dutyNow].filter((id) => inScope(id) && !stillTwo.has(id)).length,
      by_department: [...byDep.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 4).map(([n, count]) => ({ name: n, count })),
    },
  }
}

const num = (n: number): string => new Intl.NumberFormat('ro-RO').format(n)
const many = (n: number, one: string, more: string): string => `${num(n)} ${n === 1 ? one : more}`

/** The brief from templates: the same facts, in plain sentences. Always available, never wrong about a number, labelled „rezumat local”. */
function templateBriefRo(f: BriefFacts): string {
  const h = f.happened
  const sim = f.source === 'simulator' ? ' Cifrele sunt simulate.' : ''
  const a: string[] = [`Ce a fost în ultimele ${f.hours} ore (până la ${f.clock}), pentru ${f.scope}: sunt ${num(h.inside)} de oameni în incintă, au intrat ${num(h.entered)}.`]
  if (h.hottest) a.push(`Cea mai plină zonă a fost ${h.hottest.place}, ${h.hottest.fill_pct}% la ${h.hottest.at}.`)
  if (h.longest_queue) a.push(`Cea mai lungă coadă: ${many(h.longest_queue.people, 'om', 'oameni')} la ${h.longest_queue.place}, la ${h.longest_queue.at}.`)
  if (h.issues_total > 0) a.push(`${many(h.issues_total, 'problemă', 'probleme')} în interval, de exemplu ${h.issues[h.issues.length - 1].place} din ${h.issues[h.issues.length - 1].started}${h.issues[h.issues.length - 1].ended ? ` până la ${h.issues[h.issues.length - 1].ended}` : ', încă deschisă'}.`)
  else a.push('Nicio problemă în interval.')
  if (h.decisions_total > 0) a.push(`${many(h.decisions_total, 'decizie luată', 'decizii luate')}, ultima la ${h.decisions[h.decisions.length - 1].at}.`)
  const o = f.open
  const b: string[] = [o.total === 0 ? 'Acum nu e nimic operațional deschis.' : `Acum ${o.total === 1 ? 'e o problemă deschisă' : `sunt ${num(o.total)} probleme deschise`}: ${o.items.slice(0, 3).map((i) => `${i.place}, ${i.severity}, de ${num(i.minutes)} min`).join('; ')}.`]
  if (o.finance_total > 0) b.push(`La conturi sunt ${many(o.finance_total, 'problemă', 'probleme')}.`)
  const p = f.forecast
  const c: string[] = []
  if (p.alerts.length > 0) c.push(`Ce urmează (estimare): ${p.alerts.map((x) => `${x.headline.charAt(0).toLowerCase()}${x.headline.slice(1)}, încredere ${x.confidence}`).join('; ')}.`)
  else c.push('Nu prevăd nicio problemă în ora următoare (estimare).')
  if (p.hottest) c.push(`Cel mai plin sector, ${p.hottest.place}: acum ${p.hottest.now_pct}%, în 30 de minute ${p.hottest.in30_pct}%, în 60 de minute ${p.hottest.in60_pct}% (estimare).`)
  const n = f.next_shift
  const d: string[] = [n.starting_in_two_hours === 0 ? 'Nu intră nimeni nou de tură în următoarele 2 ore.' : `Intră de tură în următoarele 2 ore: ${num(n.starting_in_two_hours)} de oameni${n.by_department.length ? `, mai ales ${n.by_department.map((x) => `${x.name} (${x.count})`).join(', ')}` : ''}.`]
  if (n.ending_in_two_hours > 0) d.push(`Pleacă din tură: ${num(n.ending_in_two_hours)}.`)
  return [a.join(' ') + sim, b.join(' '), c.join(' '), d.join(' ')].join('\n\n')
}

const EN_SEV: Record<string, string> = { 'de urmărit': 'to watch', importantă: 'important', urgentă: 'urgent' }
const EN_CONF: Record<string, string> = { mare: 'high', medie: 'medium', mică: 'low', scăzută: 'low', ridicată: 'high' }
const numEn = (n: number): string => new Intl.NumberFormat('en-GB').format(n)
const manyEn = (n: number, one: string, more: string): string => `${numEn(n)} ${n === 1 ? one : more}`

/** The same brief in English, from the same facts. Names of places and posts stay as the plan writes them; what the glossary knows is translated. */
function templateBriefEn(f: BriefFacts): string {
  const h = f.happened
  const sim = f.source === 'simulator' ? ' The figures are simulated.' : ''
  const a: string[] = [`What happened in the last ${f.hours} hours (up to ${f.clock}), for ${/^whole/.test(tr('en', f.scope)) ? 'the ' : ''}${tr('en', f.scope)}: there are ${numEn(h.inside)} people on site, ${numEn(h.entered)} have come in.`]
  if (h.hottest) a.push(`The fullest zone was ${h.hottest.place}, ${h.hottest.fill_pct}% at ${h.hottest.at}.`)
  if (h.longest_queue) a.push(`The longest queue: ${manyEn(h.longest_queue.people, 'person', 'people')} at ${h.longest_queue.place}, at ${h.longest_queue.at}.`)
  const last = h.issues[h.issues.length - 1]
  if (h.issues_total > 0) a.push(`${manyEn(h.issues_total, 'problem', 'problems')} in the period, for example ${last.place} from ${last.started}${last.ended ? ` to ${last.ended}` : ', still open'}.`)
  else a.push('No problem in the period.')
  if (h.decisions_total > 0) a.push(`${manyEn(h.decisions_total, 'decision taken', 'decisions taken')}, the last at ${h.decisions[h.decisions.length - 1].at}.`)
  const o = f.open
  const b: string[] = [o.total === 0 ? 'Nothing operational is open right now.' : `Right now ${o.total === 1 ? 'one problem is open' : `${numEn(o.total)} problems are open`}: ${o.items.slice(0, 3).map((i) => `${i.place}, ${EN_SEV[i.severity] ?? i.severity}, for ${numEn(i.minutes)} min`).join('; ')}.`]
  if (o.finance_total > 0) b.push(`In the accounts there ${o.finance_total === 1 ? 'is' : 'are'} ${manyEn(o.finance_total, 'problem', 'problems')}.`)
  const p = f.forecast
  const c: string[] = []
  if (p.alerts.length > 0) c.push(`What is coming (estimate): ${p.alerts.map((x) => `${tr('en', x.headline).replace(/^./, (ch) => ch.toLowerCase())}, confidence ${EN_CONF[x.confidence] ?? x.confidence}`).join('; ')}.`)
  else c.push('I expect no problem in the next hour (estimate).')
  if (p.hottest) c.push(`The fullest sector, ${p.hottest.place}: ${p.hottest.now_pct}% now, ${p.hottest.in30_pct}% in 30 minutes, ${p.hottest.in60_pct}% in 60 minutes (estimate).`)
  const n = f.next_shift
  const d: string[] = [n.starting_in_two_hours === 0 ? 'Nobody new starts a shift in the next 2 hours.' : `Starting a shift in the next 2 hours: ${numEn(n.starting_in_two_hours)} people${n.by_department.length ? `, mostly ${n.by_department.map((x) => `${tr('en', x.name)} (${x.count})`).join(', ')}` : ''}.`]
  if (n.ending_in_two_hours > 0) d.push(`Leaving their shift: ${numEn(n.ending_in_two_hours)}.`)
  return [a.join(' ') + sim, b.join(' '), c.join(' '), d.join(' ')].join('\n\n')
}

/** The brief from templates: the same facts, in plain sentences, in the session's language. Always available, never wrong about a number. */
export function templateBrief(f: BriefFacts, lang: Lang = 'ro'): string {
  return lang === 'en' ? templateBriefEn(f) : templateBriefRo(f)
}
