import { travelMs } from '../control/deployments'
import { FESTIVAL_DAYS } from '../control/programme'
import { controlClock, controlState, eveningRunId, nextControlId, withSimRun, writeControl } from '../control/state'
import { setControlClock, setDemoClock, startSurge } from '../control/take'
import { telemetryAt } from '../control/telemetry'
import type { ControlState, Evening } from '../control/types'
import { dataSourceOf, writeIngest } from '../ingest/config'
import { append } from '../journal'
import { isOn, setSwitch, switchKey, switchRecord } from '../ops/switches'
import type { Store } from '../store'
import { onDuty } from '../structura/duty'
import type { Decision, Post } from '../structura/types'
import { fileReport } from '../teren/reports'
import { recallPosts } from '../teren/recall'
import { patchTeren, terenState } from '../teren/state'
import { touchMessaging } from '../mesaje/messages'
import type { Pane, Scenario } from './types'

/**
 * „Seara grea”: the prepared evening of the pitch, steps 4 to 7 of docs/PITCH-SCENARIU.md. One press puts Event Control in a Thursday evening at 21:45 with
 * the festival as full as the population model makes it, and three things going wrong at once: a queue at the northwest gate where one scanner works, bar 6
 * nearly out of stock, and a steward's report of a row in the crowd. Everything it shows comes out of the same model as any other evening (the queue and the
 * stock are modifiers the day's pass reads, the report is an ordinary field report, the intervention team are ordinary posts on duty), so QM and the screen
 * need nothing special to work with it. It is a simulation and the screen says so for as long as it is on.
 *
 * Starting it again while it is on puts it back to its start; `stopHardEvening` takes its effects away and puts the demo clock back where it was. It needs the
 * simulated source and a running simulation clock: with the Live source or a held clock it switches to what it needs, and stopping puts both back.
 */
export const HARD_EVENING_ID = 'seara-grea'

const SECURITY = 'dep-46'
const CROWD = 'dep-47'

/** Every number the evening is built from, in one place. */
export const HARD_EVENING = {
  /** Thursday of the festival, 21:45, as minutes since the midnight that starts the day. */
  minute: 21 * 60 + 45,
  gate_id: 'poarta-1',
  /** People waiting at the gate once the queue has gathered. */
  queue: 2000,
  /** The queue gathered over this long before the start, so it is whole at the first look. */
  ramp_min: 12,
  /** People one person with a scanner passes in a minute. */
  per_scanner: 20,
  bar_id: 'bar-6',
  /** The level the stock count of the bar finds: 14% on the screen. */
  stock: 0.144,
  incident_at: 'sector-1',
  /** Another sector fills up, so the map has more than the three problems. */
  surge_at: 'sector-2',
  surge_target: 0.9,
  /** Where the intervention team stands by, and how many they are. */
  team_at: 'punct-info-3',
  team: 5,
} as const

/** The note of the steward's report: what happens, never who. */
export const INCIDENT_NOTE = 'O persoană în stare de ebrietate a pornit un scandal și deranjează publicul din jur. (simulat)'

/** The intervention team: five invented holders, the same every time. */
const TEAM_HOLDERS = ['Tudor Vijelescu', 'Ilinca Zăvoreanu', 'Rareș Scutaru', 'Bogdan Străjeru', 'Mara Pavăzescu'] as const
export const teamPostId = (i: number): string => `46i.${i + 1}`

/** The Thursday of the festival (the day with the most sets, so the fullest evening the model has). */
export const eveningDay = (): string => FESTIVAL_DAYS.find((d) => new Date(`${d}T12:00:00Z`).getUTCDay() === 4) ?? FESTIVAL_DAYS[1] ?? FESTIVAL_DAYS[0]

export const hardEvening = (store: Store): Evening | null => controlState(store).evening ?? null

const nameOf = (store: Store, id: string): string => store.workPoints.get(id)?.display_name ?? id

function blocked(store: Store): string | null {
  const E = HARD_EVENING
  return [E.gate_id, E.bar_id, E.incident_at, E.surge_at, E.team_at].every((id) => store.workPoints.has(id)) && store.posts.size > 0 ? null : 'Structura nu e încărcată. Apasă „Pornește de la zero”.'
}

/** Puts the five posts of the intervention team on duty at their stand-by point. They are ordinary execution posts of the security department; the first start creates them. */
function standTeamBy(store: Store): string[] {
  const template = [...store.posts.values()].filter((p) => p.department_id === SECURITY && p.level === 'executie' && !p.id.startsWith('46i.')).sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))[0]
  if (!template) return []
  const ids: string[] = []
  TEAM_HOLDERS.slice(0, HARD_EVENING.team).forEach((holder, i) => {
    const id = teamPostId(i)
    const post: Post = { ...template, id, title: 'Agent intervenție', holder, work_point_id: HARD_EVENING.team_at, shift: 'B', responsibility: 'Intervine în echipă la incidentele de securitate din incintă (post de simulare).' }
    store.posts.set(id, post)
    ids.push(id)
  })
  return ids
}

/** The team leaves with the evening: its five posts exist only for the simulation (the next start makes them again), so the structure is back to what it was. */
function standTeamDown(store: Store, ids: readonly string[]): void {
  for (const id of ids) if (id.startsWith('46i.')) store.posts.delete(id)
}

/** The mark of a run of the evening: its own, or, for a run started before the mark existed, the same words built from its start. */
export const runOf = (ev: Pick<Evening, 'run_id' | 'started_at'>): string => ev.run_id ?? eveningRunId(ev.started_at)

/**
 * Decisions recorded by a screen whose effect the end of the evening does not take back (an evacuation, an announcement to the public, a rule, an invoice):
 * they stay in the register, marked with the run. Every other decision of the run is about something the stop removes, so it leaves the register.
 */
const leavesWithTheRun = (d: Decision): boolean => d.origin === undefined || d.origin === 'qm'

/** What the end of a run took out of the registers. */
export interface Withdrawn {
  decisions: number
  tasks: number
  messages: number
}

/**
 * Takes out of the registers what was written inside the run `run`, each kind in the way that is honest for it:
 * - tasks: removed (nobody has to do them: the queue and the incident they were for never existed);
 * - messages and the threads opened in the run: removed (requests to walk somewhere, simulated answers), and a thread older than the run is put back to its
 *   last message from before it, with nobody's „read up to” left ahead of it;
 * - decisions: out of the register, each one whole into the journal as `decision.withdrawn`, so the audit trail keeps what was decided and why, marked as a
 *   simulation. A decision whose effect outlives the run (`leavesWithTheRun` is false) stays, with its mark.
 * The journal's own lines are never removed: they carry the run and the screens that say what happened leave out an ended run (`operationalJournal`).
 */
export function withdrawRun(store: Store, run: string, now: Date): Withdrawn {
  let tasks = 0
  for (const t of [...store.tasks.values()]) if (t.sim_run === run && store.tasks.delete(t.id)) tasks++

  let messages = 0
  const touched = new Set<string>()
  for (const m of [...store.messages.values()]) {
    if (m.sim_run !== run) continue
    store.messages.delete(m.id)
    touched.add(m.thread_id)
    messages++
  }
  const gone = new Set<string>()
  for (const t of [...store.threads.values()]) {
    if (t.sim_run === run) {
      store.threads.delete(t.id)
      gone.add(t.id)
    } else if (touched.has(t.id)) {
      const left = [...store.messages.values()].filter((m) => m.thread_id === t.id).sort((a, b) => a.n - b.n)
      const last = left[left.length - 1]
      store.threads.set(t.id, { ...t, message_count: last?.n ?? 0, last_at: last?.at ?? t.created_at })
    }
  }
  if (gone.size > 0 || touched.size > 0) {
    for (const seen of [...store.msgSeen.values()]) {
      let changed = false
      const threads: Record<string, number> = {}
      for (const [id, n] of Object.entries(seen.threads)) {
        if (gone.has(id)) changed = true
        else {
          const max = store.threads.get(id)?.message_count ?? n
          threads[id] = Math.min(n, max)
          if (threads[id] !== n) changed = true
        }
      }
      if (changed) store.msgSeen.set(seen.key, { ...seen, threads })
    }
    touchMessaging(store)
  }

  let decisions = 0
  for (const d of [...store.decisions.values()]) {
    if (d.sim_run !== run || !leavesWithTheRun(d)) continue
    store.decisions.delete(d.id)
    append(store, { type: 'decision.withdrawn', actor: 'regie', subject: `decision:${d.id}`, data: { decision_id: d.id, work_point_id: d.where_work_point_id, what: d.what, chosen: d.chosen, label: 'Decizie luată în simulare, scoasă din registru la oprirea simulării.', record: { ...d } }, synthetic: true, run }, now)
    decisions++
  }
  return { decisions, tasks, messages }
}

/** Takes away what the evening put on the ground and everything that was done during it. `clock`: the demo clock's offset to leave behind. */
function clear(store: Store, ev: Evening, clock: number, now: Date): Withdrawn {
  const since = Date.parse(ev.started_at)
  const after = (iso: string): boolean => Date.parse(iso) >= since
  const s = controlState(store)
  const next: ControlState = {
    ...s,
    surges: s.surges.filter((x) => !ev.surge_ids.includes(x.id)),
    deployments: s.deployments.filter((d) => !after(d.started_at)),
    levers: s.levers.filter((l) => !after(l.started_at)),
    stock_refills: s.stock_refills.filter((r) => !after(r.at)),
    handled: s.handled.filter((h) => !after(h.at)),
    clock_offset_min: clock,
  }
  delete next.gate_jams
  delete next.stock_counts
  delete next.evening
  writeControl(store, next)
  const teren = terenState(store)
  patchTeren(store, { reports: teren.reports.filter((r) => r.id !== ev.report_id && !after(r.at)), requests: teren.requests.filter((r) => !after(r.created_at)) })
  // a restock asked for during the evening, and its delivery, go with it
  const asked = [...store.stockRequests.values()].filter((r) => after(r.requested_at))
  for (const r of asked) store.stockRequests.delete(r.id)
  for (const m of [...store.stockMoves.values()]) if (m.request_id && asked.some((r) => r.id === m.request_id)) store.stockMoves.delete(m.id)
  standTeamDown(store, ev.team_post_ids)
  return withdrawRun(store, runOf(ev), now)
}

/**
 * Prepares the evening, from whatever state the control room is in: everybody who was sent somewhere is back at their post first. Deterministic: the same
 * store and the same moment give the same screen, and starting it again while it is on first takes the earlier run away.
 */
export function prepareHardEvening(store: Store, now: Date): Evening | null {
  if (blocked(store)) return null
  const E = HARD_EVENING
  const before = hardEvening(store)
  // the evening is a simulation that moves: it needs the simulated source and a running clock. What it changes for that is remembered and put back on stop
  const wasLive = dataSourceOf(store) === 'live'
  const wasPaused = isOn(store, 'clock_paused')
  const frozen = wasPaused ? controlClock(store, now).getTime() : undefined
  if (wasPaused) setSwitch(store, 'clock_paused', false, 'regie', now)
  if (wasLive) writeIngest(store, { source: 'simulator' })
  const prev = before ? before.prev_offset_min : controlState(store).clock_offset_min
  if (before) withSimRun(store, runOf(before), () => clear(store, before, prev, now))
  const run = eveningRunId(now.toISOString())
  return withSimRun(store, run, () => {
  // the evening begins with everybody at their own post: people sent somewhere earlier (a rehearsal) would otherwise already be helping at the gate
  writeControl(store, { ...controlState(store), deployments: [] })
  patchTeren(store, { requests: [] })
  setDemoClock(store, { day: eveningDay(), minute: E.minute }, now)

  // another sector fills up: the surge the director's scenario uses, already at its height
  const fill = telemetryAt(store, new Date(now.getTime() + 60_000)).sectors.find((x) => x.id === E.surge_at)?.fill ?? 0.7
  const surge = startSurge(store, E.surge_at, Math.min(0.5, Math.max(0.08, E.surge_target - fill)), now, 4)

  const team = standTeamBy(store)
  // the report comes from a steward on the ground, through the same door as any field report
  const stewards = onDuty(store, controlClock(store, now)).filter((p) => p.department_id === CROWD && p.level === 'executie').sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))
  const steward = stewards.find((p) => p.work_point_id === E.incident_at) ?? stewards[0]
  const filed = steward ? fileReport(store, steward.id, { kind: 'incident', place_id: E.incident_at, severity: 2, note: INCIDENT_NOTE }, now) : null

  const evening: Evening = {
    run_id: run,
    started_at: now.toISOString(),
    prev_offset_min: prev,
    gate_id: E.gate_id,
    bar_id: E.bar_id,
    incident_work_point_id: E.incident_at,
    report_id: filed?.ok ? filed.value.report.id : '',
    surge_ids: surge.ok ? [surge.value.id] : [],
    team_post_ids: team,
    ...(wasLive || before?.prev_source ? { prev_source: 'live' as const } : {}),
    ...(before?.prev_frozen_ms !== undefined ? { prev_frozen_ms: before.prev_frozen_ms } : frozen !== undefined ? { prev_frozen_ms: frozen } : {}),
  }
  writeControl(store, {
    ...controlState(store),
    gate_jams: [{ id: nextControlId(store, 'blocaj'), gate_id: E.gate_id, started_at: new Date(now.getTime() - E.ramp_min * 60_000).toISOString(), ramp_min: E.ramp_min, queue: E.queue, per_scanner: E.per_scanner }],
    stock_counts: [{ id: nextControlId(store, 'inventar'), work_point_id: E.bar_id, at: now.toISOString(), level: E.stock }],
    evening,
  })
  append(store, { type: 'control.evening_started', actor: 'regie', subject: `scenario:${HARD_EVENING_ID}`, data: { label: 'Seara grea a pornit (simulare).', work_point_ids: [E.gate_id, E.bar_id, E.incident_at] }, synthetic: true }, now)
  return evening
  })
}

/** „Oprește seara grea”: the queue, the stock count, the report, the team and what was ordered during it go away, and the demo clock is back where it was. False when it was not on. */
export function stopHardEvening(store: Store, now: Date): boolean {
  const ev = hardEvening(store)
  if (!ev) return false
  const run = runOf(ev)
  const out = withSimRun(store, run, () => {
    const withdrawn = clear(store, ev, controlState(store).clock_offset_min, now)
    // through the door of the clock, so the journal says the clock moved
    setControlClock(store, ev.prev_offset_min, now)
    return withdrawn
  })
  if (ev.prev_source === 'live') writeIngest(store, { source: 'live' })
  if (ev.prev_frozen_ms !== undefined && setSwitch(store, 'clock_paused', true, 'regie', now).ok) {
    // held at the very instant it was held at before the evening, not at where the real time has got to since
    const held = switchRecord(store, 'clock_paused')
    if (held) store.ops.set(switchKey('clock_paused'), { ...held, frozen_ms: ev.prev_frozen_ms })
  }
  append(store, { type: 'control.evening_stopped', actor: 'regie', subject: `scenario:${HARD_EVENING_ID}`, data: { label: 'Seara grea s-a oprit: ceasul și efectele ei sunt la loc.', withdrawn: { ...out } }, synthetic: true, run }, now)
  return true
}

/** The short report QM says when the team has dealt with the incident. What happened and who handled it; nothing about the person. */
export function closingReport(store: Store, placeId: string, postIds: readonly string[]): string {
  const names = postIds.map((id) => store.posts.get(id)?.holder ?? id)
  return `Incident de securitate rezolvat la ${nameOf(store, placeId)}. Persoana a fost însoțită la punctul medical. Fără pagube. A intervenit o echipă de ${names.length} agenți de securitate: ${names.join(', ')}.`
}

const arrivalOf = (store: Store, d: { from_work_point_id: string; to_work_point_id: string; started_at: string }): number => Date.parse(d.started_at) + travelMs(store, d.from_work_point_id, d.to_work_point_id)

/**
 * Closes the loops of the evening when their moment has come, and writes nothing otherwise (the live poll calls it, like the scenario engine):
 * - the helpers sent to the gate have all arrived: one journal line, once (the queue itself falls in the model from the moment each one is there);
 * - the security people sent to the incident have all arrived: the report is closed, they go back to their posts, and the journal carries the short report
 *   that the stage screen shows and QM says.
 * Returns how many things it closed.
 */
export function settleHardEvening(store: Store, now: Date): number {
  const ev = hardEvening(store)
  if (!ev) return 0
  const t = now.getTime()
  const since = Date.parse(ev.started_at)
  const sent = controlState(store).deployments.filter((d) => Date.parse(d.started_at) >= since)
  let closed = 0

  const helpers = sent.filter((d) => d.to_work_point_id === ev.gate_id)
  if (!ev.gate_relieved_at && helpers.length > 0 && helpers.every((d) => t >= arrivalOf(store, d))) {
    const n = helpers.reduce((k, d) => k + d.post_ids.length, 0)
    writeControl(store, { ...controlState(store), evening: { ...(hardEvening(store) as Evening), gate_relieved_at: now.toISOString() } })
    append(store, { type: 'control.gate_relieved', actor: null, subject: `gate:${ev.gate_id}`, data: { label: `${n === 1 ? 'Ajutorul a ajuns' : `Cei ${n} au ajuns`} la ${nameOf(store, ev.gate_id)}: coada începe să scadă.`, people: n, work_point_id: ev.gate_id, work_point_ids: [ev.gate_id] }, synthetic: true }, now)
    closed++
  }

  if (!ev.closed) {
    const team = sent.filter((d) => d.to_work_point_id === ev.incident_work_point_id && d.post_ids.some((id) => store.posts.get(id)?.department_id === SECURITY))
    if (team.length > 0 && team.every((d) => t >= arrivalOf(store, d))) {
      const ids = [...new Set(team.flatMap((d) => d.post_ids))]
      const report = closingReport(store, ev.incident_work_point_id, ids)
      const teren = terenState(store)
      patchTeren(store, { reports: teren.reports.filter((r) => r.id !== ev.report_id) })
      recallPosts(store, ids, now)
      writeControl(store, { ...controlState(store), evening: { ...(hardEvening(store) as Evening), closed: { at: now.toISOString(), report, by_post_ids: ids } } })
      append(store, { type: 'control.incident_closed', actor: null, subject: `raport:${ev.report_id}`, data: { label: report, report_id: ev.report_id, people: ids.length, work_point_id: ev.incident_work_point_id, work_point_ids: [ev.incident_work_point_id] }, synthetic: true }, now)
      closed++
    }
  }
  return closed
}

const panes: Pane[] = [
  { id: 'control', role: 'organizator', title: 'Event Control', path: () => '/control' },
  { id: 'public', role: 'public', title: 'Programul public', path: () => '/program' },
]

/** The scenario as Regie and the pitch remote start it: one step, done at once. What follows is done by the presenter, with QM. */
export const searaGreaScenario: Scenario = {
  id: HARD_EVENING_ID,
  title: 'Seara grea',
  summary: 'Joi, 21:45, festivalul plin. Coadă de aproape 2000 de oameni la Intrarea de nord-vest cu un singur scanner, barul 6 la 14% din stoc și un steward care raportează un scandal în mulțime. Problemele le rezolvă prezentatorul, cu QM. Totul e simulat; pornit din nou, o ia de la capăt.',
  cast: panes,
  blocked,
  clear: stopHardEvening,
  steps: [
    {
      at_seconds: 0,
      label: 'Seara grea e pregătită: coadă la poartă, un bar aproape gol, un raport de pe teren.',
      actor: 'control',
      caption: 'Ceasul demo trece la joi, 21:45. La Intrarea de nord-vest se strânge o coadă de aproape 2000 de oameni cu un singur scanner, barul 6 rămâne cu 14% din stoc, iar un steward raportează un scandal în mulțime. Numerele sunt simulate.',
      watch: ['control'],
      run: (s, now) => void prepareHardEvening(s, now),
    },
  ],
}
