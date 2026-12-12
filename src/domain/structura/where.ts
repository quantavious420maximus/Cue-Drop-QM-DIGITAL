import type { Slot, Task, Transport } from '../logistica/types'
import type { Store } from '../store'
import type { JournalEvent } from '../types'

/** The work point a stage is: the one that has the stage's name as its display name, else the one with that name in the document. */
export function stagePointId(store: Store, stage: string): string | null {
  for (const w of store.workPoints.values()) if (w.kind === 'scena' && w.display_name === stage) return w.id
  for (const w of store.workPoints.values()) if (w.kind === 'scena' && w.name === stage) return w.id
  return null
}

/** The work point a slot is on: the link it carries, else the stage that has the slot's stage as its name. */
export function slotWorkPointId(store: Store, slot: Pick<Slot, 'work_point_id' | 'stage'> | undefined | null): string | null {
  if (!slot) return null
  if (slot.work_point_id && store.workPoints.has(slot.work_point_id)) return slot.work_point_id
  return stagePointId(store, slot.stage)
}

/** The work point a task is about: its own tag, else the work point of the slot it hangs on. */
export function taskWorkPointId(store: Store, task: Pick<Task, 'work_point_id' | 'source'>): string | null {
  if (task.work_point_id && store.workPoints.has(task.work_point_id)) return task.work_point_id
  return task.source.slot_id ? slotWorkPointId(store, store.slots.get(task.source.slot_id)) : null
}

/** The work point a transport serves: its own tag, else the work point of the slot it serves. */
export function transportWorkPointId(store: Store, transport: Pick<Transport, 'work_point_id' | 'serves_slot_id'>): string | null {
  if (transport.work_point_id && store.workPoints.has(transport.work_point_id)) return transport.work_point_id
  return transport.serves_slot_id ? slotWorkPointId(store, store.slots.get(transport.serves_slot_id)) : null
}

const str = (v: unknown): string | null => (typeof v === 'string' && v !== '' ? v : null)

/** The work point a journal event is about, or null when it is about none. */
export function eventWorkPointId(store: Store, e: Pick<JournalEvent, 'subject' | 'data'>): string | null {
  const direct = str(e.data.work_point_id)
  if (direct) return store.workPoints.has(direct) ? direct : null
  // the journal writes a slot's subject as `slot:` followed by the slot's own id, which starts with `slot:` too
  const slotId = str(e.data.slot_id) ?? (e.subject.startsWith('slot:') ? e.subject.slice('slot:'.length) : null)
  if (slotId) return slotWorkPointId(store, store.slots.get(slotId))
  const reportId = str(e.data.report_id) ?? (e.subject.startsWith('report:') ? e.subject.slice('report:'.length) : null)
  if (reportId) {
    const report = store.reports.get(reportId)
    if (report) return slotWorkPointId(store, store.slots.get(report.slot_id))
  }
  if (e.subject.startsWith('task:')) {
    const task = store.tasks.get(e.subject)
    if (task) return taskWorkPointId(store, task)
  }
  return null
}

/** Every work point a journal event names: the list it carries (`work_point_ids`), else the one `eventWorkPointId` finds. */
export function eventWorkPointIds(store: Store, e: Pick<JournalEvent, 'subject' | 'data'>): string[] {
  const list = e.data.work_point_ids
  if (Array.isArray(list)) {
    const known = [...new Set(list.filter((x): x is string => typeof x === 'string' && store.workPoints.has(x)))]
    if (known.length > 0) return known
  }
  const one = eventWorkPointId(store, e)
  return one ? [one] : []
}
