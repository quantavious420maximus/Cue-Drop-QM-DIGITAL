import { append } from '../../journal'
import { packPosts, unpackPosts } from '../../snapshot'
import { payrollDraft } from '../../financiar/payroll'
import { requestState } from '../../teren/dispatch'
import { terenState } from '../../teren/state'
import type { Store } from '../../store'
import type { Result } from '../../types'
import type { Department, Direction, Post, SubDepartment, WorkPoint } from '../types'
import { materialize } from './draft'
import { APPLIED, EDIT, REDO, REVERTED, UNDO } from './history'
import { type CollectionName, type Editor, type StructureStore } from './model'
import { ABSENT, applyPatch, record, same, type Patch, type PatchEntry } from './patch'
import { blockersOf, type Blocker, type DeletionSet } from './refs'
import { sizeOf } from './templates'
import { errorsOf, issueKey, validate } from './validate'

export { APPLIED, REVERTED }

/** The structure as it was before the last apply, kept as the patch that undoes it (removed posts packed like the store packs them). One record. */
export interface StructureSnapshot {
  id: 'latest'
  draft_id: string
  draft_name: string
  applied_at: string
  applied_by: string
  by_label: string
  /** The journal sequence of the apply: anything structural written after it makes going back unsafe. */
  applied_seq: number
  /** What changed, with the removed posts left out. */
  patch: Patch
  removed_posts: [string, unknown][]
  strings: string[]
}

/** Most the stored previous structure may weigh (JSON characters): the store is one row, and an apply must stay reversible. */
export const MAX_SNAPSHOT_CHARS = 120_000

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })
const STRUCTURE: readonly CollectionName[] = ['directions', 'departments', 'subdepartments', 'posts', 'workPoints']

/** The records that differ between two structures, in the same shape `record` makes: creations, deletions and field changes. Reads only. */
export function diffPatch(active: StructureStore, target: StructureStore): Patch {
  const patch: Patch = []
  for (const c of STRUCTURE) {
    const a = active[c] as unknown as Map<string, Record<string, unknown>>
    const b = target[c] as unknown as Map<string, Record<string, unknown>>
    for (const [id, from] of a.entries()) {
      const to = b.get(id)
      if (!to) {
        patch.push({ c, id, from, to: null })
        continue
      }
      const keys = new Set([...Object.keys(from), ...Object.keys(to)])
      const x: Record<string, unknown> = {}
      const y: Record<string, unknown> = {}
      for (const k of keys) {
        if (same(from[k], to[k])) continue
        x[k] = k in from && from[k] !== undefined ? from[k] : ABSENT
        y[k] = k in to && to[k] !== undefined ? to[k] : ABSENT
      }
      if (Object.keys(x).length > 0) patch.push({ c, id, from: x, to: y, u: true })
    }
    for (const [id, to] of b.entries()) if (!a.has(id)) patch.push({ c, id, from: null, to })
  }
  return patch
}

const removed = <T>(patch: Patch, c: CollectionName): T[] => patch.filter((e) => e.c === c && !e.u && e.to === null).map((e) => e.from as T)
const added = <T>(patch: Patch, c: CollectionName): T[] => patch.filter((e) => e.c === c && !e.u && e.from === null).map((e) => e.to as T)
const changed = (patch: Patch, c: CollectionName, field: string): PatchEntry[] => patch.filter((e) => e.c === c && e.u && field in (e.from ?? {}))
const valueOf = (v: unknown): string => (typeof v === 'string' ? v : '')

/** What the patch would delete, as the set the reference checks understand. */
export function deletionOfPatch(patch: Patch): DeletionSet {
  return {
    posts: removed<Post>(patch, 'posts'),
    subdepartments: removed<SubDepartment>(patch, 'subdepartments'),
    departments: removed<Department>(patch, 'departments'),
    directions: removed<Direction>(patch, 'directions'),
    workPoints: removed<WorkPoint>(patch, 'workPoints'),
  }
}

/**
 * What would still point at what the patch removes, beyond the general checks of a deletion: a request to go somewhere that is still open
 * (to a removed post, or from or to a removed place), and a phone link of a removed post that still opens. The general checks (shifts, Event Control
 * sendings, issues, handoffs, invoices, contracts, firms, budgets, stock and stock requests, decisions, messages, programme) are `blockersOf`.
 */
export function referenceBlockers(store: Store, set: DeletionSet, now: Date): Blocker[] {
  const out: Blocker[] = []
  const posts = new Set(set.posts.map((p) => p.id))
  const places = new Set(set.workPoints.map((w) => w.id))
  const teren = terenState(store)
  if (posts.size > 0 || places.size > 0) {
    const open = teren.requests.filter((r) => {
      if (!(posts.has(r.post_id) || places.has(r.to_work_point_id) || places.has(r.from_work_point_id))) return false
      const s = requestState(store, r, now)
      return s === 'cerut' || s === 'primit' || s === 'pe_drum' || s === 'ajuns'
    })
    if (open.length > 0) out.push({ code: 'dispatch_request', message: `${open.length === 1 ? 'O cerere de trimitere e încă deschisă' : `${open.length} cereri de trimitere sunt încă deschise`} spre sau dinspre ce dispare (cerută de Event Control, cu răspunsul încă în așteptare sau omul pe drum).` })
  }
  if (posts.size > 0) {
    const live = teren.links.filter((l) => posts.has(l.post_id) && !teren.revoked.includes(l.id) && Date.parse(l.expires_at) > now.getTime())
    if (live.length > 0) out.push({ code: 'phone_link', message: `${live.length === 1 ? 'Un link de telefon' : `${live.length} linkuri de telefon`} (/eu) al unor posturi care dispar ${live.length === 1 ? 'mai deschide' : 'mai deschid'} pagina. Revocă-l în „Coduri QR”.` })
  }
  return out
}

/** Every reason the patch may not be applied: the general checks of a deletion plus the references above. */
export const applyBlockers = (store: Store, patch: Patch, now: Date): Blocker[] => {
  const set = deletionOfPatch(patch)
  return [...blockersOf(store, set, now), ...referenceBlockers(store, set, now)]
}

/** A short stable fingerprint (FNV-1a) of what a preview showed, so an apply can only confirm exactly that. */
export function fingerprint(parts: unknown[]): string {
  let h = 0x811c9dc5
  const text = JSON.stringify(parts)
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h.toString(16).padStart(8, '0')
}

const names = (xs: string[], n = 12): string[] => (xs.length <= n ? xs : [...xs.slice(0, n), `și încă ${xs.length - n}`])

export interface ApplyPreview {
  draft_id: string
  draft_name: string
  /** Nothing differs: there is nothing to apply. */
  empty: boolean
  sizes: { before: ReturnType<typeof sizeOf>; after: ReturnType<typeof sizeOf> }
  directions: { added: string[]; removed: string[]; renamed: { from: string; to: string }[] }
  departments: { added: string[]; removed: string[]; renamed: { from: string; to: string }[] }
  subdepartments: { added: number; removed: number; renamed: number }
  posts: { added: number; removed: number; renamed: number; moved: number }
  places: { added: string[]; removed: string[]; renamed: { from: string; to: string }[] }
  /** People whose post goes, changes its title or moves: the holders on screen are invented, one per post. */
  people: { affected: number; names: string[] }
  /** The payroll draft is derived from the posts, so it cannot dangle; it is recalculated and this is the part that leaves it. */
  payroll: { rows_removed: number; total_removed: number }
  blockers: Blocker[]
  /** The stored previous structure would be larger than the store keeps: the apply would not be reversible, so it is refused. */
  too_big: boolean
  /** Edits of the draft that no longer apply (there should be none). */
  skipped: string[]
  fingerprint: string
}

const labelOf = (d: { code: string; name: string }): string => `${d.code} · ${d.name}`

/** What applying a draft to the active event would change, in words, and what would stop it. Reads only. */
export function previewApply(store: Store, draftId: string, ed: Editor, now: Date): Result<ApplyPreview> {
  if (ed.scope !== 'all') return fail('REFUSED', 'Doar organizatorul și proprietarul aplică o ciornă pe evenimentul activ.')
  const draft = store.structureDrafts.get(draftId)
  if (!draft) return fail('NOT_FOUND', 'Ciorna nu există.')
  const { model, skipped } = materialize(draft, now)
  const patch = diffPatch(store, model)
  const gone = removed<Post>(patch, 'posts')
  const goneIds = new Set(gone.map((p) => p.id))
  const retitled = changed(patch, 'posts', 'title')
  const moved = patch.filter((e) => e.c === 'posts' && e.u && ('boss_id' in (e.from ?? {}) || 'subdepartment_id' in (e.from ?? {})) && !('title' in (e.from ?? {})))
  const holder = (id: string): string => {
    const p = store.posts.get(id)
    return p ? `${p.holder}, ${p.title}` : id
  }
  const affected = [...gone.map((p) => `${p.holder}, ${p.title}`), ...retitled.map((e) => holder(e.id)), ...moved.map((e) => holder(e.id))]
  const rows = payrollDraft(store).filter((r) => goneIds.has(r.post_id))
  const blockers = applyBlockers(store, patch, now)
  const size = JSON.stringify(snapshotParts(patch)).length
  return {
    ok: true,
    value: {
      draft_id: draft.id,
      draft_name: draft.name,
      empty: patch.length === 0,
      sizes: { before: sizeOf(store), after: sizeOf(model) },
      directions: {
        added: added<Direction>(patch, 'directions').map((d) => d.name),
        removed: removed<Direction>(patch, 'directions').map((d) => d.name),
        renamed: changed(patch, 'directions', 'name').map((e) => ({ from: valueOf(e.from?.name), to: valueOf(e.to?.name) })),
      },
      departments: {
        added: added<Department>(patch, 'departments').map(labelOf),
        removed: removed<Department>(patch, 'departments').map(labelOf),
        renamed: changed(patch, 'departments', 'name').map((e) => ({ from: valueOf(e.from?.name), to: valueOf(e.to?.name) })),
      },
      subdepartments: { added: added(patch, 'subdepartments').length, removed: removed(patch, 'subdepartments').length, renamed: changed(patch, 'subdepartments', 'name').length },
      posts: { added: added(patch, 'posts').length, removed: gone.length, renamed: retitled.length, moved: moved.length },
      places: {
        added: added<WorkPoint>(patch, 'workPoints').map((w) => w.display_name),
        removed: removed<WorkPoint>(patch, 'workPoints').map((w) => w.display_name),
        renamed: changed(patch, 'workPoints', 'display_name').map((e) => ({ from: valueOf(e.from?.display_name), to: valueOf(e.to?.display_name) })),
      },
      people: { affected: affected.length, names: names(affected) },
      payroll: { rows_removed: rows.length, total_removed: rows.reduce((n, r) => n + r.total, 0) },
      blockers,
      too_big: size > MAX_SNAPSHOT_CHARS,
      skipped: skipped.map((s) => s.message),
      fingerprint: fingerprint([draft.id, draft.updated_at, draft.ops.length, patch.map((e) => [e.c, e.id, e.u ?? false, e.to === null ? 0 : 1, e.from === null ? 0 : 1, JSON.stringify(e.to)])]),
    },
  }
}

/** What is stored of a patch: removed posts packed (values without names, long texts once), the rest as it is. */
function snapshotParts(patch: Patch): { patch: Patch; removed_posts: [string, unknown][]; strings: string[] } {
  const posts = patch.filter((e) => e.c === 'posts' && !e.u && e.to === null)
  const { packed, strings } = packPosts(posts.map((e) => [e.id, e.from]))
  return { patch: patch.filter((e) => !(e.c === 'posts' && !e.u && e.to === null)), removed_posts: packed, strings }
}

/** The stored parts back into a patch. */
function patchOf(s: Pick<StructureSnapshot, 'patch' | 'removed_posts' | 'strings'>): Patch {
  const restored = unpackPosts(s.removed_posts, s.strings).map(([id, from]): PatchEntry => ({ c: 'posts', id, from: from as Record<string, unknown>, to: null }))
  return [...s.patch, ...restored]
}

/**
 * Makes the active structure the draft: one change recorded as a patch (the previous structure stays as that patch, one snapshot), checked, and
 * one line in the journal. `confirm` is the fingerprint the preview showed: an apply that was not previewed, or whose preview is stale, does nothing.
 * Refused, with the list, when anything would be left pointing at what disappears.
 */
export function applyDraft(store: Store, draftId: string, confirm: string, ed: Editor, now: Date): Result<{ label: string; patch_size: number }> {
  const p = previewApply(store, draftId, ed, now)
  if (!p.ok) return p
  const v = p.value
  if (v.skipped.length > 0) return fail('DRAFT_STALE', `Ciorna are schimbări care nu se mai aplică (${v.skipped[0]}). Repar-o înainte.`)
  if (v.empty) return fail('NOTHING', 'Ciorna e la fel cu structura activă: nu e nimic de aplicat.')
  if (v.fingerprint !== confirm) return fail('CHANGED', 'Ciorna sau structura s-au schimbat de la previzualizare. Privește din nou ce se schimbă, apoi confirmă.')
  if (v.blockers.length > 0) return { ok: false, errors: v.blockers.map((b) => ({ code: `BLOCKED_${b.code}`, message: b.message })) }
  if (v.too_big) return fail('TOO_BIG', 'Schimbarea e prea mare ca structura de dinainte să se poată păstra și restaura în demo. Fă ciorna mai mică.')

  const draft = store.structureDrafts.get(draftId)!
  const { model } = materialize(draft, now)
  const target = diffPatch(store, model)
  const before = new Set(errorsOf(validate(store)).map(issueKey))
  const done = record(store, (view) => {
    applyPatch(view, target, 'forward')
    // a stage or a starting point that carries a place's name follows its new name, as a rename does
    for (const e of target) {
      if (e.c !== 'workPoints' || !e.u || !('display_name' in (e.from ?? {}))) continue
      const was = valueOf(e.from?.display_name)
      const name = valueOf(e.to?.display_name)
      for (const slot of [...view.slots.values()]) if (slot.work_point_id === e.id) view.slots.set(slot.id, { ...slot, stage: name })
      for (const t of [...view.transports.values()]) if (t.from === was) view.transports.set(t.id, { ...t, from: name })
    }
  })
  const fresh = errorsOf(validate(store)).find((i) => !before.has(issueKey(i)))
  if (fresh) {
    applyPatch(store, done.patch, 'back')
    return fail('INVALID', `Nu se poate aplica: ${fresh.message}`)
  }
  const label = `Ciorna „${draft.name}” e acum structura evenimentului activ.`
  const event = append(store, {
    type: APPLIED,
    actor: ed.by,
    subject: `draft:${draft.id}`,
    data: {
      draft_id: draft.id,
      draft_name: draft.name,
      label,
      by_label: ed.label,
      departments_added: v.departments.added.length,
      departments_removed: v.departments.removed.length,
      departments_renamed: v.departments.renamed.length,
      posts_added: v.posts.added,
      posts_removed: v.posts.removed,
      posts_renamed: v.posts.renamed,
      people_affected: v.people.affected,
    },
    synthetic: true,
  }, now)
  const parts = snapshotParts(done.patch)
  store.structureSnapshots.set('latest', { id: 'latest', draft_id: draft.id, draft_name: draft.name, applied_at: now.toISOString(), applied_by: ed.by, by_label: ed.label, applied_seq: event.seq, ...parts })
  return { ok: true, value: { label, patch_size: JSON.stringify(parts).length } }
}

/** The events that change the structure, after a sequence number: when there are any, going back would undo more than the apply. */
function laterStructureEvents(store: Store, seq: number): number {
  return store.journal.all().filter((e) => e.seq > seq && (e.type === EDIT || e.type === UNDO || e.type === REDO || e.type === APPLIED)).length
}

/** What going back would do and whether it may. Reads only. */
export function previewRevert(store: Store, ed: Editor, now: Date): Result<{ draft_name: string; applied_at: string; by_label: string; blockers: Blocker[]; later_edits: number }> {
  if (ed.scope !== 'all') return fail('REFUSED', 'Doar organizatorul și proprietarul pot reveni la structura anterioară.')
  const s = store.structureSnapshots.get('latest')
  if (!s) return fail('NOTHING', 'Nu există o structură anterioară de restaurat.')
  const patch = patchOf(s)
  // going back deletes what the apply created: those are the records that must not be referenced
  const created = deletionOfPatch(patch.map((e) => (e.u ? e : { ...e, from: e.to, to: e.from })))
  const set: DeletionSet = { ...created }
  const blockers = [...blockersOf(store, set, now, { skipShift: true }), ...referenceBlockers(store, set, now)]
  return { ok: true, value: { draft_name: s.draft_name, applied_at: s.applied_at, by_label: s.by_label, blockers, later_edits: laterStructureEvents(store, s.applied_seq) } }
}

/** „Revino la structura anterioară”: the apply is taken back, the snapshot is spent, one line goes in the journal. */
export function revertApply(store: Store, ed: Editor, now: Date): Result<{ label: string }> {
  const p = previewRevert(store, ed, now)
  if (!p.ok) return p
  const s = store.structureSnapshots.get('latest')!
  if (p.value.later_edits > 0) return fail('LATER_EDITS', `Structura a fost schimbată de ${p.value.later_edits} ${p.value.later_edits === 1 ? 'ori' : 'ori'} după aplicare. Revenirea ar desface mai mult decât aplicarea; nu se poate din demo.`)
  if (p.value.blockers.length > 0) return { ok: false, errors: p.value.blockers.map((b) => ({ code: `BLOCKED_${b.code}`, message: b.message })) }
  const before = new Set(errorsOf(validate(store)).map(issueKey))
  const missed = record(store, (view) => applyPatch(view, patchOf(s), 'back'))
  const fresh = errorsOf(validate(store)).find((i) => !before.has(issueKey(i)))
  if (fresh) {
    applyPatch(store, missed.patch, 'back')
    return fail('INVALID', `Nu se poate reveni: ${fresh.message}`)
  }
  const label = `Structura de dinaintea ciornei „${s.draft_name}” e din nou cea activă.`
  append(store, { type: REVERTED, actor: ed.by, subject: `draft:${s.draft_id}`, data: { draft_id: s.draft_id, draft_name: s.draft_name, label, by_label: ed.label }, synthetic: true }, now)
  store.structureSnapshots.delete('latest')
  return { ok: true, value: { label } }
}

