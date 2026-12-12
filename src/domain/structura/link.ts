import type { Slot, Task, Transport } from '../logistica/types'
import type { Store } from '../store'
import { slotWorkPointId, stagePointId, taskWorkPointId, transportWorkPointId } from './where'

/** The names the stages of the test programme had before the structure took the names from the document. */
const LEGACY_STAGE: Record<string, string> = {
  'Scena Mare': 'Scenă 1',
  'Scena Mică': 'Scenă 2',
  'Beach, Please! Stage': 'Scenă 1',
  'Essence Stage': 'Scenă 2',
}

/** What an older save may still carry: the link of the first structure, which is gone. */
type Legacy<T> = T & { place_id?: unknown }

const withoutLegacy = <T extends object>(value: Legacy<T>): T => {
  const { place_id, ...rest } = value
  void place_id
  return rest as T
}

/**
 * Ties the programme to the work points: every slot learns its work point (a stage from an older save takes its new name and
 * loses the link of the first structure), every transport and task whose work point is clear carries it. Idempotent: it writes
 * only what is not as it should be, so a store that is current does not change.
 */
export function linkProgramme(store: Store): void {
  for (const slot of [...store.slots.values()]) {
    const stage = LEGACY_STAGE[slot.stage] ?? slot.stage
    const renamed = stage !== slot.stage ? { ...slot, stage } : slot
    const point = slotWorkPointId(store, renamed) ?? stagePointId(store, stage)
    const stale = 'place_id' in slot
    // the stage of an act always reads as the work point's display name
    const shown = point ? (store.workPoints.get(point)?.display_name ?? stage) : stage
    if (!stale && shown === slot.stage && (point === null || slot.work_point_id === point)) continue
    const next: Slot = { ...withoutLegacy<Slot>({ ...renamed, stage: shown } as Legacy<Slot>), ...(point ? { work_point_id: point } : {}) }
    store.slots.set(slot.id, next)
  }
  for (const t of [...store.transports.values()]) {
    const from = LEGACY_STAGE[t.from] ?? t.from
    const point = transportWorkPointId(store, t)
    const stale = 'place_id' in t
    if (!stale && from === t.from && (point === null || t.work_point_id === point)) continue
    store.transports.set(t.id, { ...withoutLegacy<Transport>({ ...t, from } as Legacy<Transport>), ...(point ? { work_point_id: point } : {}) })
  }
  for (const t of [...store.tasks.values()]) {
    const point = taskWorkPointId(store, t)
    const stale = 'place_id' in t
    if (!stale && (point === null || t.work_point_id === point)) continue
    store.tasks.set(t.id, { ...withoutLegacy<Task>(t as Legacy<Task>), ...(point ? { work_point_id: point } : {}) })
  }
}
