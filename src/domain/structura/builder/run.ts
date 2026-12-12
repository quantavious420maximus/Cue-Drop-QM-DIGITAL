import { append } from '../../journal'
import type { Store } from '../../store'
import type { Result } from '../../types'
import { EDIT, historyOf, REDO, UNDO } from './history'
import type { Editor, NodeRef, Op } from './model'
import { applyPatch, record, removedBy, type Patch } from './patch'
import { deletionSet, mayEdit, performOp } from './ops'
import { blockersOf, type Blocker, type DeletionSet } from './refs'
import { errorsOf, issueKey, validate } from './validate'

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

/** One edit of the active structure: checked, written, and put in the journal with its author and what it changed (so it can be undone). */
export function runEdit(store: Store, op: Op, ed: Editor, now: Date): Result<{ label: string; changed: boolean }> {
  const done = performOp(store, op, ed, { now, refs: store })
  if (!done.ok) return done
  if (done.value.patch.length === 0) return { ok: true, value: { label: done.value.label || 'Nicio schimbare.', changed: false } }
  append(store, { type: EDIT, actor: ed.by, subject: `structura:${op.t}`, data: { op, label: done.value.label, patch: done.value.patch, by_label: ed.label }, synthetic: true }, now)
  return { ok: true, value: { label: done.value.label, changed: true } }
}

/** What taking a patch back or forward would delete: the records it creates (undo) or removes (redo) are the ones that must not be referenced. */
function deletionOf(store: Store, patch: Patch, way: 'back' | 'forward'): DeletionSet {
  const gone = removedBy(patch, way)
  const rec = (c: string): Record<string, unknown>[] => gone.filter((e) => e.c === c).map((e) => (way === 'back' ? e.to : e.from) as Record<string, unknown>)
  void store
  return { posts: rec('posts') as never, subdepartments: rec('subdepartments') as never, departments: rec('departments') as never, directions: rec('directions') as never, workPoints: rec('workPoints') as never }
}

function replay(store: Store, ed: Editor, now: Date, way: 'back' | 'forward'): Result<{ label: string }> {
  const h = historyOf(store)
  const entry = way === 'back' ? h.applied.at(-1) : h.undone.at(-1)
  if (!entry) return fail('NOTHING', way === 'back' ? 'Nu mai e nimic de anulat.' : 'Nu mai e nimic de refăcut.')
  if (ed.scope !== 'all' && entry.by !== ed.by) return fail('REFUSED', 'Poți anula sau reface doar schimbările tale.')
  const blockers = blockersOf(store, deletionOf(store, entry.patch, way), now, { skipShift: way === 'back' })
  if (blockers.length > 0) return { ok: false, errors: blockers.map((b) => ({ code: `BLOCKED_${b.code}`, message: b.message })) }
  const before = new Set(errorsOf(validate(store)).map(issueKey))
  const done = record(store, (view) => applyPatch(view, entry.patch, way))
  const fresh = errorsOf(validate(store)).find((i) => !before.has(issueKey(i)))
  if (fresh) {
    applyPatch(store, done.patch, 'back')
    return fail('INVALID', `Nu se poate: ${fresh.message}`)
  }
  const label = `${way === 'back' ? 'Anulat' : 'Refăcut'}: ${entry.label}`
  append(store, { type: way === 'back' ? UNDO : REDO, actor: ed.by, subject: `structura:${way === 'back' ? 'undo' : 'redo'}`, data: { target: entry.seq, label, by_label: ed.label }, synthetic: true }, now)
  return { ok: true, value: { label } }
}

export const undoEdit = (store: Store, ed: Editor, now: Date): Result<{ label: string }> => replay(store, ed, now, 'back')
export const redoEdit = (store: Store, ed: Editor, now: Date): Result<{ label: string }> => replay(store, ed, now, 'forward')

export interface DeleteImpact {
  counts: { posts: number; subdepartments: number; departments: number; directions: number; workPoints: number }
  blockers: Blocker[]
}

/** What a deletion would take and what holds it back, for the question „Ștergi?” to show before anything is done. Reads only. */
export function deleteImpact(store: Store, node: NodeRef, ed: Editor, now: Date): Result<DeleteImpact> {
  if (!mayEdit(store, ed, node)) return fail('REFUSED', 'Nu ai voie să schimbi asta.')
  const set = deletionSet(store, node)
  if (!set.ok) return set
  const v = set.value
  return { ok: true, value: { counts: { posts: v.posts.length, subdepartments: v.subdepartments.length, departments: v.departments.length, directions: v.directions.length, workPoints: v.workPoints.length }, blockers: blockersOf(store, v, now) } }
}
