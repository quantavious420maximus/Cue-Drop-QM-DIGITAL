import { newestFirst, operationalJournal } from '../journal'
import { signalsToday } from '../consola/signals'
import type { Signal } from '../consola/types'
import { showEvent } from '../live/format'
import { listSlots, listTasks, listTransports } from '../logistica/program'
import { dayOf } from '../logistica/time'
import type { Slot, Task, Transport } from '../logistica/types'
import type { Store } from '../store'
import type { JournalEvent } from '../types'
import { decisionsOf } from './decisions'
import { onDuty } from './duty'
import { eventWorkPointId, slotWorkPointId, taskWorkPointId, transportWorkPointId } from './where'
import type { Decision, Department, Post, WorkPoint } from './types'

export interface Badge {
  /** Open signals about the work point. */
  signals: number
  /** Open tasks about it that are not already one of those signals. */
  tasks: number
  total: number
}

export interface StageProgramme {
  /** Every act of the stage, in time order. */
  slots: Slot[]
  today: Slot[]
  current: Slot | null
  next: Slot | null
}

export interface PointEvent {
  id: string
  at: string
  type: string
  title: string
  detail: string
}

export interface DepartmentPosts {
  /** Null for the directors of directions, who belong to no department. */
  department: Department | null
  posts: Post[]
}

export interface WorkPointView {
  work_point: WorkPoint
  /** Every post of the work point, grouped by department. */
  groups: DepartmentPosts[]
  posts_total: number
  /** The posts on duty here now. */
  on_duty: Post[]
  /** Only for a stage. */
  programme: StageProgramme | null
  transports: Transport[]
  tasks: Task[]
  signals: Signal[]
  /** The newest decisions taken here. */
  decisions: Decision[]
  events: PointEvent[]
  /** The contracts whose rules produced this work point's tasks. */
  documents: { id: string; name: string }[]
  badge: Badge
}

/** The wall-clock time the programme uses, taken from `now` as it is. */
const localNow = (now: Date): string => now.toISOString().slice(0, 16)

const TASK_SIGNAL = 'logistica:sarcina:'
const EVENT_LIMIT = 8

/** The station that serves every bus of the programme: the command building. */
const BUS_STATION = 'central'

const EVENT_LABEL: Record<string, string> = {
  'task.created': 'Sarcină nouă din contract',
  'task.status': 'Sarcină actualizată',
  'slot.moved': 'Program mutat',
  'artist.reported': 'Artistul a anunțat organizatorul',
  'incident.decided': 'Hotărâre luată',
  'incident.resolved': 'Incident rezolvat',
  'workpoint.moved': 'Punct mutat pe teren',
  'workpoint.renamed': 'Punct redenumit',
  'decision.proposed': 'Decizie propusă',
  'decision.taken': 'Decizie luată',
  'decision.superseded': 'Decizie înlocuită',
}

function describeEvent(store: Store, e: JournalEvent): PointEvent {
  const shown = showEvent(store, e, 'organizator', undefined)
  if (shown !== null && shown !== 'quiet') return { id: e.id, at: e.at, type: e.type, title: shown.title, detail: shown.detail }
  return { id: e.id, at: e.at, type: e.type, title: EVENT_LABEL[e.type] ?? e.type, detail: '' }
}

/** The badge of every work point that has one, with the signals worked out once. */
export function workPointBadges(store: Store, now: Date): Map<string, Badge> {
  const signals = signalsToday(store, now)
  const signalIds = new Set(signals.map((s) => s.id))
  const out = new Map<string, Badge>()
  const bump = (id: string, key: 'signals' | 'tasks') => {
    const b = out.get(id) ?? { signals: 0, tasks: 0, total: 0 }
    b[key]++
    b.total++
    out.set(id, b)
  }
  for (const s of signals) if (s.work_point_id && store.workPoints.has(s.work_point_id)) bump(s.work_point_id, 'signals')
  for (const t of listTasks(store)) {
    const point = taskWorkPointId(store, t)
    if (t.status === 'de_facut' && point && !signalIds.has(`${TASK_SIGNAL}${t.id}`)) bump(point, 'tasks')
  }
  return out
}

function programmeOf(store: Store, id: string, now: Date): StageProgramme {
  const here = localNow(now)
  const slots = listSlots(store).filter((s) => slotWorkPointId(store, s) === id)
  const live = slots.filter((s) => s.change?.kind !== 'anulat')
  return {
    slots,
    today: slots.filter((s) => s.day === dayOf(here)),
    current: live.find((s) => s.starts_at <= here && here < s.ends_at) ?? null,
    next: live.find((s) => s.starts_at > here) ?? null,
  }
}

/** Everything the organiser wants to know about one work point, or null when there is no such work point. */
export function workPointView(store: Store, id: string, now: Date): WorkPointView | null {
  const work_point = store.workPoints.get(id)
  if (!work_point) return null

  const here = [...store.posts.values()].filter((p) => p.work_point_id === id && store.departments.get(p.department_id ?? '')?.enabled !== false)
  const byDepartment = new Map<string | null, Post[]>()
  for (const p of here) byDepartment.set(p.department_id, [...(byDepartment.get(p.department_id) ?? []), p])
  const groups: DepartmentPosts[] = [...byDepartment.entries()]
    .map(([departmentId, posts]) => ({ department: departmentId ? (store.departments.get(departmentId) ?? null) : null, posts }))
    .sort((a, b) => (a.department?.code ?? '00').localeCompare(b.department?.code ?? '00'))
  const dutyIds = new Set(onDuty(store, now).filter((p) => p.work_point_id === id).map((p) => p.id))

  const tasksHere = listTasks(store).filter((t) => taskWorkPointId(store, t) === id)
  const signals = signalsToday(store, now).filter((s) => s.work_point_id === id)
  const signalIds = new Set(signals.map((s) => s.id))
  const open = tasksHere.filter((t) => t.status === 'de_facut')
  const extra = open.filter((t) => !signalIds.has(`${TASK_SIGNAL}${t.id}`)).length
  const documentNames = new Set(tasksHere.map((t) => t.source.document).filter((d): d is string => !!d))

  return {
    work_point,
    groups,
    posts_total: here.length,
    on_duty: here.filter((p) => dutyIds.has(p.id)),
    programme: work_point.kind === 'scena' ? programmeOf(store, id, now) : null,
    transports: listTransports(store).filter((t) => id === BUS_STATION || transportWorkPointId(store, t) === id),
    tasks: open,
    signals,
    decisions: decisionsOf(store, { work_point_id: id, limit: 10 }),
    // the latest by the moment they happened (the journal is in the order they were written, which seeded history does not follow)
    events: newestFirst(operationalJournal(store).filter((e) => eventWorkPointId(store, e) === id && Date.parse(e.at) <= now.getTime()))
      .slice(0, EVENT_LIMIT)
      .map((e) => describeEvent(store, e)),
    documents: [...store.documents.values()].filter((d) => documentNames.has(d.name)).map((d) => ({ id: d.id, name: d.name })),
    badge: { signals: signals.length, tasks: extra, total: signals.length + extra },
  }
}
