import { append } from '../../journal'
import type { Store } from '../../store'
import type { Result } from '../../types'
import { type Editor, type Op, type StructureStore } from './model'
import { performOp } from './ops'
import { reduced, sizeOf, templateById } from './templates'

/**
 * A structure for another event. It is kept as the id of a template and the list of edits made on top of it, never as a second full copy: a full copy of
 * the 959 posts would double the store. It is built in memory when it is looked at.
 */
export interface StructureDraft {
  id: string
  name: string
  template: string
  ops: Op[]
  created_at: string
  created_by: string
  updated_at: string
}

export const MAX_DRAFTS = 6
export const MAX_DRAFT_OPS = 120

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

/** A draft is edited by organisers only: the whole of it is theirs. */
const EVERYTHING: Editor = { by: 'draft', label: 'Ciornă', scope: 'all' }

/** The draft as a structure in memory, and the edits that no longer apply (there should be none: they applied when they were made). */
export function materialize(draft: Pick<StructureDraft, 'template' | 'ops'>, now: Date): { model: StructureStore; skipped: { op: Op; message: string }[] } {
  const t = templateById(draft.template)
  if (!t) throw new Error(`Șablonul ${draft.template} nu există.`)
  const model = reduced(t)
  const skipped: { op: Op; message: string }[] = []
  for (const op of draft.ops) {
    const done = performOp(model, op, EVERYTHING, { now })
    if (!done.ok) skipped.push({ op, message: done.errors[0]?.message ?? 'Nu s-a putut aplica.' })
  }
  return { model, skipped }
}

export function createDraft(store: Store, input: { template: string; name: string }, ed: Editor, now: Date): Result<StructureDraft> {
  if (ed.scope !== 'all') return fail('REFUSED', 'Doar organizatorul și proprietarul fac structuri pentru alte evenimente.')
  const t = templateById(input.template)
  if (!t) return fail('NO_TEMPLATE', 'Șablonul nu există.')
  const name = input.name.trim().replace(/\s+/g, ' ')
  if (name === '' || name.length > 80) return fail('BAD_NAME', 'Scrie un nume de cel mult 80 de caractere.')
  if (store.structureDrafts.size >= MAX_DRAFTS) return fail('TOO_MANY', `Sunt deja ${MAX_DRAFTS} ciorne: șterge una înainte să faci alta.`)
  const n = (store.counters.get('structura_draft_seq') ?? 0) + 1
  store.counters.set('structura_draft_seq', n)
  const draft: StructureDraft = { id: `ciorna-${n}`, name, template: t.id, ops: [], created_at: now.toISOString(), created_by: ed.by, updated_at: now.toISOString() }
  store.structureDrafts.set(draft.id, draft)
  append(store, { type: 'structura.draft_created', actor: ed.by, subject: `draft:${draft.id}`, data: { draft_id: draft.id, template: t.id, name, by_label: ed.label }, synthetic: true }, now)
  return { ok: true, value: draft }
}

/** One more edit on a draft: it is tried on the draft in memory first, and kept only if it applies. */
export function editDraft(store: Store, id: string, op: Op, ed: Editor, now: Date): Result<{ label: string }> {
  if (ed.scope !== 'all') return fail('REFUSED', 'Doar organizatorul și proprietarul editează ciornele.')
  const draft = store.structureDrafts.get(id)
  if (!draft) return fail('NOT_FOUND', 'Ciorna nu există.')
  if (draft.ops.length >= MAX_DRAFT_OPS) return fail('TOO_LONG', `O ciornă ține cel mult ${MAX_DRAFT_OPS} de schimbări; fă una nouă din șablon.`)
  const { model } = materialize(draft, now)
  const done = performOp(model, op, EVERYTHING, { now })
  if (!done.ok) return done
  if (done.value.patch.length === 0) return { ok: true, value: { label: done.value.label || 'Nicio schimbare.' } }
  store.structureDrafts.set(id, { ...draft, ops: [...draft.ops, op], updated_at: now.toISOString() })
  append(store, { type: 'structura.draft_edited', actor: ed.by, subject: `draft:${id}`, data: { draft_id: id, label: done.value.label, by_label: ed.label }, synthetic: true }, now)
  return { ok: true, value: { label: done.value.label } }
}

/** Takes back the last edit of a draft. */
export function undoDraft(store: Store, id: string, ed: Editor, now: Date): Result<{ label: string }> {
  if (ed.scope !== 'all') return fail('REFUSED', 'Doar organizatorul și proprietarul editează ciornele.')
  const draft = store.structureDrafts.get(id)
  if (!draft) return fail('NOT_FOUND', 'Ciorna nu există.')
  if (draft.ops.length === 0) return fail('NOTHING', 'Nu mai e nimic de anulat.')
  store.structureDrafts.set(id, { ...draft, ops: draft.ops.slice(0, -1), updated_at: now.toISOString() })
  append(store, { type: 'structura.draft_edited', actor: ed.by, subject: `draft:${id}`, data: { draft_id: id, label: 'Ultima schimbare a fost anulată.', by_label: ed.label }, synthetic: true }, now)
  return { ok: true, value: { label: 'Ultima schimbare a ciornei a fost anulată.' } }
}

export function deleteDraft(store: Store, id: string, ed: Editor, now: Date): Result<true> {
  if (ed.scope !== 'all') return fail('REFUSED', 'Doar organizatorul și proprietarul șterg ciornele.')
  if (!store.structureDrafts.delete(id)) return fail('NOT_FOUND', 'Ciorna nu există.')
  append(store, { type: 'structura.draft_deleted', actor: ed.by, subject: `draft:${id}`, data: { draft_id: id, by_label: ed.label }, synthetic: true }, now)
  return { ok: true, value: true }
}

export const draftSize = (draft: StructureDraft, now: Date): ReturnType<typeof sizeOf> => sizeOf(materialize(draft, now).model)
