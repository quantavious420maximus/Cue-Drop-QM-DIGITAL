import { impactSentence } from '../domain/logistica/impact-text'
import { applyMove, previewMove } from '../domain/logistica/move'
import { notificationsFor } from '../domain/logistica/notify'
import { eventDays, listSlots, listSuppliers, listTransports } from '../domain/logistica/program'
import { setTaskStatus, tasksFromContracts } from '../domain/logistica/tasks'
import type { Impact, Result, Task } from '../domain/logistica/types'
import type { Store } from '../domain/store'

/** Who acts in the demo; there is no login. */
export const DEMO_PLANNER = 'organizator:demo'

const errorsOf = (r: Result<unknown>) => (r.ok ? [] : r.errors)

function mapTask(store: Store, t: Task) {
  const rule = t.source.rule_id ? store.rules.get(t.source.rule_id) : undefined
  return {
    ...t,
    source: { rule_id: t.source.rule_id ?? null, document: t.source.document ?? null, slot_id: t.source.slot_id ?? null, source_sentence: rule?.source_sentence ?? null },
  }
}

function mapImpact(store: Store, i: Impact) {
  return { ...i, tasks: i.tasks.map((t) => mapTask(store, t)), sentence: impactSentence(i) }
}

/** Thin resolvers for Logistică. Unknown ids and bad times come back as user_errors, never as exceptions. */
export function createLogisticaResolvers(store: Store, now: () => Date) {
  return {
    Query: {
      scena_programme: () => ({ days: eventDays(store) ? [...new Set(listSlots(store).map((s) => s.day))] : [], slots: listSlots(store), suppliers: listSuppliers(store), transports: listTransports(store) }),
      scena_tasks: (_: unknown, a: { status?: string | null }) => {
        tasksFromContracts(store, now())
        return [...store.tasks.values()]
          .filter((t) => !a.status || t.status === a.status)
          .sort((x, y) => x.due_at.localeCompare(y.due_at) || x.id.localeCompare(y.id))
          .map((t) => mapTask(store, t))
      },
      scena_notifications: (_: unknown, a: { barcode: string }) => notificationsFor(store, a.barcode),
    },
    Mutation: {
      scena_previewMove: (_: unknown, a: { slotId: string; newStartsAt: string }) => {
        const r = previewMove(store, a.slotId, a.newStartsAt)
        return { impact: r.ok ? mapImpact(store, r.value) : null, user_errors: errorsOf(r) }
      },
      scena_applyMove: (_: unknown, a: { slotId: string; newStartsAt: string }) => {
        const r = applyMove(store, a.slotId, a.newStartsAt, DEMO_PLANNER, now())
        return r.ok
          ? { slot: r.value.slot, impact: mapImpact(store, r.value.impact), notified: r.value.notifications.length, fans_notified: r.value.fans_notified, user_errors: [] }
          : { slot: null, impact: null, notified: 0, fans_notified: 0, user_errors: r.errors }
      },
      scena_setTaskStatus: (_: unknown, a: { id: string; status: string }) => {
        const r = setTaskStatus(store, a.id, a.status, DEMO_PLANNER, now())
        return { task: r.ok ? mapTask(store, r.value) : null, user_errors: errorsOf(r) }
      },
    },
  }
}
