import { builtOf, buildStore, COLLECTION_NAMES, type Store } from './store'
import type { Post } from './structura/types'
import type { JournalEvent } from './types'

export interface Snapshot {
  version: 1
  collections: Record<string, [string, unknown][]>
  journal: JournalEvent[]
  /** The long texts the packed posts share, so each is written once. Absent in a snapshot without posts. */
  strings?: string[]
}

export type BuiltStore = ReturnType<typeof buildStore>

export function isSnapshot(x: unknown): x is Snapshot {
  if (typeof x !== 'object' || x === null) return false
  const o = x as Record<string, unknown>
  if (o.version !== 1 || !Array.isArray(o.journal) || !o.journal.every(e => e && typeof e === 'object' && !Array.isArray(e))) return false
  if (!o.collections || typeof o.collections !== 'object' || Array.isArray(o.collections)) return false
  const strings = o.strings === undefined ? [] : o.strings
  if (!Array.isArray(strings) || !strings.every(v => typeof v === 'string')) return false
  for (const [name, rows] of Object.entries(o.collections)) {
    if (!Array.isArray(rows)) return false
    for (const row of rows) {
      if (!Array.isArray(row) || row.length !== 2 || typeof row[0] !== 'string') return false
      // Older snapshots stored full posts. Packed rows can only reference their own dictionary.
      if (name !== 'posts') continue
      const post = row[1]
      if (!post || typeof post !== 'object') return false
      if (Array.isArray(post) && !post.every(v => v === null || typeof v === 'string' ||
        (Number.isSafeInteger(v) && v >= 0 && v < strings.length))) return false
    }
  }
  return true
}

/**
 * The 959 posts are most of what the store holds, and most of each post is a text 14 to 600 times the same (when it reports,
 * to whom it escalates). Saved as they are they would triple the size of the snapshot, so they are packed: the values in a fixed
 * order, without their names, and every text of more than 12 characters written once in `strings`, which the post names by number.
 */
const POST_FIELDS = ['title', 'boss_id', 'reports_to', 'direction_id', 'department_id', 'subdepartment_id', 'level', 'work_point_id', 'responsibility', 'reports_when', 'escalate_situation', 'escalate_to', 'holder', 'substitute', 'employer', 'shift'] as const
const SHARE_FROM = 12

export function packPosts(entries: [string, unknown][]): { packed: [string, unknown][]; strings: string[] } {
  const strings: string[] = []
  const at = new Map<string, number>()
  const packed = entries.map(([id, value]): [string, unknown] => {
    const post = value as Record<string, unknown>
    return [
      id,
      POST_FIELDS.map((f) => {
        const v = post[f]
        if (typeof v !== 'string' || v.length <= SHARE_FROM) return v ?? null
        let n = at.get(v)
        if (n === undefined) {
          n = strings.length
          strings.push(v)
          at.set(v, n)
        }
        return n
      }),
    ]
  })
  return { packed, strings }
}

export function unpackPosts(entries: [string, unknown][], strings: string[]): [string, unknown][] {
  return entries.map(([id, value]): [string, unknown] => {
    if (!Array.isArray(value)) return [id, value] // saved whole
    const post: Record<string, unknown> = { id }
    POST_FIELDS.forEach((f, i) => {
      const v = value[i]
      post[f] = typeof v === 'number' ? strings[v] : (v ?? null)
    })
    post.synthetic = true
    return [id, post]
  })
}

/** Everything the store holds, as plain data. */
export function takeSnapshot(built: BuiltStore): Snapshot {
  const collections = Object.fromEntries(COLLECTION_NAMES.map((n) => [n, [...built.maps[n].entries()]])) as Record<string, [string, unknown][]>
  const { packed, strings } = packPosts(collections.posts as [string, Post][])
  collections.posts = packed
  return { version: 1, collections, journal: built.events.slice(), ...(strings.length > 0 ? { strings } : {}) }
}

/** Replaces what the store holds with the snapshot, without telling the store's owner about each entry. */
export function restoreSnapshot(built: BuiltStore, snapshot: Snapshot): void {
  for (const n of COLLECTION_NAMES) {
    built.maps[n].reset()
    const entries = snapshot.collections[n] ?? []
    built.maps[n].load(n === 'posts' ? unpackPosts(entries, snapshot.strings ?? []) : entries)
  }
  built.events.length = 0
  for (const entry of snapshot.journal) built.events.push(entry)
}

/** The snapshot of any store made by `buildStore`. */
export function snapshotOf(store: Store): Snapshot {
  const built = builtOf(store)
  if (!built) throw new Error('This store cannot be saved as a snapshot.')
  return structuredClone(takeSnapshot(built))
}

/**
 * Puts a snapshot in place of what the store holds now, keeping the switches (`ops`): a restore or a reset must never turn „read only” or „model off” back into
 * something the owner did not choose. The store's owner is told once, after, so a file is rewritten and a remote copy knows it is unsaved.
 */
export function restoreInto(store: Store, snapshot: Snapshot): void {
  const built = builtOf(store)
  if (!built) throw new Error('This store cannot be restored from a snapshot.')
  const keep = [...built.maps.ops.entries()]
  restoreSnapshot(built, structuredClone(snapshot))
  built.maps.ops.reset()
  built.maps.ops.load(keep)
  built.touch()
}

/** Private working data for role requests while the owner has frozen writes.
 * Copy the original records directly so no packing, file writes or rollback is needed. */
export function isolatedView(store: Store): Store {
  const source = builtOf(store)
  if (!source) throw new Error('Cannot isolate an unknown store.')
  const view = buildStore(() => {})
  for (const name of COLLECTION_NAMES) {
    view.maps[name].load(structuredClone([...source.maps[name].entries()]))
  }
  for (const event of structuredClone(source.events)) view.events.push(event)
  return view.store
}
