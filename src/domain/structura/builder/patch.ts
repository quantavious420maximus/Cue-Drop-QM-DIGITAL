import type { Collection } from '../../store'
import { COLLECTIONS, type CollectionName, type StructureStore } from './model'

/** One record that changed. `from` and `to` are whole records for a creation or a deletion (null on the other side); for a change `u` is set and they hold only the fields that differ. */
export interface PatchEntry {
  c: CollectionName
  id: string
  from: Record<string, unknown> | null
  to: Record<string, unknown> | null
  u?: true
}
export type Patch = PatchEntry[]

export const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b)

/** In a change, the value of a field that the record did not have at all (an optional one), as opposed to one that is null. */
export const ABSENT = '\u0000absent'

/** A collection that remembers what each record was before the first time it was touched. */
class Tracked<V> implements Collection<V> {
  readonly before = new Map<string, V | null>()
  constructor(private readonly inner: Collection<V>) {}
  get(key: string): V | undefined {
    return this.inner.get(key)
  }
  has(key: string): boolean {
    return this.inner.has(key)
  }
  set(key: string, value: V): unknown {
    if (!this.before.has(key)) this.before.set(key, this.inner.get(key) ?? null)
    return this.inner.set(key, value)
  }
  delete(key: string): boolean {
    if (!this.before.has(key)) this.before.set(key, this.inner.get(key) ?? null)
    return this.inner.delete(key)
  }
  entries(): IterableIterator<[string, V]> {
    return this.inner.entries()
  }
  values(): IterableIterator<V> {
    return this.inner.values()
  }
  get size(): number {
    return this.inner.size
  }
}

/**
 * Runs `job` on a view of the structure that notes every record it touches, and returns what changed as a patch. Nothing is written to the journal here.
 * Records that came out equal to what they were (a rename to the same name) are left out.
 */
export function record<T>(store: StructureStore, job: (view: StructureStore) => T): { value: T; patch: Patch } {
  const tracked = Object.fromEntries(COLLECTIONS.map((c) => [c, new Tracked(store[c] as Collection<unknown>)])) as Record<CollectionName, Tracked<unknown>>
  const view = { ...store, ...tracked } as unknown as StructureStore
  const value = job(view)
  const patch: Patch = []
  for (const c of COLLECTIONS) {
    for (const [id, was] of tracked[c].before) {
      const now = store[c].get(id) ?? null
      const from = was as Record<string, unknown> | null
      const to = now as Record<string, unknown> | null
      if (from === null && to === null) continue
      if (from === null || to === null) {
        patch.push({ c, id, from, to })
        continue
      }
      const keys = new Set([...Object.keys(from), ...Object.keys(to)])
      const a: Record<string, unknown> = {}
      const b: Record<string, unknown> = {}
      for (const k of keys) {
        if (same(from[k], to[k])) continue
        a[k] = k in from && from[k] !== undefined ? from[k] : ABSENT
        b[k] = k in to && to[k] !== undefined ? to[k] : ABSENT
      }
      if (Object.keys(a).length > 0) patch.push({ c, id, from: a, to: b, u: true })
    }
  }
  return { value, patch }
}

/** Applies a patch one way: `back` restores what was before, otherwise puts back what came after. Returns how many records could not be applied (the record a change is about is gone). */
export function applyPatch(store: StructureStore, patch: Patch, way: 'back' | 'forward'): number {
  let missed = 0
  for (const e of patch) {
    const col = store[e.c] as Collection<unknown>
    const target = way === 'back' ? e.from : e.to
    if (e.u) {
      const current = col.get(e.id) as Record<string, unknown> | undefined
      if (!current || target === null) {
        missed++
        continue
      }
      const next: Record<string, unknown> = { ...current }
      for (const [k, v] of Object.entries(target)) {
        if (v === ABSENT) delete next[k]
        else next[k] = v
      }
      col.set(e.id, next)
    } else if (target === null) col.delete(e.id)
    else col.set(e.id, target)
  }
  return missed
}

/** The ids of the records a patch creates or removes, by collection (what an undo or a redo would delete). */
export const removedBy = (patch: Patch, way: 'back' | 'forward'): PatchEntry[] => patch.filter((e) => !e.u && (way === 'back' ? e.from === null : e.to === null))
