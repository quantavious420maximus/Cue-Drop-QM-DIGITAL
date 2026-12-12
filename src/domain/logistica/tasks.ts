import { append } from '../journal'
import type { Store } from '../store'
import type { Rule } from '../types'
import { eventStart, listSlots, listTasks } from './program'
import { addDays, dayOf } from './time'
import type { Result, Task } from './types'

const CONTRACT_PREFIX = 'Contract'
const DEFAULT_OWNER = 'Producție'

export const taskIdFor = (ruleId: string): string => `task:${ruleId}`

/** When the rule's deadline falls, as a local time at midnight, or null when it cannot be worked out. */
function dueOf(rule: Rule, documentDay: string, start: string | null): string | null {
  const value = rule.value.trim()
  const days = /^(\d+) zile$/.exec(value)
  if (days) {
    const n = Number(days[1])
    // „cu N zile înainte": counted back from the start of the event. „în termen de N zile": counted on from the document.
    if (/înainte/iu.test(rule.source_sentence)) return start ? `${addDays(dayOf(start), -n)}T00:00` : null
    return `${addDays(documentDay, n)}T00:00`
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return `${value}T00:00`
  const noYear = /^(\d{2})\.(\d{2})$/.exec(value)
  if (noYear && start) return `${dayOf(start).slice(0, 4)}-${noYear[2]}-${noYear[1]}T00:00`
  return null
}

/**
 * One task per confirmed deadline rule that came from a document whose name starts with „Contract”.
 * Idempotent: a task that exists is returned as it is, so a status or a date changed since stays changed.
 */
export function tasksFromContracts(store: Store, now: Date): Task[] {
  const start = eventStart(store)
  const documents = new Map([...store.documents.values()].map((d) => [d.name, d]))
  const slots = listSlots(store)
  const out: Task[] = []
  for (const rule of store.rules.values()) {
    const doc = documents.get(rule.document)
    if (!doc || !doc.name.startsWith(CONTRACT_PREFIX) || rule.confirmed_by === null || !rule.key.endsWith('.deadline')) continue
    const id = taskIdFor(rule.id)
    const existing = store.tasks.get(id)
    if (existing) {
      out.push(existing)
      continue
    }
    const due = dueOf(rule, doc.uploaded_at.slice(0, 10), start)
    if (due === null) continue
    const supplier = [...store.suppliers.values()].find((s) => doc.name.includes(s.name) || doc.text.includes(s.name))
    const slot = slots.find((s) => rule.source_sentence.includes(s.act))
    const task: Task = {
      id,
      title: rule.statement.length > 140 ? `${rule.statement.slice(0, 137)}…` : rule.statement,
      owner: supplier?.name ?? DEFAULT_OWNER,
      due_at: due,
      source: { rule_id: rule.id, document: doc.name, ...(slot ? { slot_id: slot.id } : {}) },
      status: 'de_facut',
    }
    store.tasks.set(id, task)
    append(store, { type: 'task.created', actor: null, subject: id, data: { rule_id: rule.id, due_at: due }, synthetic: doc.dataset === 'inventat' }, now)
    out.push(task)
  }
  return out.sort((a, b) => a.due_at.localeCompare(b.due_at) || a.id.localeCompare(b.id))
}

/** Marks a task done or open again. Unknown ids and unknown statuses come back as errors. */
export function setTaskStatus(store: Store, id: string, status: string, by: string, now: Date): Result<Task> {
  const task = store.tasks.get(id)
  if (!task) return { ok: false, errors: [{ code: 'TASK_NOT_FOUND', message: `Sarcina ${id} nu există.` }] }
  if (status !== 'de_facut' && status !== 'facut') return { ok: false, errors: [{ code: 'BAD_STATUS', message: 'Starea trebuie să fie „de_facut” sau „facut”.' }] }
  if (task.status === status) return { ok: true, value: task }
  const next: Task = { ...task, status }
  store.tasks.set(id, next)
  append(store, { type: 'task.status', actor: by, subject: id, data: { from: task.status, to: status }, synthetic: true }, now)
  return { ok: true, value: next }
}

export { listTasks }
