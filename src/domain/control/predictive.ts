import type { Store } from '../store'
import { peopleOnGround } from '../structura/duty'
import { alleyDistance } from '../qm/alleys'
import { pickNearestFree } from '../qm/dispatch'
import { chainFor, procedureOf } from './chain'
import { deployedPosts, travelMs } from './deployments'
import { EFFECTS } from './effects'
import { accuracyOf, crossing, forecast as makeForecast, HORIZONS, type Accuracy, type Basis, type Forecast, type ForecastGround, type PlaceForecast } from './forecast'
import { THRESHOLDS } from './issues'
import { effectiveThresholds, fillAtStep, STEP_LABEL, densityText, densityAtFill } from '../siguranta/density'
import { STEPS } from '../siguranta/types'
import { festivalMinute } from './programme'
import { isAll, type Scope } from './scope'
import { suggestActions } from './suggest'
import { controlClock, controlState } from './state'
import { actsOfDay, groundOf } from './telemetry'
import { mayDecide } from './take'
import type { Action, ActionPeople, Issue, IssueKind, Telemetry } from './types'

/** The crowd management department: whose people a forecast alert proposes to send. */
const CROWD = 'dep-47'

/** The history the forecast looks at: the last 40 minutes of the view (the trend uses 20, the rest is margin). */
const HISTORY_MINUTES = 40

const MS = 60_000

/** The forecast of a view, from its history and the programme: the ground only gives static weights. */
export function forecastFor(store: Store, trace: readonly Telemetry[]): Forecast {
  const newest = trace[trace.length - 1]
  const from = Date.parse(newest.at) - HISTORY_MINUTES * MS
  const history = trace.filter((t) => Date.parse(t.at) >= from - 1)
  const g = groundOf(store, controlState(store).seed)
  const ground: ForecastGround = { sector_stage: {}, bar_sector: {} }
  g.sectors.forEach((s, i) => {
    ground.sector_stage[s.id] = Object.fromEntries(g.stages.map((st, k) => [st.id, g.stageToSector[k][i]]))
  })
  const feed = (points: typeof g.bars, weights: number[][]): void => {
    points.forEach((p, j) => {
      ground.bar_sector[p.id] = Object.fromEntries(g.sectors.map((s, i) => [s.id, weights[i][j]]))
    })
  }
  feed(g.bars, g.sectorToBar)
  feed(g.stands, g.sectorToStand)
  const ctl = new Date(newest.clock)
  return makeForecast({ history, acts: actsOfDay(store, ctl), minute: festivalMinute(ctl), ground })
}

/** A forecast cut to what a scope may see, and to what is worth drawing (bars only when they head under a third of their stock). Numbers rounded for the wire. */
export interface ForecastView {
  made_at: string
  estimate: true
  sectors: PlaceForecast[]
  gates: PlaceForecast[]
  bars: PlaceForecast[]
}

const r3 = (n: number): number => Math.round(n * 1000) / 1000
const r0 = (n: number): number => Math.round(n)
const roundPlace = (p: PlaceForecast, digits: 'fill' | 'count'): PlaceForecast => {
  const r = digits === 'fill' ? r3 : r0
  return { ...p, now: r(p.now), points: p.points.map((x) => ({ h: x.h, value: r(x.value), low: r(x.low), high: r(x.high) })) }
}

export function forecastView(fc: Forecast, scope: Scope): ForecastView {
  const mine = (id: string): boolean => isAll(scope) || scope.work_point_ids.has(id)
  const low = (p: PlaceForecast): boolean => Math.min(p.now, ...p.points.map((x) => x.value)) < 0.35
  return {
    made_at: fc.made_at,
    estimate: true,
    sectors: fc.sectors.filter((p) => mine(p.id)).map((p) => roundPlace(p, 'fill')),
    gates: fc.gates.filter((p) => mine(p.id)).map((p) => roundPlace(p, 'count')),
    bars: fc.bars.filter((p) => mine(p.id) && low(p)).map((p) => roundPlace(p, 'fill')),
  }
}

export interface PredictedPerson {
  post_id: string
  title: string
  holder: string
  from: string
  from_id: string
  walk_seconds: number
}

export interface PredictiveAlert {
  /** `urmeaza:<kind>:<place>`: never an issue's key, so it can never be counted among the real ones. */
  key: string
  kind: 'sector' | 'gate' | 'bar'
  work_point_id: string
  place: string
  /** Minutes until the threshold is crossed, by the central estimate. */
  eta_min: number
  /** ISO of that moment. */
  at: string
  headline: string
  /** What the number is expected to be then, with the band, in the unit of the kind (percent for a sector and a bar, people for a gate). */
  expected: number
  low: number
  high: number
  threshold: number
  unit: '%' | 'oameni'
  basis: Basis
  /** `ridicată` when even the low end of the band crosses, `medie` otherwise. */
  confidence: 'ridicată' | 'medie'
  action: { kind: Action['kind']; label: string; effect: string; minutes: number } | null
  nearest: PredictedPerson[]
  /** The session may take the recommendation (it is the one that decides for this place). */
  can_accept: boolean
}

interface Built {
  alert: PredictiveAlert
  issue: Issue
  action: Action | null
}

const KIND: Record<PredictiveAlert['kind'], IssueKind> = { sector: 'sector_aglomerat', gate: 'coada_poarta', bar: 'stoc_scazut' }

const pct = (n: number): number => Math.round(n * 100)
const nameOf = (store: Store, id: string): string => store.workPoints.get(id)?.display_name ?? id

/**
 * The alerts of „urmează”: a sector, a gate or a bar that the forecast takes over its threshold within the hour while it is under it now.
 * A separate kind from the real issues: never in `issues`, never counted in „Probleme deschise”. Each carries the action the issue of that
 * kind would suggest and the nearest free people (the QM dispatch rule, along the alleys).
 */
function build(store: Store, at: Date, scope: Scope, sessionPostId: string | null, trace: readonly Telemetry[], fc: Forecast): Built[] {
  const mine = (id: string): boolean => isAll(scope) || scope.work_point_ids.has(id)
  const t = trace[trace.length - 1]
  const ctl = controlClock(store, at)
  const distance = alleyDistance(store)
  const away = new Set(deployedPosts(store, at).keys())
  const free = peopleOnGround(store, ctl, { real_now: at })
    .filter((p) => isAll(scope) || scope.post_ids.has(p.post.id))
    .map((p) => ({ post_id: p.post.id, department_id: p.post.department_id, title: p.post.title, level: p.post.level, at_work_point_id: p.work_point_id }))

  const cases: { kind: PredictiveAlert['kind']; places: PlaceForecast[]; limit: number; dir: 'above' | 'below' }[] = [
    { kind: 'sector', places: fc.sectors, limit: THRESHOLDS.sector.s2, dir: 'above' },
    { kind: 'gate', places: fc.gates, limit: THRESHOLDS.gate_queue.s2, dir: 'above' },
    { kind: 'bar', places: fc.bars, limit: THRESHOLDS.stock.s2, dir: 'below' },
  ]
  const out: Built[] = []
  for (const c of cases) {
    for (const p of c.places) {
      if (!mine(p.id)) continue
      // a bar or a stand only matters while the gates are open: before the opening nothing is used
      if (c.kind === 'bar' && !t.open) continue
      // a sector is watched against the density steps: the next one it has not reached yet
      let limit = c.limit
      let stepName: string | null = null
      if (c.kind === 'sector') {
        const sec = t.sectors.find((x) => x.id === p.id)
        const th = effectiveThresholds(store)
        const next = sec ? STEPS.map((k) => ({ k, fill: fillAtStep(store, sec, k, th) })).find((x) => x.fill !== null && x.fill > p.now) : undefined
        if (next?.fill != null) {
          limit = next.fill
          stepName = STEP_LABEL[next.k]
        }
      }
      const hit = crossing(p, limit, c.dir)
      if (!hit) continue
      const eta = hit.minutes
      const place = nameOf(store, p.id)
      const issueKind = KIND[c.kind]
      const sev = 2 as const
      const chain = chainFor(store, issueKind, p.id, sev, at)
      const base = { key: `urmeaza:${c.kind}:${p.id}`, kind: issueKind, work_point_id: p.id, severity: sev, chain }
      const suggested = suggestActions(store, base, t, at)
      let action: Action | null = null
      let nearest: PredictedPerson[] = []
      if (c.kind === 'sector' || c.kind === 'gate') {
        const picked = pickNearestFree({ people: free, busy: away, target_id: p.id, count: EFFECTS.deployment.max_people, department_id: CROWD, distance })
        nearest = picked.chosen.map((s) => ({ post_id: s.post_id, title: s.title, holder: store.posts.get(s.post_id)?.holder ?? '', from: nameOf(store, s.at_work_point_id), from_id: s.at_work_point_id, walk_seconds: Math.ceil(travelMs(store, s.at_work_point_id, p.id) / 1000) }))
      }
      if (c.kind === 'sector') {
        const team = suggested.find((a) => a.kind === 'trimite_echipa')
        if (team && nearest.length > 0) {
          const people: ActionPeople[] = nearest.map((n) => ({ post_id: n.post_id, title: n.title, holder: n.holder, from_work_point_id: n.from_id }))
          action = { ...team, people, label: `Trimite ${people.length} oameni de la crowd management`, stay_behind: 0, warning: null }
        } else action = suggested.find((a) => a.kind !== 'trimite_echipa') ?? null
      } else action = suggested[0] ?? null

      const isFill = c.kind !== 'gate'
      const v = (n: number): number => (isFill ? pct(n) : Math.round(n))
      const lowCrosses = c.dir === 'above' ? hit.point.low >= limit : hit.point.high < limit
      const headline =
        c.kind === 'sector' ? `În aproximativ ${eta} min ${place} trece de ${pct(limit)}%${stepName ? ` (treapta „${stepName}”, ${densityText(densityAtFill(store, t.sectors.find((x) => x.id === p.id) ?? { id: p.id, capacity: 0 }, limit) ?? 0)}, estimat)` : ''}` : c.kind === 'gate' ? `În aproximativ ${eta} min coada la ${place} trece de ${c.limit} de oameni` : `În aproximativ ${eta} min stocul de la ${place} scade sub ${pct(c.limit)}%`
      const entitled = isAll(scope) || (sessionPostId !== null && mayDecide(store, { ...base, since: at.toISOString(), headline, suggested_actions: suggested, procedure_id: procedureOf(issueKind) }, sessionPostId))
      const issue: Issue = { ...base, since: at.toISOString(), headline, suggested_actions: suggested, procedure_id: procedureOf(issueKind) }
      out.push({
        issue,
        action,
        alert: {
          key: base.key,
          kind: c.kind,
          work_point_id: p.id,
          place,
          eta_min: eta,
          at: new Date(at.getTime() + eta * MS).toISOString(),
          headline,
          expected: v(hit.point.value),
          low: v(hit.point.low),
          high: v(hit.point.high),
          threshold: isFill ? pct(limit) : c.limit,
          unit: isFill ? '%' : 'oameni',
          basis: p.basis,
          confidence: lowCrosses ? 'ridicată' : 'medie',
          action: action ? { kind: action.kind, label: action.label, effect: action.effect, minutes: action.minutes } : null,
          nearest,
          can_accept: entitled && action !== null,
        },
      })
    }
  }
  return out.sort((a, b) => a.alert.eta_min - b.alert.eta_min || a.alert.key.localeCompare(b.alert.key)).slice(0, 6)
}

export const predictiveAlerts = (store: Store, at: Date, scope: Scope, sessionPostId: string | null, trace: readonly Telemetry[], fc: Forecast): PredictiveAlert[] => build(store, at, scope, sessionPostId, trace, fc).map((b) => b.alert)

/** The alert behind a key, with the issue it stands for and the action it recommends, for accepting it. Null when it is not there (any more) for this scope. */
export function alertFor(store: Store, at: Date, scope: Scope, sessionPostId: string | null, trace: readonly Telemetry[], key: string): { alert: PredictiveAlert; issue: Issue; action: Action } | null {
  const fc = forecastFor(store, trace)
  const found = build(store, at, scope, sessionPostId, trace, fc).find((b) => b.alert.key === key)
  return found && found.action ? { alert: found.alert, issue: found.issue, action: found.action } : null
}

/** „Cât de bună a fost prognoza”: the forecast made 30 minutes ago against what happened, for the sectors that held the most people then. */
export interface AccuracyView {
  made_at: string
  about_at: string
  minutes: 30
  rows: { id: string; place: string; forecast: number; low: number; high: number; actual: number; inside_band: boolean; basis: Basis }[]
  /** Mean absolute error over the rows, in points of fill. */
  mae_points: number
}

export function accuracyView(store: Store, trace: readonly Telemetry[], scope: Scope): AccuracyView | null {
  const newest = trace[trace.length - 1]
  const target = Date.parse(newest.at) - 30 * MS
  let idx = -1
  trace.forEach((t, i) => {
    if (Date.parse(t.at) <= target + 1000) idx = i
  })
  // the history of 30 minutes ago must have had at least ten minutes of its own
  if (idx < 5 || Date.parse(newest.at) - Date.parse(trace[idx].at) < 28 * MS) return null
  const past = trace.slice(0, idx + 1)
  const made = forecastFor(store, past)
  const mine = (id: string): boolean => isAll(scope) || scope.work_point_ids.has(id)
  const main = [...past[past.length - 1].sectors].filter((s) => mine(s.id)).sort((a, b) => b.people - a.people).slice(0, 4).map((s) => s.id)
  if (main.length === 0) return null
  const real = Date.parse(newest.at) - Date.parse(trace[idx].at)
  // the closest horizon to the real gap is 30; the steps are two minutes, so the gap is within a step of it
  const acc: Accuracy = accuracyOf(made, newest, HORIZONS[1], main)
  void real
  return {
    made_at: acc.made_at,
    about_at: acc.about_at,
    minutes: 30,
    rows: acc.rows.map((r) => ({ id: r.id, place: nameOf(store, r.id), forecast: r3(r.forecast), low: r3(r.low), high: r3(r.high), actual: r3(r.actual), inside_band: r.inside_band, basis: r.basis })),
    mae_points: Math.round(acc.mae * 1000) / 10,
  }
}
