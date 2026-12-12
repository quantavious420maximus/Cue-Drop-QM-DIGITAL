import { operationalJournal } from '../journal'
import { dayBounds } from '../control/cursor'
import { issueSpans } from '../control/day'
import { clockText } from '../control/curves'
import { forecastFor, forecastView, predictiveAlerts } from '../control/predictive'
import { dataSourceOf } from '../ingest/config'
import { festivalMinute } from '../control/programme'
import { isAll } from '../control/scope'
import { controlClock } from '../control/state'
import { simulatedTrace, telemetryAt } from '../control/telemetry'
import { issuesAt } from '../control/issues'
import { scopeIssues } from '../control/scope'
import type { Telemetry } from '../control/types'
import { isFinanceIssue } from '../financiar/issues'
import { normalize } from './resolve'
import { tr as trControl } from '../../lib/i18n/glossary-control'
import type { QmContext } from './context'
import type { ToolResult } from './types'

const MIN = 60_000
const pct = (n: number): number => Math.round(n * 100)
const fail = (error: string, extra: Partial<ToolResult> = {}): ToolResult => ({ ok: false, data: {}, error, ...extra })

/** What the tools of time may say about the day: the festival day runs from 12:00 to 06:00. */
export const DAY_SAYING = 'Ziua de festival merge de la 12:00 la 06:00.'
const DAY_SAYING_EN = 'The festival day runs from 12:00 to 06:00.'
/** The sentence in the language of the turn. */
const L = (ctx: QmContext, ro: string, en: string): string => (ctx.lang === 'en' ? en : ro)

/**
 * An hour as a person says it („23:00”, „ora 21”, „la 20:30”, „1:20”, „-30”, „+45” minutes from now) as a real instant on the festival day the
 * clock is in. Hours after midnight (before 06:00) belong to the same festival day.
 */
export function instantOfSaid(ctx: QmContext, said: unknown): { at: Date } | { error: string } {
  const text = typeof said === 'string' ? normalize(said) : ''
  if (text === '') return { error: L(ctx, 'Nu mi-ai spus la ce oră te referi.', 'You did not tell me which hour you mean.') }
  const rel = typeof said === 'string' ? said.trim().match(/^([+-])\s*(\d{1,3})$/) : null
  if (rel) return { at: new Date(ctx.real_now.getTime() + Number(`${rel[1]}${rel[2]}`) * MIN) }
  if (/^(acum|prezent|prezentul|now|present)$/.test(text)) return { at: ctx.real_now }
  const m = text.match(/(?:^|\b)(\d{1,2})(?: (\d{2}))?(?:\b|$)/)
  if (!m) return { error: L(ctx, 'Nu am înțeles ora. Spune-mi, de exemplu, 23:00.', 'I did not understand the hour. Tell me, for example, 23:00.') }
  const h = Number(m[1])
  const mm = m[2] ? Number(m[2]) : 0
  if (h > 23 || mm > 59) return { error: L(ctx, 'Nu am înțeles ora. Spune-mi, de exemplu, 23:00.', 'I did not understand the hour. Tell me, for example, 23:00.') }
  let minute = h * 60 + mm
  if (minute < 6 * 60) minute += 24 * 60
  if (minute < 12 * 60) return { error: L(ctx, `La ${clockText(h * 60 + mm)} festivalul nu e deschis. ${DAY_SAYING}`, `At ${clockText(h * 60 + mm)} the festival is not open. ${DAY_SAYING_EN}`) }
  const b = dayBounds(ctx.store, ctx.real_now)
  const at = new Date(b.start.getTime() + (minute - 12 * 60) * MIN)
  if (at.getTime() >= b.end.getTime()) return { error: L(ctx, `Ora e după sfârșitul zilei. ${DAY_SAYING}`, `That hour is after the end of the day. ${DAY_SAYING_EN}`) }
  return { at }
}

const clockAt = (ctx: QmContext, at: Date): string => clockText(Math.round(festivalMinute(controlClock(ctx.store, at))))

/** With the live source nothing is ahead of now, and the past reaches as far back as the view's history. */
function liveLimit(ctx: QmContext, at: Date): string | null {
  if (dataSourceOf(ctx.store) !== 'live') return null
  if (at.getTime() > ctx.real_now.getTime() + 20_000) return L(ctx, 'Sursa e Live: nu există date despre viitor. Pot spune ce prevede prognoza pentru ora următoare.', 'The source is Live: there is no data about the future. I can tell you what the forecast expects for the next hour.')
  return null
}

/** The telemetry at an instant: the simulation answers for any instant; Live only for the last two hours the view already holds. */
function telemetryFor(ctx: QmContext, at: Date): Telemetry | null {
  if (dataSourceOf(ctx.store) !== 'live') return telemetryAt(ctx.store, at)
  const near = ctx.trace().reduce<Telemetry | null>((best, t) => (!best || Math.abs(Date.parse(t.at) - at.getTime()) < Math.abs(Date.parse(best.at) - at.getTime()) ? t : best), null)
  return near && Math.abs(Date.parse(near.at) - at.getTime()) <= 3 * MIN ? near : null
}

const relation = (ctx: QmContext, at: Date): 'acum' | 'trecut' | 'viitor' => (Math.abs(at.getTime() - ctx.real_now.getTime()) <= 20_000 ? 'acum' : at.getTime() < ctx.real_now.getTime() ? 'trecut' : 'viitor')

const sourceInfo = (t: Telemetry): { source: string } => ({ source: t.data?.source ?? 'simulator' })

/** What the festival looked like at an instant, for the scope of the session. */
function stateData(ctx: QmContext, at: Date, t: Telemetry): Record<string, unknown> {
  const mine = (id: string): boolean => isAll(ctx.scope) || ctx.scope.work_point_ids.has(id)
  const hottest = [...t.sectors].filter((s) => isAll(ctx.scope) || mine(s.id)).sort((a, b) => b.fill - a.fill)[0]
  const gate = [...t.gates].filter((g) => mine(g.id) || isAll(ctx.scope)).sort((a, b) => b.queue - a.queue)[0]
  const open = scopeIssues(ctx.store, ctx.scope, issuesAt(ctx.store, at, [t])).visible.filter((i) => !isFinanceIssue(i.kind))
  return {
    time: clockAt(ctx, at),
    relation: relation(ctx, at),
    entered: t.totals.entered,
    inside: t.totals.inside,
    hottest: hottest ? { place: ctx.store.workPoints.get(hottest.id)?.display_name ?? hottest.id, fill_pct: pct(hottest.fill) } : null,
    longest_queue: gate && gate.queue > 0 ? { place: ctx.store.workPoints.get(gate.id)?.display_name ?? gate.id, people: gate.queue } : null,
    open_issues: open.length,
    ...sourceInfo(t),
  }
}

export function stateAt(ctx: QmContext, input: Record<string, unknown>): ToolResult {
  const when = instantOfSaid(ctx, input.time)
  if ('error' in when) return fail(when.error)
  const limit = liveLimit(ctx, when.at)
  if (limit) return fail(limit)
  const t = telemetryFor(ctx, when.at)
  if (!t) return fail(L(ctx, 'Nu am date despre ora aceea la îndemână. În Live păstrez ultimele două ore; mută cursorul pe hartă pentru mai devreme.', 'I have no data for that hour at hand. In Live I keep the last two hours; move the cursor on the map for earlier.'))
  return { ok: true, data: stateData(ctx, when.at, t) }
}

/** Moves the time cursor (a UI effect, like the map focus) and says how it was then. */
export function goToTime(ctx: QmContext, input: Record<string, unknown>): ToolResult {
  const when = instantOfSaid(ctx, input.time)
  if ('error' in when) return fail(when.error)
  const limit = liveLimit(ctx, when.at)
  if (limit) return fail(limit)
  if (relation(ctx, when.at) === 'acum') return { ok: true, data: { back: true, time: clockAt(ctx, ctx.real_now) }, cursor: { at: null } }
  const t = dataSourceOf(ctx.store) === 'live' ? telemetryFor(ctx, when.at) : telemetryAt(ctx.store, when.at)
  // in Live a moment older than the history held here still moves the cursor: the screen reads it from the stored aggregates
  return { ok: true, data: t ? { moved: true, ...stateData(ctx, when.at, t) } : { moved: true, time: clockAt(ctx, when.at), relation: relation(ctx, when.at), source: 'live', no_numbers: true }, cursor: { at: when.at.toISOString() } }
}

export function backToNow(ctx: QmContext): ToolResult {
  return { ok: true, data: { back: true, time: clockAt(ctx, ctx.real_now) }, cursor: { at: null } }
}

/** The forecast, for the session's scope: the places that cross a threshold within the hour, or one place's three horizons. */
export function forecastOf(ctx: QmContext, input: Record<string, unknown>, place: { id: string; name: string } | null): ToolResult {
  const trace = ctx.trace()
  const fc = forecastFor(ctx.store, trace)
  const view = forecastView(fc, ctx.scope)
  const base = { estimate: true, horizons_minutes: [15, 30, 60], basis_note: 'estimare din tendință și program', source: trace[trace.length - 1].data?.source ?? 'simulator', at: clockAt(ctx, ctx.now) }
  if (place) {
    const found = [...view.sectors, ...view.gates, ...fc.bars].find((p) => p.id === place.id && (isAll(ctx.scope) || ctx.scope.work_point_ids.has(p.id)))
    if (!found) return fail(L(ctx, `Nu am prognoză pentru ${place.name}: o fac pentru sectoare, porți, baruri și standuri din partea ta.`, `I have no forecast for ${place.name}: I make one for the sectors, gates, bars and stands in your part.`))
    const gate = view.gates.some((g) => g.id === found.id)
    const v = (n: number): number => (gate ? Math.round(n) : pct(n))
    return {
      ok: true,
      data: { ...base, place: place.name, place_id: place.id, unit: gate ? 'oameni' : '%', now: v(found.now), basis: found.basis, points: found.points.map((p) => ({ minutes: p.h, value: v(p.value), low: v(p.low), high: v(p.high) })) },
      focus: { id: place.id },
    }
  }
  const alerts = predictiveAlerts(ctx.store, ctx.now, ctx.scope, ctx.actor_post_id, trace, fc)
  const hottest = [...view.sectors].sort((a, b) => Math.max(...b.points.map((p) => p.value)) - Math.max(...a.points.map((p) => p.value)))[0]
  return {
    ok: true,
    data: {
      ...base,
      alerts: alerts.slice(0, 3).map((a) => ({ kind: a.kind, place: a.place, place_id: a.work_point_id, in_minutes: a.eta_min, headline: ctx.lang === 'en' ? trControl('en', a.headline) : a.headline, expected: a.expected, unit: a.unit, threshold: a.threshold, confidence: a.confidence })),
      alerts_total: alerts.length,
      hottest_next: hottest ? { place: ctx.store.workPoints.get(hottest.id)?.display_name ?? hottest.id, now_pct: pct(hottest.now), in30_pct: pct(hottest.points[1].value), in60_pct: pct(hottest.points[2].value) } : null,
    },
    focus: alerts[0] ? { id: alerts[0].work_point_id } : undefined,
  }
}

/** What happened at a place between two hours: the numbers of the day there, the issues and the decisions of the interval. */
export function placeHistory(ctx: QmContext, input: Record<string, unknown>, place: { id: string; name: string }): ToolResult {
  const a = instantOfSaid(ctx, input.from)
  const b = instantOfSaid(ctx, input.to)
  if ('error' in a) return fail(a.error)
  if ('error' in b) return fail(b.error)
  let from = a.at
  let to = b.at
  if (to.getTime() < from.getTime()) [from, to] = [to, from]
  if (to.getTime() - from.getTime() < 4 * MIN) to = new Date(from.getTime() + 60 * MIN)
  if (to.getTime() > ctx.real_now.getTime() + 20_000) {
    if (dataSourceOf(ctx.store) === 'live') return fail(L(ctx, 'Sursa e Live: nu există date despre ce urmează. Pot spune ce prevede prognoza.', 'The source is Live: there is no data about what comes next. I can tell you what the forecast expects.'))
    to = to.getTime() > ctx.real_now.getTime() ? to : ctx.real_now
  }
  const steps =
    dataSourceOf(ctx.store) === 'live'
      ? ctx.trace().filter((t) => Date.parse(t.at) >= from.getTime() - MIN && Date.parse(t.at) <= to.getTime() + MIN)
      : simulatedTrace(ctx.store, to, Math.round((to.getTime() - from.getTime()) / MIN) + 2).filter((t) => Date.parse(t.at) >= from.getTime() - MIN)
  if (steps.length === 0) return fail(L(ctx, 'Nu am date despre intervalul acela. În Live păstrez ultimele două ore.', 'I have no data for that interval. In Live I keep the last two hours.'))
  const hh = (iso: string): string => clockAt(ctx, new Date(iso))
  const peak = <T>(rows: { at: string; v: number; row: T }[], pickMax = true): { at: string; v: number; row: T } => rows.reduce((best, r) => ((pickMax ? r.v > best.v : r.v < best.v) ? r : best), rows[0])
  const data: Record<string, unknown> = { place: place.name, place_id: place.id, from: clockAt(ctx, from), to: clockAt(ctx, to), source: steps[0].data?.source ?? 'simulator' }
  const sector = steps.map((t) => ({ at: t.at, row: t.sectors.find((s) => s.id === place.id) })).filter((x) => x.row)
  const gate = steps.map((t) => ({ at: t.at, row: t.gates.find((g) => g.id === place.id) })).filter((x) => x.row)
  const stage = steps.map((t) => ({ at: t.at, row: t.stages.find((s) => s.id === place.id) })).filter((x) => x.row)
  const stock = steps.map((t) => ({ at: t.at, row: [...t.bars, ...t.stands].find((s) => s.id === place.id) })).filter((x) => x.row)
  if (sector.length) {
    const hi = peak(sector.map((x) => ({ at: x.at, v: x.row!.fill, row: x.row! })))
    data.kind = 'sector'
    data.peak_fill_pct = pct(hi.v)
    data.peak_at = hh(hi.at)
    data.peak_people = hi.row.people
    data.lowest_fill_pct = pct(peak(sector.map((x) => ({ at: x.at, v: x.row!.fill, row: x.row! })), false).v)
  } else if (gate.length) {
    const first = gate[0].row!
    const last = gate[gate.length - 1].row!
    const q = peak(gate.map((x) => ({ at: x.at, v: x.row!.queue, row: x.row! })))
    data.kind = 'poarta'
    data.entered_in_interval = Math.max(0, last.entered_total - first.entered_total)
    data.peak_queue = q.v
    data.peak_queue_at = hh(q.at)
    data.peak_per_minute = Math.max(...gate.map((x) => x.row!.per_minute))
  } else if (stage.length) {
    const hi = peak(stage.map((x) => ({ at: x.at, v: x.row!.audience, row: x.row! })))
    data.kind = 'scena'
    data.peak_audience = hi.v
    data.peak_at = hh(hi.at)
    data.acts = [...new Set(stage.map((x) => x.row!.act).filter((n): n is string => n !== null))].slice(0, 4)
  } else if (stock.length) {
    data.kind = 'stoc'
    data.start_pct = pct(stock[0].row!.stock)
    data.end_pct = pct(stock[stock.length - 1].row!.stock)
  } else return fail(L(ctx, `Nu am cifre pentru ${place.name} în intervalul acela.`, `I have no figures for ${place.name} in that interval.`))
  // the issues and the decisions of the interval, only the ones the session may see
  const spans = issueSpans(ctx.store, ctx.real_now, ctx.scope).filter((s) => s.work_point_id === place.id && Date.parse(s.start) <= to.getTime() && (s.end === null || Date.parse(s.end) >= from.getTime()))
  data.issues = spans.slice(0, 3).map((s) => ({ kind: s.kind, started: hh(s.start), ended: s.end ? hh(s.end) : null }))
  const decisions = operationalJournal(ctx.store)
    .filter((e) => e.type === 'control.action_taken' && Date.parse(e.at) >= from.getTime() && Date.parse(e.at) <= to.getTime() && Array.isArray(e.data.work_point_ids) && (e.data.work_point_ids as string[]).includes(place.id) && (isAll(ctx.scope) || (typeof e.actor === 'string' && ctx.scope.post_ids.has(e.actor))))
  data.decisions = decisions.slice(0, 3).map((e) => ({ at: hh(e.at), label: String(e.data.label ?? 'Decizie').slice(0, 80) }))
  return { ok: true, data, focus: { id: place.id } }
}
