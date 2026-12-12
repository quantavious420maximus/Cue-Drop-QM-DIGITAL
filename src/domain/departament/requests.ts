import { isAll, type Scope } from '../control/scope'
import { standInFor, stepsFor, type HandoffStep } from '../mesaje/handoffs'
import { handoffRow, type HandoffRow } from '../mesaje/views'
import { isOpenStatus, type Handoff, type HandoffStatus } from '../mesaje/types'
import type { Store } from '../store'
import { mayOpenDepartment, headPostOf } from './access'

/**
 * A request between two departments is a handoff (`predare`) of the messages: the same record, the same thread, the same history. What this file adds is the
 * four words the departments use for it and who may move it. Nothing here writes: the moves are `advanceHandoff` and `createHandoff`.
 */
export const REQUEST_STATES = ['trimisa', 'acceptata', 'facuta', 'refuzata'] as const
export type RequestState = (typeof REQUEST_STATES)[number]

/** Sent (`trimisa`), accepted (`primita`, and `in_lucru` when the other department marked it as being worked), done (`inchisa`), refused (`refuzata`, always with a reason). */
export function requestState(status: HandoffStatus): RequestState {
  switch (status) {
    case 'trimisa':
      return 'trimisa'
    case 'primita':
    case 'in_lucru':
      return 'acceptata'
    case 'inchisa':
      return 'facuta'
    case 'refuzata':
      return 'refuzata'
  }
}

/** The moves a request offers: accept it, mark it done, refuse it with a reason. (`in_lucru` stays in the messages' own screen.) */
export const REQUEST_MOVES = ['primeste', 'inchide', 'refuza'] as const satisfies readonly HandoffStep[]
export type RequestMove = (typeof REQUEST_MOVES)[number]

export interface RequestRow extends HandoffRow {
  state: RequestState
  /** `received`: it is addressed to this department; `sent`: this department wrote it. */
  side: 'received' | 'sent'
  /** The moves the session may make on it now (accept, done, refuse): only for the head of the receiving department, and the organiser acting as that head. */
  moves: RequestMove[]
}

const isMove = (s: HandoffStep): s is RequestMove => (REQUEST_MOVES as readonly string[]).includes(s)

/** Whether a handoff is a request between departments: it goes to a department, not to one post. */
export const isRequest = (h: Handoff): boolean => h.kind === 'predare' && h.to_department_id !== null && h.from_department_id !== null

/** The post that decides a request for the receiving department, as this session: its own head post, or, for the owner and the organiser, the head of the receiving department. */
export function decidingPost(store: Store, scope: Scope, h: Handoff): string | null {
  if (scope.post_id && !(isAll(scope) && standInFor(store, h))) return scope.post_id
  if (!isAll(scope) || !h.to_department_id) return null
  // a department with no head post has nobody to answer: the organiser answers in the name of its most senior post (the history says it was a stand-in)
  return headPostOf(store, h.to_department_id)?.id ?? standInFor(store, h)?.id ?? null
}

/**
 * The moves this session may make on a request. Empty unless the request is open and the session is the head of the receiving department (or the organiser
 * or the owner, who act as that head). A plain post of the receiving department reads the request and has none.
 */
export function movesOf(store: Store, scope: Scope | null, h: Handoff): RequestMove[] {
  if (!scope || !isRequest(h)) return []
  const by = decidingPost(store, scope, h)
  return by ? stepsFor(store, h, by, scope).filter(isMove) : []
}

const when = (h: Handoff): string => h.updated_at

/**
 * The requests of one department, received and sent. Open ones first (most urgent term first), then the ones that were answered, newest first. Empty for a
 * department the session may not open. A pure read.
 */
export function departmentRequests(store: Store, scope: Scope | null, departmentId: string): { received: RequestRow[]; sent: RequestRow[] } {
  if (!scope || !mayOpenDepartment(store, scope, departmentId)) return { received: [], sent: [] }
  const rows = [...store.handoffs.values()]
    .filter((h) => isRequest(h) && (h.to_department_id === departmentId || h.from_department_id === departmentId))
    .map((h): RequestRow => {
      const side = h.to_department_id === departmentId ? 'received' : 'sent'
      const base = handoffRow(store, scope, { handoff: h, direction: side === 'received' ? 'incoming' : 'outgoing' })
      return { ...base, state: requestState(h.status), side, moves: movesOf(store, scope, h) }
    })
  const order = (a: RequestRow, b: RequestRow): number => {
    const ao = isOpenStatus(a.status)
    const bo = isOpenStatus(b.status)
    if (ao !== bo) return ao ? -1 : 1
    if (ao) return a.due.localeCompare(b.due) || a.id.localeCompare(b.id)
    return when(store.handoffs.get(b.id) as Handoff).localeCompare(when(store.handoffs.get(a.id) as Handoff)) || b.id.localeCompare(a.id)
  }
  rows.sort(order)
  return { received: rows.filter((r) => r.side === 'received'), sent: rows.filter((r) => r.side === 'sent') }
}
