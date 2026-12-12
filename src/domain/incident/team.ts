import { append } from '../journal'
import type { Store } from '../store'
import type { ArtistReport, Result, Team, TeamTask, TeamTaskStatus } from './types'

const notFound = (id: string): Result<never> => ({ ok: false, errors: [{ code: 'TASK_NOT_FOUND', message: `Sarcina ${id} nu există.` }] })

export function listTeamTasks(store: Store, filter: { team?: Team; report_id?: string } = {}): TeamTask[] {
  return [...store.teamTasks.values()]
    .filter((t) => (!filter.team || t.team === filter.team) && (!filter.report_id || t.report_id === filter.report_id))
    .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id))
}

/** How many tasks of the report are done, out of how many. */
export function reportProgress(store: Store, reportId: string): { done: number; total: number } {
  const tasks = listTeamTasks(store, { report_id: reportId })
  return { done: tasks.filter((t) => t.status === 'gata').length, total: tasks.length }
}

function move(store: Store, id: string, to: TeamTaskStatus, by: string, now: Date): Result<TeamTask> {
  const task = store.teamTasks.get(id)
  if (!task) return notFound(id)
  if (task.status === to || task.status === 'gata') return { ok: true, value: task }
  const report = store.reports.get(task.report_id)
  const next: TeamTask = { ...task, status: to, taken_by: task.taken_by ?? by, done_at: to === 'gata' ? now.toISOString() : null }
  store.teamTasks.set(id, next)
  append(store, { type: 'team.task_status', actor: by, subject: `team:${task.team}`, data: { task_id: id, report_id: task.report_id, team: task.team, title: task.title, from: task.status, to, act: report?.act ?? '' }, synthetic: true }, now)
  if (to === 'gata' && report && report.status === 'in_lucru' && reportProgress(store, report.id).done === reportProgress(store, report.id).total) {
    const resolved: ArtistReport = { ...report, status: 'rezolvat' }
    store.reports.set(report.id, resolved)
    append(store, { type: 'incident.resolved', actor: by, subject: `report:${report.id}`, data: { report_id: report.id, act: report.act, act_name: report.act_name }, synthetic: true }, now)
  }
  return { ok: true, value: next }
}

/** „Am preluat”. Taking a task twice, or one that is done, changes nothing. */
export const takeTeamTask = (store: Store, id: string, by: string, now: Date): Result<TeamTask> => move(store, id, 'preluat', by, now)

/** „Gata”. When it was the last open task of the incident, the report becomes resolved and its signal goes. */
export const finishTeamTask = (store: Store, id: string, by: string, now: Date): Result<TeamTask> => move(store, id, 'gata', by, now)
