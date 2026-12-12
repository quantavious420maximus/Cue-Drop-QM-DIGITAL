import { append } from '../journal'
import { formatLocal, parseLocal } from '../logistica/time'
import type { Task } from '../logistica/types'
import type { Store } from '../store'
import { checkDecider, decide, proposeDecision, sourceWords } from '../structura/decisions'
import { findPost } from '../structura/roles'
import type { Decision, Post } from '../structura/types'
import { dataSourceOf } from '../ingest/config'
import { resolveCursor } from './cursor'
import { EFFECTS } from './effects'
import { DAY_FROM, DAY_TO, FESTIVAL_DAYS, instantOf, type ClockChoice } from './programme'
import { handledOpen, issuesAt } from './issues'
import { issueAllowed, type Scope } from './scope'
import { controlState, nextControlId, prune, simRunOf, writeControl } from './state'
import { telemetryTrace } from './telemetry'
import { createRequests } from '../teren/dispatch'
import { isActionKind, type Action, type ActionKind, type ControlState, type HandledIssue, type Issue, type LeverKind, type Result } from './types'

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

const MIN = 60_000
const plus = (now: Date, minutes: number): string => new Date(now.getTime() + minutes * MIN).toISOString()
const localPlus = (now: Date, minutes: number): string => formatLocal((parseLocal(now.toISOString().slice(0, 16)) ?? 0) + minutes)

const nameOf = (store: Store, id: string): string => store.workPoints.get(id)?.display_name ?? id

/** Who writes the proposal: the post that noticed the issue, else Event Control's dispatcher on its behalf. */
export function proposerOf(store: Store, issue: Issue): Post | null {
  return issue.chain.noticed_by ?? findPost(store, 'Operator incidente') ?? findPost(store, 'Dispecer radio')
}

/** Whether a post may decide on an issue: it is above whoever notices it, or the live procedure of the issue names it. */
export function mayDecide(store: Store, issue: Issue, postId: string): boolean {
  const proposer = proposerOf(store, issue)
  return proposer !== null && checkDecider(store, { proposed_by_post_id: proposer.id, procedure_id: issue.procedure_id, where_work_point_id: issue.work_point_id }, postId).ok
}

/** The post a console session (the owner, an organiser) acts as: the one the chain says decides. */
export const defaultDecider = (issue: Issue): string | null => issue.chain.decides?.id ?? null

export interface TakenAction {
  decision: Decision
  handled: HandledIssue
  issue: Issue
  task_ids: string[]
}

const LEVER_OF: Partial<Record<ActionKind, LeverKind>> = { anunt: 'anunt', volum_redus: 'volum_redus', deschide_trecere: 'deschide_trecere', deschide_culoar: 'deschide_culoar', cheama_service: 'service' }

function addTasks(store: Store, title: string, action: Action, destination: string, now: Date): string[] {
  const ids: string[] = []
  for (const p of action.people) {
    const id = `task:control-${nextControlId(store, 'sarcina')}`
    const run = simRunOf(store)
    const task: Task = { id, title, owner: `${p.title}, ${p.holder}`, due_at: localPlus(now, Math.max(action.minutes, 5)), source: {}, status: 'de_facut', work_point_id: destination, ...(run !== undefined ? { sim_run: run } : {}) }
    store.tasks.set(id, task)
    append(store, { type: 'task.created', actor: null, subject: id, data: { work_point_id: destination, title }, synthetic: true }, now)
    ids.push(id)
  }
  return ids
}

/** Writes the small modifier an action means, and the tasks for the people it sends. Returns the ids of the tasks. */
function applyAction(store: Store, issue: Issue, action: Action, byPostId: string, now: Date): string[] {
  let state: ControlState = prune(controlState(store), now)
  const until = plus(now, action.minutes)
  const started_at = now.toISOString()
  const dest = action.target_work_point_id
  let tasks: string[] = []
  if (action.kind === 'trimite_echipa') {
    // each person gets a request: a real one when their `/eu` page is open, else a simulated answer by the clock; the walk starts at the answer
    const by = store.posts.get(byPostId)
    createRequests(store, { people: action.people.map((p) => ({ post_id: p.post_id, from_work_point_id: p.from_work_point_id })), to_work_point_id: dest, issue_key: issue.key, by_post_id: byPostId, by_label: by ? `${by.title}, ${by.holder}` : 'Event Control', minutes: action.minutes }, now)
    state = prune(controlState(store), now)
    tasks = addTasks(store, `Mergi la ${nameOf(store, dest)} și ajută la degajarea fluxului`, action, dest, now)
  } else if (action.kind === 'reaprovizionare') {
    state = { ...state, stock_refills: [...state.stock_refills, { id: nextControlId(store, 'marfa'), work_point_id: dest, at: until, amount: EFFECTS.reaprovizionare.amount }] }
    tasks = addTasks(store, `Du marfă la ${nameOf(store, dest)}`, action, dest, now)
  } else {
    const kind = LEVER_OF[action.kind]
    if (kind) {
      const life = kind === 'service' ? 15 : action.minutes
      state = { ...state, levers: [...state.levers, { id: nextControlId(store, 'parghie'), kind, work_point_id: dest, started_at, until: plus(now, life), issue_key: issue.key }] }
    }
    if (action.kind === 'cheama_service') tasks = addTasks(store, `Verifică ${nameOf(store, dest)} și pune blocul din nou în funcțiune`, action, dest, now)
  }
  writeControl(store, state)
  return tasks
}

/**
 * Somebody acts on an issue. One decision is written through the same functions as any other (proposed by the post that noticed, decided
 * by `byPostId`, who must be above it in the chain or named by the procedure, else `NOT_ENTITLED`), the small modifier is written to the
 * state, the posts that are sent get tasks, and the journal and the live events carry the work points involved. Nothing runs without a person.
 */
export function takeAction(store: Store, issueKey: string, actionKind: string, byPostId: string, now: Date, scope: Scope | null = null): Result<TakenAction> {
  if (scope && !issueAllowed(store, scope, issueKey, now)) return fail('NEAUTORIZAT', 'Problema aceasta nu ține de partea ta din organizație.')
  if (!isActionKind(actionKind)) return fail('ACTION_UNKNOWN', 'Acțiunea nu există.')
  const issue = issuesAt(store, now, telemetryTrace(store, now)).find((i) => i.key === issueKey)
  if (!issue) return fail('ISSUE_NOT_FOUND', 'Problema nu mai e activă: s-a rezolvat între timp sau nu există.')
  const action = issue.suggested_actions.find((a) => a.kind === actionKind)
  if (!action) return fail('ACTION_NOT_AVAILABLE', 'Acțiunea aceasta nu se poate face acum la această problemă.')
  const first = handledOpen(store, issueKey) === null
  const done = perform(store, issue, action, byPostId, now, null)
  if (!done.ok) return done
  const { decision, task_ids: taskIds, proposer } = done.value

  const places = [...new Set([issue.work_point_id, action.target_work_point_id, ...action.people.map((p) => p.from_work_point_id)])]
  if (first) append(store, { type: 'control.issue_opened', actor: proposer.id, subject: `issue:${issue.key}`, data: { issue_key: issue.key, kind: issue.kind, severity: issue.severity, headline: issue.headline, work_point_id: issue.work_point_id, work_point_ids: [issue.work_point_id] }, synthetic: true }, now)
  append(store, { type: 'control.action_taken', actor: byPostId, subject: `issue:${issue.key}`, data: { issue_key: issue.key, kind: issue.kind, action: action.kind, label: action.label, effect: action.effect, decision_id: decision.id, work_point_id: issue.work_point_id, work_point_ids: places, people: action.people.length }, synthetic: true }, now)

  const state = controlState(store)
  const previous = state.handled.find((h) => h.key === issueKey && h.resolved_at === null)
  const handled: HandledIssue = { key: issueKey, kind: issue.kind, work_point_id: issue.work_point_id, action: action.kind, decision_id: decision.id, by_post_id: byPostId, at: now.toISOString(), resolved_at: null, task_ids: [...(previous?.task_ids ?? []), ...taskIds] }
  writeControl(store, { ...state, handled: [...state.handled.filter((h) => !(h.key === issueKey && h.resolved_at === null)), handled] })
  return { ok: true, value: { decision, handled, issue, task_ids: taskIds } }
}

/** The note a decision carries when it was taken on the forecast's recommendation. */
export const FORECAST_NOTE = 'la recomandarea prognozei'

/**
 * The shared core of acting on an issue or on a forecast alert: the decision is proposed by the post that notices and decided by `byPostId`
 * (who must be above it in the chain or named by the procedure), the small modifier is written, the people sent get tasks. With `forecastNote`
 * the decision says it came from the forecast. Writes no issue record: that is `takeAction`'s job, and a forecast alert is not an issue.
 */
export function perform(store: Store, issue: Issue, action: Action, byPostId: string, now: Date, forecastNote: string | null): Result<{ decision: Decision; task_ids: string[]; proposer: Post }> {
  const proposer = proposerOf(store, issue)
  if (!proposer) return fail('NO_PROPOSER', 'Nu există niciun post care să scrie propunerea.')
  const decider = checkDecider(store, { proposed_by_post_id: proposer.id, procedure_id: issue.procedure_id, where_work_point_id: issue.work_point_id }, byPostId)
  if (!decider.ok) return decider
  const proposal = proposeDecision(
    store,
    {
      what: issue.headline,
      where_work_point_id: issue.work_point_id,
      proposed_by_post_id: proposer.id,
      // the words follow the source the numbers come from at this moment; the record keeps the source itself too (`data_source`)
      based_on: forecastNote ? `Event Control (${sourceWords(store)}), prognoza: „${issue.headline}”, ${forecastNote}.` : `Event Control (${sourceWords(store)}), problema „${issue.headline}”, deschisă din ${issue.since.slice(11, 16)}.`,
      options: [
        { label: action.label, consequence: action.effect },
        { label: 'Nu face nimic acum', consequence: forecastNote ? 'Așteptăm să vedem dacă prognoza se adeverește.' : 'Problema rămâne deschisă și o urmărim mai departe.' },
      ],
      informed_post_ids: [...issue.chain.coordinates_with, ...issue.chain.informed].map((p) => p.id),
      procedure_id: issue.procedure_id,
    },
    now,
  )
  if (!proposal.ok) return proposal
  const taskIds = applyAction(store, issue, action, byPostId, now)
  const decided = decide(store, proposal.value.id, { decided_by_post_id: byPostId, chosen: action.label, why: forecastNote ? `Hotărât din Event Control, ${forecastNote}: ${action.effect}.` : `Hotărât din Event Control: ${action.effect}.`, changed: action.effect, tasks: taskIds.map((id) => store.tasks.get(id)?.title ?? id) }, now)
  if (!decided.ok) return decided
  return { ok: true, value: { decision: decided.value, task_ids: taskIds, proposer } }
}

/**
 * Writes down which issues somebody acted on have gone since (the telemetry is under the threshold again): the journal says so and the
 * tasks of the people sent are marked done. Called from the places that write anyway, never from a poll. Returns how many it settled.
 */
export function settleControl(store: Store, now: Date, only: { key: string; scope: Scope } | null = null): number {
  if (only && !issueAllowed(store, only.scope, only.key, now)) return 0
  const state = controlState(store)
  const open = state.handled.filter((h) => h.resolved_at === null && (only === null || h.key === only.key))
  if (open.length === 0) return 0
  const active = new Set(issuesAt(store, now, telemetryTrace(store, now)).map((i) => i.key))
  const gone = open.filter((h) => !active.has(h.key))
  if (gone.length === 0) return 0
  const handled = state.handled.map((h) => (gone.includes(h) ? { ...h, resolved_at: now.toISOString() } : h))
  writeControl(store, prune({ ...state, handled }, now))
  for (const h of gone) {
    for (const id of h.task_ids) {
      const task = store.tasks.get(id)
      if (task && task.status !== 'facut') {
        store.tasks.set(id, { ...task, status: 'facut' })
        append(store, { type: 'task.status', actor: h.by_post_id, subject: id, data: { from: task.status, to: 'facut' }, synthetic: true }, now)
      }
    }
    append(store, { type: 'control.issue_resolved', actor: h.by_post_id, subject: `issue:${h.key}`, data: { issue_key: h.key, kind: h.kind, work_point_id: h.work_point_id, work_point_ids: [h.work_point_id], decision_id: h.decision_id }, synthetic: true }, now)
  }
  return gone.length
}

/** Starts a surge of people towards a sector, as the director's scenario plays it. `alreadyMinutes`: the crowd has been gathering for that long, so the surge is already at its height. */
export function startSurge(store: Store, sectorId: string, strength: number, now: Date, alreadyMinutes = 0): Result<{ id: string }> {
  const sector = store.workPoints.get(sectorId)
  if (!sector || sector.kind !== 'sector') return fail('SECTOR_NOT_FOUND', `Sectorul ${sectorId} nu există.`)
  if (!Number.isFinite(strength) || strength <= 0 || strength > 1) return fail('BAD_STRENGTH', 'Puterea șuvoiului trebuie să fie între 0 și 1.')
  const id = nextControlId(store, 'suvoi')
  const state = prune(controlState(store), now)
  writeControl(store, { ...state, surges: [...state.surges, { id, sector_id: sectorId, started_at: new Date(now.getTime() - alreadyMinutes * MIN).toISOString(), strength }] })
  append(store, { type: 'control.surge_started', actor: 'regie', subject: `sector:${sectorId}`, data: { work_point_id: sectorId, work_point_ids: [sectorId], strength }, synthetic: true }, now)
  return { ok: true, value: { id } }
}

/** Moves the clock the telemetry follows (the demo clock), in minutes. 0 puts it back on the real time. */
export function setControlClock(store: Store, offsetMinutes: number, now: Date): Result<ControlState> {
  if (!Number.isFinite(offsetMinutes) || Math.abs(offsetMinutes) > 24 * 60) return fail('BAD_OFFSET', 'Decalajul trebuie să fie de cel mult 24 de ore.')
  const state = controlState(store)
  const next = { ...state, clock_offset_min: Math.round(offsetMinutes) }
  if (next.clock_offset_min !== state.clock_offset_min) {
    writeControl(store, next)
    append(store, { type: 'control.clock_set', actor: 'organizator:demo', subject: 'control', data: { offset_minutes: next.clock_offset_min }, synthetic: true }, now)
  }
  return { ok: true, value: next }
}

/**
 * The demo clock as a day and an hour of the festival: the simulated instant is put inside that festival day (`minute` counts from the midnight
 * that starts the day, so 01:30 of the night after is 1530) and goes on at the pace of the real clock from there. `null` is the real hour.
 */
export function setDemoClock(store: Store, choice: ClockChoice | null, now: Date): Result<ControlState> {
  const state = controlState(store)
  let offset = 0
  if (choice) {
    if (!(FESTIVAL_DAYS as readonly string[]).includes(choice.day)) return fail('BAD_DAY', 'Ziua trebuie să fie una dintre cele cinci zile ale festivalului, 8 până la 12 iulie.')
    if (!Number.isFinite(choice.minute) || choice.minute < DAY_FROM || choice.minute >= DAY_TO) return fail('BAD_HOUR', 'Ora trebuie să fie între 12:00 și 06:00 a doua zi dimineață.')
    offset = Math.round((instantOf(choice.day, Math.round(choice.minute)).getTime() - now.getTime()) / MIN)
  }
  if (offset !== state.clock_offset_min) {
    writeControl(store, { ...state, clock_offset_min: offset })
    append(store, { type: 'control.clock_set', actor: 'organizator:demo', subject: 'control', data: { offset_minutes: offset, ...(choice ? { day: choice.day, minute: Math.round(choice.minute) } : {}) }, synthetic: true }, now)
  }
  return { ok: true, value: controlState(store) }
}

/**
 * „Lucrează de aici”: the instant the screen looks at becomes the present. The demo clock moves by the distance between that instant and the
 * real „acum” (the same `clock_offset_min` the demo clock already is), so every action, every dispatch and every journal line that follows
 * happens at that moment. Only in the simulation: with the Live source the past is recorded history and stays read only. Nothing moves while
 * the `clock_paused` switch holds the clock, and a cursor that is already „acum” changes nothing. The instant is cut to the festival day.
 */
export function anchorClock(store: Store, at: Date, now: Date): Result<ControlState> {
  if (dataSourceOf(store) === 'live') return fail('LIVE_PAST', 'Cu sursa live, trecutul e istoric înregistrat: acolo nu se lucrează. Acțiunile se fac doar în prezent.')
  const target = resolveCursor(store, now, at)
  if (target.mode === 'now') return { ok: true, value: controlState(store) }
  if (store.ops.get('switch:clock_paused')?.on) return fail('CLOCK_PAUSED', 'Ceasul simulării e oprit. Pornește-l din comutatorul „Ceasul simulării oprit” și apoi alege momentul de lucru.')
  // seen from the real clock the viewed instant is that many minutes away; the clock the screens follow moves by the same amount
  const offset = controlState(store).clock_offset_min + Math.round((target.at.getTime() - now.getTime()) / MIN)
  writeControl(store, { ...controlState(store), clock_offset_min: offset })
  append(store, { type: 'control.clock_set', actor: 'organizator:demo', subject: 'control', data: { offset_minutes: offset }, synthetic: true }, now)
  return { ok: true, value: controlState(store) }
}
