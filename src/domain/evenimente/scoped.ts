import type { Collection, Store } from '../store'
import { type Editor, type Op, type StructureStore } from '../structura/builder/model'
import { performOp } from '../structura/builder/ops'
import { reduced, templateById } from '../structura/builder/templates'
import type { Department, Direction, Post, SubDepartment, WorkPoint } from '../structura/types'
import type { OameniState } from '../oameni/types'
import type { TerenState } from '../teren/types'
import { eventOfLink } from './link'
import { LOCAL_COUNTERS, type EventRecord } from './types'

/** The structure of a template with every post empty: the invented holders of the demo organigram are not people of a new event. */
interface Structure {
  directions: Map<string, Direction>
  departments: Map<string, Department>
  subdepartments: Map<string, SubDepartment>
  posts: Map<string, Post>
  workPoints: Map<string, WorkPoint>
}

const EMPTY: Structure = { directions: new Map(), departments: new Map(), subdepartments: new Map(), posts: new Map(), workPoints: new Map() }
const built = new Map<string, Structure>()
const MAX_BUILT = 24

/** The organiser edits the structure of a prepared event whole (the same rights the builder gives them). */
const EDITOR: Editor = { by: 'organizator', label: 'Organizator', scope: 'all' }

/**
 * The structure of a template with the edits made on it, as the builder's model (the invented holders still on it, a fresh copy every time): the one the
 * edits are tried on. The edits are the builder's own operations, replayed in order; one that no longer applies (there should be none: each applied when it was made) is skipped.
 */
export function modelOf(templateId: string | null, edits: readonly Op[] = []): StructureStore | null {
  const t = templateId ? templateById(templateId) : undefined
  if (!t) return null
  const model = reduced(t)
  for (const op of edits) performOp(model, op, EDITOR, { now: new Date(0) })
  return model
}

/**
 * The structure of a template, with the event's edits on it: built once per process for the same template and edits (the same rules always give the same
 * structure) and never changed afterwards. Every post is empty: the invented holders of the demo organigram are not people of a new event.
 */
export function structureOf(templateId: string | null, edits: readonly Op[] = []): Structure {
  const t = templateId ? templateById(templateId) : undefined
  if (!t) return EMPTY
  const key = edits.length === 0 ? t.id : `${t.id}#${JSON.stringify(edits)}`
  const hit = built.get(key)
  if (hit) return hit
  const model = modelOf(t.id, edits) as StructureStore
  const posts = new Map<string, Post>()
  for (const [id, p] of model.posts.entries()) posts.set(id, { ...p, holder: '', substitute: null, employer: '' })
  const s: Structure = { directions: new Map(model.directions.entries()), departments: new Map(model.departments.entries()), subdepartments: new Map(model.subdepartments.entries()), posts, workPoints: new Map(model.workPoints.entries()) }
  if (built.size >= MAX_BUILT) for (const k of [...built.keys()].filter((x) => x.includes('#'))) built.delete(k)
  built.set(key, s)
  return s
}

const refuseWrite = (): never => {
  throw new Error('Structura unui eveniment nou se alege din șablon și nu se schimbă de aici.')
}

/** A collection that can only be read. */
function readOnly<V>(map: Map<string, V>): Collection<V> {
  return {
    get: (k) => map.get(k),
    has: (k) => map.has(k),
    entries: () => map.entries(),
    values: () => map.values(),
    get size() {
      return map.size
    },
    set: refuseWrite,
    delete: refuseWrite,
  }
}

/** A collection of one record, `state`, that lives inside the event's own record and is written back to it. */
function slot<V>(read: () => V | undefined, write: (v: V) => void): Collection<V> {
  const KEY = 'state'
  return {
    get: (k) => (k === KEY ? read() : undefined),
    has: (k) => k === KEY && read() !== undefined,
    set: (k, v) => {
      if (k === KEY) write(v)
    },
    delete: () => refuseWrite(),
    entries: function* () {
      const v = read()
      if (v !== undefined) yield [KEY, v] as [string, V]
    },
    values: function* () {
      const v = read()
      if (v !== undefined) yield v
    },
    get size() {
      return read() === undefined ? 0 : 1
    },
  }
}

/**
 * The store as one event sees it. The structure is the template's with the event's edits (empty posts, read only); the people, their invitations and the phone links are the
 * event's own and are written into its record in `evenimente`; the sequences of those ids are its own; the journal is the store's, with every subject
 * marked by the event. Everything else is the real store, untouched. Functions written for the store (the people domain, the invitations, the
 * accreditations) work on this view as they are, which is why a second event needs no second copy of them.
 *
 * Null when the event does not exist.
 */
export function eventStore(real: Store, id: string): Store | null {
  if (!real.evenimente.get(id)) return null
  const rec = (): EventRecord => real.evenimente.get(id) as EventRecord
  const put = (patch: Partial<EventRecord>): void => void real.evenimente.set(id, { ...rec(), ...patch })
  const s = structureOf(real.evenimente.get(id)?.template ?? null, real.evenimente.get(id)?.edits)
  const counters: Collection<number> = {
    get: (k) => ((LOCAL_COUNTERS as readonly string[]).includes(k) ? rec().counters[k] : real.counters.get(k)),
    has: (k) => ((LOCAL_COUNTERS as readonly string[]).includes(k) ? k in rec().counters : real.counters.has(k)),
    set: (k, v) => {
      if ((LOCAL_COUNTERS as readonly string[]).includes(k)) put({ counters: { ...rec().counters, [k]: v } })
      else real.counters.set(k, v)
    },
    delete: (k) => ((LOCAL_COUNTERS as readonly string[]).includes(k) ? refuseWrite() : real.counters.delete(k)),
    entries: () => real.counters.entries(),
    values: () => real.counters.values(),
    get size() {
      return real.counters.size
    },
  }
  const mark = (subject: string): string => `${id}:${subject}`
  return {
    ...real,
    eventId: id,
    directions: readOnly(s.directions),
    departments: readOnly(s.departments),
    subdepartments: readOnly(s.subdepartments),
    posts: readOnly(s.posts),
    workPoints: readOnly(s.workPoints),
    oameni: slot<OameniState>(() => rec().people, (v) => put({ people: v })),
    teren: slot<TerenState>(() => rec().teren, (v) => put({ teren: v })),
    counters,
    journal: {
      append: (e) => real.journal.append({ ...e, subject: mark(e.subject) }),
      all: () => real.journal.all().filter((e) => e.subject.startsWith(`${id}:`)),
      clear: () => refuseWrite(),
    },
  }
}

/** The store a phone link is read in: the view of its event for a link of a prepared event, the real store for any other. Null when the link names an event that is not there. */
export function storeOfLink(real: Store, linkId: string | null): Store | null {
  const ev = linkId ? eventOfLink(linkId) : null
  return ev ? eventStore(real, ev) : real
}
