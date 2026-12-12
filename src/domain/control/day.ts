import { operationalJournal } from '../journal'
import type { Store } from '../store'
import { dataSourceOf } from '../ingest/config'
import { sinceOf, issuesAt } from './issues'
import { dayBounds } from './cursor'
import { festivalMinute } from './programme'
import { isAll, scopeIssues, type Scope } from './scope'
import { controlClock, controlState } from './state'
import { actsOfDay, simulatedTrace, telemetryTrace } from './telemetry'
import { travelMs } from './deployments'
import type { IssueKind, Result } from './types'
import { terenState } from '../teren/state'

const MIN = 60_000

/** Minutes between two frames of the day sent to the browser. The telemetry's own steps are two minutes; every other one is sent. */
export const FRAME_MINUTES = 4

/**
 * The festival day in one answer, so the timeline can be dragged without asking for anything: for every few minutes the numbers the map and
 * the top bar draw (columns, not objects, so the whole day is a few tens of kilobytes). The browser interpolates between frames while a
 * finger is down and asks for the full view of the instant it stops at.
 *
 * It is the telemetry function itself, run once over the day (simulation only): there is no second model. With the live source there is no
 * future and the past is read from stored aggregates one instant at a time, so `frames` is null and the screen asks per instant.
 */
export interface DayFrames {
  /** Real instants, ms since the epoch, of each frame. */
  t: number[]
  sector_ids: string[]
  gate_ids: string[]
  stage_ids: string[]
  entered: number[]
  left: number[]
  inside: number[]
  /** Per frame, per sector, fill (0 to 1) and people. */
  fill: number[][]
  people: number[][]
  /** Per frame, per gate, queue and per minute. */
  queue: number[][]
  per_minute: number[][]
  /** Per frame, per stage, the audience. */
  audience: number[][]
}

export interface DaySet {
  stage_id: string
  stage: string
  artist: string
  /** Minutes from the start of the cursor's range (12:00). */
  from: number
  to: number
}

export interface DayIssue {
  key: string
  kind: IssueKind
  work_point_id: string
  place: string
  severity: 1 | 2 | 3
  /** ISO. */
  start: string
  /** ISO, null while it is still open. */
  end: string | null
  /** Somebody acted on it. */
  acted: boolean
}

export interface DayView {
  start: string
  end: string
  now: string
  source: 'simulator' | 'live'
  frames: DayFrames | null
  sets: DaySet[]
  issues: DayIssue[]
  /** The announcements to participants sent so far: markers on the timeline (the whole scope only). */
  announcements: { id: string; title: string; severity: 'info' | 'atentie' | 'urgent'; at: string; until: string; target: string }[]
}

const r3 = (n: number): number => Math.round(n * 1000) / 1000

/** The frames of the whole festival day (simulation). The ids are cut to the session's scope: a department sees its own sectors, gates and stages. */
export function dayFrames(store: Store, now: Date, scope: Scope): DayFrames {
  const b = dayBounds(store, now)
  const trace = simulatedTrace(store, new Date(b.end.getTime() - MIN), 24 * 60)
  const mine = (id: string): boolean => isAll(scope) || scope.work_point_ids.has(id)
  const first = trace[0]
  const sectors = first.sectors.filter((s) => mine(s.id)).map((s) => s.id)
  const gates = first.gates.filter((g) => mine(g.id)).map((g) => g.id)
  const stages = first.stages.filter((s) => mine(s.id)).map((s) => s.id)
  const kept = trace.filter((_, i) => i % (FRAME_MINUTES / 2) === 0)
  const col = <T>(f: (t: (typeof trace)[number]) => T): T[] => kept.map(f)
  return {
    t: col((t) => Date.parse(t.at)),
    sector_ids: sectors,
    gate_ids: gates,
    stage_ids: stages,
    entered: col((t) => t.totals.entered),
    left: col((t) => t.totals.left),
    inside: col((t) => t.totals.inside),
    fill: col((t) => sectors.map((id) => r3(t.sectors.find((s) => s.id === id)?.fill ?? 0))),
    people: col((t) => sectors.map((id) => t.sectors.find((s) => s.id === id)?.people ?? 0)),
    queue: col((t) => gates.map((id) => t.gates.find((g) => g.id === id)?.queue ?? 0)),
    per_minute: col((t) => gates.map((id) => t.gates.find((g) => g.id === id)?.per_minute ?? 0)),
    audience: col((t) => stages.map((id) => t.stages.find((s) => s.id === id)?.audience ?? 0)),
  }
}

/** The sets of the programme on the cursor's range, per stage, in minutes from its start. */
export function daySets(store: Store, now: Date): DaySet[] {
  const ctl = controlClock(store, now)
  const base = festivalMinute(controlClock(store, dayBounds(store, now).start))
  return actsOfDay(store, ctl)
    .map((a) => ({ stage_id: a.stage_id, stage: store.workPoints.get(a.stage_id)?.display_name ?? a.stage_id, artist: a.name, from: a.start - base, to: a.end - base }))
}

/** The span of one issue: where it began and where it ended (null while it is open). */
export interface IssueSpan {
  key: string
  kind: IssueKind
  work_point_id: string
  severity: 1 | 2 | 3
  start: string
  end: string | null
  acted: boolean
}

/** The start of an issue somebody acted on: the stretch the condition held before the action, found in the telemetry of the moment of the action. */
export function startOfHandled(store: Store, h: { key: string; kind: IssueKind; work_point_id: string; at: string }): string {
  const trace = telemetryTrace(store, new Date(h.at))
  const since = sinceOf(trace, h.kind, h.work_point_id, store)
  return Date.parse(since) <= Date.parse(h.at) ? since : h.at
}

/**
 * Every issue of the day the session may see, open or resolved: the ones open now (with the start the telemetry gives) and the ones somebody
 * acted on (their start worked out from the telemetry of the moment they were acted on, their end the moment they were seen to be gone).
 * Read only.
 */
export function issueSpans(store: Store, now: Date, scope: Scope): IssueSpan[] {
  const out = new Map<string, IssueSpan>()
  const { visible } = scopeIssues(store, scope, issuesAt(store, now))
  const handled = controlState(store).handled
  for (const i of visible) out.set(i.key, { key: i.key, kind: i.kind, work_point_id: i.work_point_id, severity: i.severity, start: i.since, end: null, acted: handled.some((h) => h.key === i.key) })
  for (const h of handled) {
    if (!isAll(scope) && !scope.post_ids.has(h.by_post_id)) continue
    const open = out.get(h.key)
    if (open && h.resolved_at === null) continue
    if (h.resolved_at === null) continue
    out.set(`${h.key}@${h.at}`, { key: h.key, kind: h.kind, work_point_id: h.work_point_id, severity: 2, start: startOfHandled(store, h), end: h.resolved_at, acted: true })
  }
  return [...out.values()].sort((a, b) => a.start.localeCompare(b.start))
}

export function dayView(store: Store, now: Date, scope: Scope): DayView {
  const b = dayBounds(store, now)
  const live = dataSourceOf(store) === 'live'
  return {
    start: b.start.toISOString(),
    end: (live ? new Date(Math.min(b.end.getTime(), now.getTime())) : b.end).toISOString(),
    now: now.toISOString(),
    source: live ? 'live' : 'simulator',
    frames: live ? null : dayFrames(store, now, scope),
    sets: daySets(store, now),
    announcements: (!isAll(scope) ? [] : terenState(store).announcements).map((a) => ({ id: a.id, title: a.title, severity: a.severity, at: a.created_at, until: a.valid_until, target: a.target.kind === 'all' ? 'toți' : a.target.label })),
    issues: issueSpans(store, now, scope).map((s) => ({ ...s, place: store.workPoints.get(s.work_point_id)?.display_name ?? s.work_point_id })),
  }
}

export interface ReplayMarker {
  at: string
  kind: 'opened' | 'decision' | 'arrived' | 'resolved'
  label: string
  work_point_ids: string[]
  decision_id: string | null
}

export interface Replay {
  key: string
  place: string
  work_point_id: string
  headline: string
  /** ISO. Where the film starts and where it ends (the resolution, or now). */
  from: string
  to: string
  resolved: boolean
  markers: ReplayMarker[]
}

const LEAD_MIN = 6

/**
 * An issue played back: from a few minutes before it began to its resolution (or to now), with the decisions and the arrival of the people
 * sent as markers. The film is the time cursor moving over that stretch: nothing here changes anything, and the markers come from the
 * journal and from the deployments that are already written. A session sees only the issues its scope allows.
 */
export function issueReplay(store: Store, now: Date, scope: Scope, key: string): Result<Replay> {
  const spans = issueSpans(store, now, scope).filter((s) => s.key === key)
  const span = spans.sort((a, b) => b.start.localeCompare(a.start))[0]
  if (!span) return { ok: false, errors: [{ code: 'ISSUE_NOT_FOUND', message: 'Problema nu există sau nu ține de partea ta.' }] }
  const place = store.workPoints.get(span.work_point_id)?.display_name ?? span.work_point_id
  const bounds = dayBounds(store, now)
  const from = Math.max(bounds.start.getTime(), Date.parse(span.start) - LEAD_MIN * MIN)
  const to = Math.min(span.end ? Date.parse(span.end) + 2 * MIN : now.getTime(), bounds.end.getTime())
  const markers: ReplayMarker[] = []
  for (const e of operationalJournal(store)) {
    const at = Date.parse(e.at)
    if (at < from || at > to) continue
    if (e.data.issue_key !== key) continue
    if (e.type === 'control.issue_opened') markers.push({ at: e.at, kind: 'opened', label: 'Prima acțiune: problema e preluată', work_point_ids: [span.work_point_id], decision_id: null })
    else if (e.type === 'control.action_taken') markers.push({ at: e.at, kind: 'decision', label: String(e.data.label ?? 'Decizie'), work_point_ids: Array.isArray(e.data.work_point_ids) ? (e.data.work_point_ids as string[]) : [span.work_point_id], decision_id: typeof e.data.decision_id === 'string' ? e.data.decision_id : null })
    else if (e.type === 'control.issue_resolved') markers.push({ at: e.at, kind: 'resolved', label: 'Zona s-a degajat', work_point_ids: [span.work_point_id], decision_id: null })
  }
  for (const d of controlState(store).deployments) {
    if (d.issue_key !== key) continue
    const arrives = Date.parse(d.started_at) + travelMs(store, d.from_work_point_id, d.to_work_point_id)
    if (arrives < from || arrives > to) continue
    markers.push({ at: new Date(arrives).toISOString(), kind: 'arrived', label: `${d.post_ids.length} ${d.post_ids.length === 1 ? 'om ajunge' : 'oameni ajung'} la ${place}`, work_point_ids: [d.to_work_point_id], decision_id: null })
  }
  return {
    ok: true,
    value: {
      key,
      place,
      work_point_id: span.work_point_id,
      headline: span.end ? `${place}: de la început până la rezolvare` : `${place}: de la început până acum`,
      from: new Date(from).toISOString(),
      to: new Date(to).toISOString(),
      resolved: span.end !== null,
      markers: markers.sort((a, b) => a.at.localeCompare(b.at)),
    },
  }
}
