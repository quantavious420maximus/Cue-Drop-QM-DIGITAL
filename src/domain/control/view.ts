import { headSeq, newestFirst, newestN, type JournalEvent, operationalJournal } from '../journal'
import { showEvent } from '../live/format'
import type { Store } from '../store'
import { onDuty } from '../structura/duty'
import type { Post } from '../structura/types'
import { eventWorkPointIds } from '../structura/where'
import { clockText, minuteOfDay } from './curves'
import { activeDeployments, deployedPosts } from './deployments'
import { isAll, scopeIssues, type MutedIssue, type Scope } from './scope'
import { handledOpen, issuesAt } from './issues'
import { cursorInfo, type CursorInfo, type Resolved } from './cursor'
import { accuracyView, forecastFor, forecastView, predictiveAlerts, type AccuracyView, type ForecastView, type PredictiveAlert } from './predictive'
import { controlClock, controlState } from './state'
import { mayDecide } from './take'
import { programmeView, setStartLines, type ProgrammeView } from './programme-view'
import { placesOf, resolveLevel } from './zone-level'
import { zoneBlock, type ZoneBlock } from './zone-block'
import { telemetryTrace } from './telemetry'
import { messagingView, type MessagingView } from '../mesaje/views'
import { issueCountText } from './issue-groups'
import type { Action, ActionKind, Telemetry, DataInfo, FinanceFacts, Issue, SanitaryStatus, Trend } from './types'
import { staleAfterSeconds } from '../ingest/config'
import { liveFeedOf } from '../ingest/feed'
import { dispatchRows, type DispatchRow } from '../teren/dispatch'
import { terenState } from '../teren/state'
import { safetyView, type SafetyView } from '../siguranta/view'
import { densityRow } from '../siguranta/density'

export interface ChainPerson {
  post_id: string
  /** The department the post is in (null for a director of a direction): „Predă către” sends the handoff there. */
  department_id: string | null
  title: string
  holder: string
  department: string
  on_duty: boolean
  work_point: string
}

export interface IssueCard {
  key: string
  kind: Issue['kind']
  work_point_id: string
  place: string
  severity: 1 | 2 | 3
  since: string
  headline: string
  chain: { noticed_by: ChainPerson | null; first_responder: ChainPerson | null; coordinates_with: ChainPerson[]; decides: ChainPerson | null; informed: ChainPerson[] }
  /** Empty for a session that is not entitled to decide this issue: it sees the issue, and cannot act on it. */
  actions: Action[]
  /** The post the session acts as: the one the chain says decides for the owner and the organiser, the session's own post otherwise. */
  act_as: string | null
  /** Somebody already acted, and where it stands. */
  progress: Progress | null
  /** Set for the issues of the accounts: the list files them under the department they belong to. */
  finance?: FinanceFacts
  /** For an issue somebody on the ground reported: the note (plain text, data) and how many confirmed it. */
  report?: { note: string; confirmations: number }
  /** For a sector issue: the density step it has reached, with the step's procedure text and recommended action (demo texts). */
  density?: { step: string; density: number; procedure: string; recommended: string }
}

export type ProgressStage = 'pe_drum' | 'se_degajeaza' | 'rezolvat'

export interface Progress {
  stage: ProgressStage
  action: ActionKind
  label: string
  decision_id: string
  at: string
  /** When the last of the people sent arrives, or the delivery. */
  arrives_at: string | null
}

export interface Counter {
  label: string
  value: string
  /** What the number is about, in a few words. */
  detail: string
}

export interface TimelineItem {
  seq: number
  at: string
  title: string
  detail: string
  work_point_ids: string[]
  decision_id: string | null
  /** More than one when the same line happened several times at the same moment (the four tickets of one order): shown once, with the count. Absent for one. */
  count?: number
}

export interface Placement {
  post_id: string
  work_point_id: string
  moving_from: string | null
  left_at: string | null
  arrives_at: string | null
  /** Sent for an issue of the highest severity: the map walks them faster. */
  urgent: boolean
}

/** What the view says about its numbers when they come from the simulation. */
export const simulatedData = (): DataInfo => ({
  source: 'simulator',
  freshness_seconds: null,
  stale: false,
  no_data: false,
  stale_after_seconds: staleAfterSeconds(),
})

/**
 * The prepared hard evening of the pitch, while it is on: the screen says „simulare” for as long as this is not null, and shows the report from the ground
 * (what was reported, by which post, never about whom) and, once the team dealt with it, the short closing report.
 */
export interface EveningView {
  started_at: string
  incident: { work_point_id: string; place: string; note: string; by: { title: string; holder: string } | null; at: string; severity: 1 | 2 | 3 } | null
  closed: { at: string; report: string; place: string } | null
}

export function eveningView(store: Store): EveningView | null {
  const ev = controlState(store).evening
  if (!ev) return null
  const report = terenState(store).reports.find((r) => r.id === ev.report_id)
  const by = report ? store.posts.get(report.by_post_id) : null
  const place = store.workPoints.get(ev.incident_work_point_id)?.display_name ?? ev.incident_work_point_id
  return {
    started_at: ev.started_at,
    incident: report && !ev.closed ? { work_point_id: report.work_point_id, place, note: report.note, by: by ? { title: by.title, holder: by.holder } : null, at: report.at, severity: report.severity } : null,
    closed: ev.closed ? { at: ev.closed.at, report: ev.closed.report, place } : null,
  }
}

export interface ControlView {
  /** The prepared hard evening of the pitch while it is on, else null. */
  evening: EveningView | null
  /** The accredited staff, apart from the public: set by the page and the poll that read the events, never by `controlView` (which reads none). Null: not for this session, or not readable. */
  staff?: import('../porti/staff').StaffStrip | null
  /** Where the numbers come from, how fresh they are and which of them are estimates. The screen says it, once, in the top bar. */
  data: DataInfo
  /** The real moment, ISO. */
  at: string
  /** The `HH:MM` the day's curve follows. */
  clock: string
  offset_min: number
  open: boolean
  seq: number
  scope: { kind: Scope['kind']; label: string; post_id: string | null }
  totals: { entered: number; left: number; inside: number }
  /** How many people come in and go out per minute at this moment (from the last two steps of the day's pass): the crowd on the map streams at these rates. */
  flow: { entered_per_minute: number; left_per_minute: number }
  dutyByPlace?: Record<string, number>
  counters: { entered: Counter; inside: Counter; third: Counter; issues: Counter; on_duty: Counter }
  sectors: { id: string; fill: number; people: number; capacity: number; trend: Trend }[]
  gates: { id: string; approaching?: number; queue: number; per_minute: number; entered_total: number }[]
  stock: { id: string; stock: number; queue: number; minutes_left: number | null }[]
  sanitary: { id: string; status: SanitaryStatus }[]
  stages: { id: string; audience: number; act: string | null }[]
  issues: IssueCard[]
  muted: MutedIssue[]
  /** The people asked to go somewhere: each one's state (asked, received, refused, no answer, on the way, there), cut to the session's scope. In the present only. */
  dispatches: DispatchRow[]
  /** The posts away from their own place now, with where they are and when they arrive: the map walks them. */
  placements: Placement[]
  /** Levers in force: a lower volume on a stage, an announcement. The map dims beams and ripples from them. */
  levers: { id: string; kind: string; work_point_id: string; started_at: string; until: string }[]
  timeline: TimelineItem[]
  /** The real programme at the simulated instant: what plays on each stage now and next, and the day's running order. */
  programme: ProgrammeView
  /** While a zone is open: its numbers, its places and the departments that work in it. Null for the whole festival. */
  zone: ZoneBlock | null
  /** Messages and handoffs of the session: the unread count, the open handoffs, and a stamp that moves when anything changes. Cut to what the session may read. */
  messaging: MessagingView
  /** The instant this view is about, and whether it is the present: only in the present may anything be done. */
  cursor: CursorInfo
  /** What the sectors, gates and bars will look like in 15, 30 and 60 minutes, cut to the session's scope. An estimate, from the history and the programme only. */
  forecast: ForecastView
  /** „Urmează”: places the forecast takes over a threshold within the hour. Never issues, never counted in „Probleme deschise”. */
  predictive: PredictiveAlert[]
  /** The forecast made 30 minutes before this instant against what happened, for the busiest sectors. Null while the history is too short. */
  accuracy: AccuracyView | null
  /** Evacuation, density steps and their texts. The evacuation follows the instant looked at; the buttons are blocked by the screen when that is not the present. */
  safety: SafetyView
}

/** The journal's lines and the set starts as one list, newest first by the moment, a line of the journal before a start at the same moment. */
export function mergeTimeline(lines: readonly TimelineItem[], starts: readonly TimelineItem[], limit: number): TimelineItem[] {
  return [...lines, ...starts]
    .sort((a, b) => {
      const dt = Date.parse(b.at) - Date.parse(a.at)
      return Number.isNaN(dt) || dt === 0 ? b.seq - a.seq : dt
    })
    .slice(0, limit)
}

const data0 = (t: Telemetry): string => t.data?.source ?? 'simulator'
const pct = (n: number): string => `${Math.round(n * 100)}%`
const MS = 1000

function personOf(store: Store, post: Post | null, duty: ReadonlySet<string>): ChainPerson | null {
  if (!post) return null
  return {
    post_id: post.id,
    department_id: post.department_id,
    title: post.title,
    holder: post.holder,
    department: store.departments.get(post.department_id ?? '')?.name ?? store.directions.get(post.direction_id)?.name ?? '',
    on_duty: duty.has(post.id),
    work_point: store.workPoints.get(post.work_point_id)?.display_name ?? post.work_point_id,
  }
}

/** The record of an action on an issue that was open at `at`: the live one for the present, the one that held at that instant for another moment. */
export function handledAt(store: Store, key: string, at: Date, present: boolean) {
  if (present) return handledOpen(store, key)
  const t = at.getTime()
  return controlState(store).handled.find((h) => h.key === key && Date.parse(h.at) <= t && (h.resolved_at === null || Date.parse(h.resolved_at) > t)) ?? null
}

function progressOf(store: Store, issue: Issue, now: Date, active: boolean, present: boolean): Progress | null {
  const h = handledAt(store, issue.key, now, present)
  if (!h) return null
  const action = issue.suggested_actions.find((a) => a.kind === h.action)
  const state = controlState(store)
  const arrivals = [
    ...state.deployments.filter((d) => d.issue_key === issue.key).map((d) => deployedArrival(store, d.id, now)),
    ...state.stock_refills.filter((r) => r.work_point_id === issue.work_point_id).map((r) => Date.parse(r.at)),
  ].filter((t): t is number => t !== null && t > now.getTime())
  const arrives = arrivals.length > 0 ? Math.max(...arrivals) : null
  return { stage: !active ? 'rezolvat' : arrives !== null ? 'pe_drum' : 'se_degajeaza', action: h.action, label: action?.label ?? h.action, decision_id: h.decision_id, at: h.at, arrives_at: arrives !== null ? new Date(arrives).toISOString() : null }
}

/** The density step of a sector issue, when the sector has reached one. */
function densityOfIssue(store: Store, i: Issue, t: Telemetry): { density?: IssueCard['density'] } {
  if (i.kind !== 'sector_aglomerat') return {}
  const s = t.sectors.find((x) => x.id === i.work_point_id)
  const row = s ? densityRow(store, s) : null
  return row && row.step > 0 && row.step_label && row.procedure && row.recommended ? { density: { step: row.step_label, density: row.density, procedure: row.procedure, recommended: row.recommended } } : {}
}

function deployedArrival(store: Store, id: string, now: Date): number | null {
  const d = activeDeployments(store, now).find((x) => x.id === id)
  if (!d) return null
  for (const p of deployedPosts(store, now).values()) if (p.deployment_id === id && p.arrives_at && p.moving_from === d.from_work_point_id) return Date.parse(p.arrives_at)
  return null
}

/**
 * Everything the control room draws and polls, in one compact answer: the counters, the simulated numbers of the places, the issues of
 * the session's scope with their chain and, where the session may decide, their actions, the people walking, the last events. A pure read:
 * nothing here writes, so the poll can ask for it every few seconds. A session below the top gets only its own part, and the other issues
 * at its places as muted lines without any detail.
 */
export function controlView(store: Store, realNow: Date, scope: Scope, sessionPostId: string | null, zoneParam: string | null = null, cursor: Resolved | null = null): ControlView {
  // the time cursor: every number below is worked out at the instant looked at; the real „acum” only decides what may be acted on
  const now = cursor?.at ?? realNow
  const present = !cursor || cursor.mode === 'now'
  const trace = telemetryTrace(store, now)
  const t = trace[trace.length - 1]
  const before = trace.length > 1 ? trace[trace.length - 2] : null
  const stepMin = before ? (Date.parse(t.at) - Date.parse(before.at)) / 60_000 : 0
  const perMinute = (now: number, then: number | undefined): number => (before && stepMin > 1e-6 && then !== undefined ? Math.max(0, Math.round((now - then) / stepMin)) : 0)
  const state = controlState(store)
  const zone = resolveLevel(store, scope, { zona: zoneParam }).zone
  const placesHere = new Set(zone ? placesOf(store, zone) : [])
  const ctl = controlClock(store, now)
  const duty = onDuty(store, ctl)
  const dutyIds = new Set(duty.map((p) => p.id))
  const all = issuesAt(store, now, trace)
  const { visible, muted } = scopeIssues(store, scope, all)
  const activeKeys = new Set(all.map((i) => i.key))
  const name = (id: string): string => store.workPoints.get(id)?.display_name ?? id

  const cards = visible.map((i): IssueCard => {
    const entitled = isAll(scope) ? true : sessionPostId !== null && mayDecide(store, i, sessionPostId)
    return {
      key: i.key,
      kind: i.kind,
      work_point_id: i.work_point_id,
      place: name(i.work_point_id),
      severity: i.severity,
      since: i.since,
      headline: i.headline,
      chain: { noticed_by: personOf(store, i.chain.noticed_by, dutyIds), first_responder: personOf(store, i.chain.first_responder, dutyIds), coordinates_with: i.chain.coordinates_with.map((p) => personOf(store, p, dutyIds) as ChainPerson), decides: personOf(store, i.chain.decides, dutyIds), informed: i.chain.informed.map((p) => personOf(store, p, dutyIds) as ChainPerson) },
      actions: entitled ? i.suggested_actions : [],
      act_as: isAll(scope) ? (i.chain.decides?.id ?? null) : sessionPostId,
      progress: progressOf(store, i, now, true, present),
      ...(i.finance ? { finance: i.finance } : {}),
      ...(i.report ? { report: { note: i.report.note, confirmations: i.report.confirmations } } : {}),
      ...densityOfIssue(store, i, t),
    }
  })
  // an issue somebody acted on that has gone: still on the list for a moment as „rezolvat”, which then leaves
  for (const h of state.handled) {
    if (activeKeys.has(h.key)) continue
    if (Date.parse(h.at) > now.getTime() || (h.resolved_at !== null && Date.parse(h.resolved_at) > now.getTime())) continue
    const stillShown = h.resolved_at === null || now.getTime() - Date.parse(h.resolved_at) < 30 * MS
    const mine = isAll(scope) || scope.post_ids.has(h.by_post_id)
    if (!stillShown || !mine) continue
    const place = name(h.work_point_id)
    cards.push({ key: h.key, kind: h.kind, work_point_id: h.work_point_id, place, severity: 1, since: h.at, headline: `${place}: rezolvat`, chain: { noticed_by: null, first_responder: null, coordinates_with: [], decides: null, informed: [] }, actions: [], act_as: null, progress: { stage: 'rezolvat', action: h.action, label: 'Zona s-a degajat', decision_id: h.decision_id, at: h.at, arrives_at: null } })
  }

  const inScope = (p: Post): boolean => isAll(scope) || scope.post_ids.has(p.id)
  const shiftInScope = duty.filter(inScope)
  const kinds = new Set([...store.workPoints.values()].filter((w) => isAll(scope) || scope.work_point_ids.has(w.id)).map((w) => w.kind))
  const mine = (id: string): boolean => isAll(scope) || scope.work_point_ids.has(id)

  let third: Counter
  const hottest = [...t.sectors].filter((s) => mine(s.id) || isAll(scope)).sort((a, b) => b.fill - a.fill)[0]
  if (!isAll(scope) && !kinds.has('sector') && (kinds.has('bar') || kinds.has('stand'))) {
    const low = [...t.bars, ...t.stands].filter((b) => mine(b.id)).sort((a, b) => a.stock - b.stock)[0]
    third = { label: 'Cel mai mic stoc', value: low ? pct(low.stock) : '-', detail: low ? name(low.id) : 'niciun bar în partea ta' }
  } else if (!isAll(scope) && !kinds.has('sector') && kinds.has('bloc_sanitar')) {
    const out = t.sanitary.filter((b) => mine(b.id) && b.status === 'indisponibil')
    third = { label: 'Blocuri indisponibile', value: String(out.length), detail: out.map((b) => name(b.id)).join(', ') || 'toate în funcțiune' }
  } else {
    const top = hottest ?? [...t.sectors].sort((a, b) => b.fill - a.fill)[0]
    third = { label: 'Cea mai aglomerată zonă', value: top ? pct(top.fill) : '-', detail: top ? name(top.id) : 'nicio zonă' }
  }

  const away = deployedPosts(store, now)
  const dutyByPlace: Record<string, number> = {}
  for (const post of shiftInScope) {
    const place = away.get(post.id)?.work_point_id ?? post.work_point_id
    if (mine(place)) dutyByPlace[place] = (dutyByPlace[place] ?? 0) + 1
  }
  const urgentKeys = new Set(all.filter((i) => i.severity === 3).map((i) => i.key))
  const issueOfDeployment = new Map(state.deployments.map((d) => [d.id, d.issue_key]))
  const placements: Placement[] = [...away.values()].map((p) => ({ post_id: p.post_id, work_point_id: p.work_point_id, moving_from: p.moving_from, left_at: p.left_at, arrives_at: p.arrives_at, urgent: urgentKeys.has(issueOfDeployment.get(p.deployment_id) ?? '') }))

  const seq = headSeq(store)
  // newest by the moment they happened, not by the order they were written; a line that repeats at the same moment (an order of several tickets) is one line with a count.
  // Only the newest events are looked at first (the journal grows all day and this runs twenty times a minute): when they hold the twelve lines and the last of them is
  // older than the last line shown, nothing outside them could have changed the lines or their counts; otherwise the whole journal is looked at, as before.
  const journal = operationalJournal(store)
  const lineOf = (ordered: JournalEvent[]): { lines: TimelineItem[]; full: boolean } => {
    const lines: TimelineItem[] = []
    let full = false
    for (const e of ordered) {
      if (Date.parse(e.at) > now.getTime()) continue
      const places = eventWorkPointIds(store, e)
      const control = e.type.startsWith('control.')
      if (!isAll(scope) && !(places.some(mine) || (control && typeof e.actor === 'string' && scope.post_ids.has(e.actor)))) continue
      const shown = e.type === 'teren.report_filed' && typeof e.data.label === 'string' && places[0]
        ? { title: e.data.label, detail: store.workPoints.get(places[0])?.display_name ?? places[0] }
        : showEvent(store, e, 'organizator', undefined)
      if (shown === null || shown === 'quiet' || e.type.startsWith('scenario.')) continue
      const same = lines.find((x) => x.at === e.at && x.title === shown.title && x.detail === shown.detail)
      if (same) {
        same.count = (same.count ?? 1) + 1
        continue
      }
      if (lines.length >= 12) {
        full = true
        break
      }
      lines.push({ seq: e.seq, at: e.at, title: shown.title, detail: shown.detail, work_point_ids: places, decision_id: typeof e.data.decision_id === 'string' ? e.data.decision_id : null })
    }
    return { lines, full }
  }
  const WINDOW = 120
  const recent = newestN(journal, WINDOW)
  let made = lineOf(recent)
  const settled = made.full && journal.length > WINDOW && Date.parse(recent[recent.length - 1].at) < Date.parse(made.lines[made.lines.length - 1].at)
  if (journal.length > WINDOW && !settled) made = lineOf(newestFirst(journal))
  const timeline: TimelineItem[] = made.lines

  // the starts of sets are on the ticker too, with the journal's lines, newest first
  const starts = setStartLines(store, now)
    .filter((l) => isAll(scope) || mine(l.stage_id))
    .map((l, i): TimelineItem => ({ seq: -(1000 + l.key * 10 + (i % 10)), at: l.at, title: l.title, detail: l.detail, work_point_ids: [l.stage_id], decision_id: null }))
  const merged = mergeTimeline(timeline, starts, 14)

  // with live events: the check-ins of the last half hour (a staff_checkin of the app's own producers counts too) in the session's places
  const feed = data0(t) === 'simulator' ? null : liveFeedOf(store)
  const checkins = feed ? feed.minutes.filter((r) => r.series === 'staff_checkin' && r.minute > now.getTime() - 30 * MS * 60 && r.minute <= now.getTime() && (r.ref === null || mine(r.ref))).reduce((n, r) => n + r.count, 0) : null
  const fc = forecastFor(store, trace)
  const info = cursorInfo(store, realNow, cursor ?? { at: realNow, mode: 'now', clamped: false })
  const predictive = predictiveAlerts(store, now, scope, sessionPostId, trace, fc).map((a) => ({ ...a, can_accept: a.can_accept && present }))
  const data = t.data ?? simulatedData()
  // live and nothing ever arrived: there is no number to show as a fact, so the counters say so instead of showing zeros
  const none = data.no_data
  const dash = (v: string): string => (none ? '–' : v)
  const note = (d: string): string => (none ? 'nu a sosit niciun eveniment' : data.stale ? `${d} · ultimele primite` : d)
  return {
    data,
    at: now.toISOString(),
    clock: clockText(minuteOfDay(ctl)),
    offset_min: state.clock_offset_min,
    open: t.open,
    seq,
    scope: { kind: scope.kind, label: scope.label, post_id: scope.post_id },
    totals: t.totals,
    flow: { entered_per_minute: perMinute(t.totals.entered, before?.totals.entered), left_per_minute: perMinute(t.totals.left, before?.totals.left) },
    dutyByPlace,
    counters: {
      entered: { label: 'Intrați', value: dash(String(t.totals.entered)), detail: note('de la deschidere') },
      inside: { label: 'În incintă', value: dash(String(t.totals.inside)), detail: note(`${t.totals.left} au plecat`) },
      third: none ? { ...third, value: '–', detail: 'nu a sosit niciun eveniment' } : third,
      issues: { label: 'Probleme deschise', value: issueCountText(cards.filter((c) => c.progress?.stage !== 'rezolvat')), detail: muted.length > 0 ? `și ${muted.length} ale altora la locurile tale` : 'în partea ta' },
      on_duty: { label: 'Oameni de tură', value: String(shiftInScope.length), detail: `${isAll(scope) ? 'toată organizația' : scope.label}${checkins === null ? '' : ` · ${checkins} pontaje live, 30 min`}` },
    },
    sectors: t.sectors.map((s) => ({ id: s.id, fill: s.fill, people: s.people, capacity: s.capacity, trend: s.trend })),
    gates: t.gates.map((g) => ({ id: g.id, ...(g.approaching ? { approaching: g.approaching } : {}), queue: g.queue, per_minute: g.per_minute, entered_total: g.entered_total })),
    stock: [...t.bars, ...t.stands].map((b) => ({ id: b.id, stock: b.stock, queue: b.queue, minutes_left: b.minutes_left })),
    sanitary: t.sanitary,
    stages: t.stages.map((s) => ({ id: s.id, audience: s.audience, act: s.act })),
    issues: cards,
    muted,
    placements,
    dispatches: present ? dispatchRows(store, scope, realNow) : [],
    levers: state.levers.filter((l) => Date.parse(l.until) > now.getTime() - 60_000 && Date.parse(l.started_at) <= now.getTime()).map((l) => ({ id: l.id, kind: l.kind, work_point_id: l.work_point_id, started_at: l.started_at, until: l.until })),
    timeline: merged,
    programme: programmeView(store, now),
    messaging: messagingView(store, scope),
    zone: zone ? zoneBlock(store, zone, now, scope, t, cards.filter((c) => c.progress?.stage !== 'rezolvat' && zone && placesHere.has(c.work_point_id)).length) : null,
    cursor: info,
    forecast: forecastView(fc, scope),
    predictive,
    accuracy: accuracyView(store, trace, scope),
    safety: safetyView(store, now, scope, sessionPostId, t),
    // the owner's and the organiser's screens say so; a narrower session sees its own part as on any evening
    evening: isAll(scope) ? eveningView(store) : null,
  }
}

