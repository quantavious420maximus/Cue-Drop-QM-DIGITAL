import { controlState } from '../control/state'
import type { Store } from '../store'
import type { Severity, Signal } from './types'

/**
 * Several tasks that one decision of Event Control created (five agents sent, one task each), shown as one row with the people under it.
 * The parent is the record the domain already wrote: the handled issue keeps the decision id and the ids of the tasks it made. Nothing is guessed
 * from titles, and a task no decision claims stays a row of its own.
 */
export interface SignalGroup {
  kind: 'group'
  /** `decizie:<decision id>`: stable while the same decision has open tasks. */
  id: string
  decision_id: string
  /** What the decision answered (the issue headline, in Romanian, as the decision record has it). Empty when the record is gone. */
  what: string
  /** The title the tasks share (the decision gives every person the same one). */
  title: string
  /** The most serious of its tasks. */
  severity: Severity
  /** How many of its tasks are past their deadline. */
  late: number
  /** The decisions of the place the issue was at: the decision is one of them. */
  href: string
  work_point_id: string
  /** The tasks, one per person, in the order of the list. */
  children: Signal[]
}

export type SignalRow = { kind: 'single'; signal: Signal } | SignalGroup

const TASK_PREFIX = 'logistica:sarcina:'

/** The id of the task a signal is about, or null when it is not a task. */
export const taskIdOf = (s: Signal): string | null => (s.id.startsWith(TASK_PREFIX) ? s.id.slice(TASK_PREFIX.length) : null)

/** The rows of the list: the signals in their order, the tasks of one decision folded into one row where the first of them stood. A decision with one open task stays a plain row. */
export function groupSignals(store: Store, signals: Signal[]): SignalRow[] {
  const parentOf = new Map<string, { decision_id: string; work_point_id: string }>()
  for (const h of controlState(store).handled) for (const id of h.task_ids) parentOf.set(id, { decision_id: h.decision_id, work_point_id: h.work_point_id })
  const buckets = new Map<string, Signal[]>()
  for (const s of signals) {
    const task = taskIdOf(s)
    const parent = task ? parentOf.get(task) : undefined
    if (!parent) continue
    buckets.set(parent.decision_id, [...(buckets.get(parent.decision_id) ?? []), s])
  }
  const rows: SignalRow[] = []
  const placed = new Set<string>()
  for (const s of signals) {
    const task = taskIdOf(s)
    const parent = task ? parentOf.get(task) : undefined
    const children = parent ? (buckets.get(parent.decision_id) ?? []) : []
    if (!parent || children.length < 2) {
      rows.push({ kind: 'single', signal: s })
      continue
    }
    if (placed.has(parent.decision_id)) continue
    placed.add(parent.decision_id)
    const first = store.tasks.get(taskIdOf(children[0]) ?? '')
    rows.push({
      kind: 'group',
      id: `decizie:${parent.decision_id}`,
      decision_id: parent.decision_id,
      what: store.decisions.get(parent.decision_id)?.what ?? '',
      title: first?.title ?? children[0].title,
      severity: Math.max(...children.map((c) => c.severity)) as Severity,
      late: children.filter((c) => c.severity === 3).length,
      href: `/consola/decizii?punct=${encodeURIComponent(parent.work_point_id)}`,
      work_point_id: parent.work_point_id,
      children,
    })
  }
  return rows
}

/** The figures of the list: the rows a person reads (issues), and the tasks of people among them, counted apart. */
export function rowCounts(rows: SignalRow[]): { issues: number; tasks: number; grouped: number; bySeverity: Record<Severity, number> } {
  const bySeverity: Record<Severity, number> = { 1: 0, 2: 0, 3: 0 }
  let tasks = 0
  let grouped = 0
  for (const r of rows) {
    const sev = r.kind === 'group' ? r.severity : r.signal.severity
    bySeverity[sev] += 1
    if (r.kind === 'group') {
      tasks += r.children.length
      grouped += 1
    } else if (taskIdOf(r.signal)) tasks += 1
  }
  return { issues: rows.length, tasks, grouped, bySeverity }
}

/** One signal per row, for whatever counts the list (the summary of the day): a group stands as its first task, with the group's severity. */
export function rowSignals(store: Store, signals: Signal[]): Signal[] {
  return groupSignals(store, signals).map((r) => (r.kind === 'single' ? r.signal : { ...r.children[0], severity: r.severity }))
}
