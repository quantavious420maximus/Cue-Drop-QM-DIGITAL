import type { Access } from '../acces/access'
import { append } from '../journal'
import { accreditationsOf } from '../acreditari/lookup'
import { oameniState } from '../oameni/state'
import type { Store } from '../store'
import { deletionOfPatch, diffPatch, fingerprint, referenceBlockers } from '../structura/builder/apply'
import type { Editor, NodeRef, Op } from '../structura/builder/model'
import { performOp } from '../structura/builder/ops'
import type { Blocker } from '../structura/builder/refs'
import type { Result } from '../types'
import { mayManageEvents } from './events'
import { eventStore, modelOf } from './scoped'

/** Most edits one event keeps on top of its template (the same bound a draft of the builder has). */
export const MAX_EVENT_EDITS = 120

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

/** The organiser edits the structure of a prepared event whole, as the builder lets them. */
const EDITOR: Editor = { by: 'organizator', label: 'Organizator', scope: 'all' }

/**
 * What a prepared event lets the organiser change in its structure: rename anything, remove a post or a team (with its posts) that has no person, add a
 * post under an existing team or post. Moving, new departments, new places and scenes need the full builder, which works on the active demo event only.
 */
export function allowedEdit(op: Op): boolean {
  switch (op.t) {
    case 'rename':
      return true
    case 'delete':
      return op.node.kind === 'post' || op.node.kind === 'subdepartment'
    case 'add':
      return op.kind === 'post' && (op.parent.kind === 'subdepartment' || op.parent.kind === 'post')
    default:
      return false
  }
}

export interface EditBlocker extends Blocker {
  /** How many things stand in the way, for the sentence the screen words. */
  count: number
}

export interface EditPreview {
  /** What the edit does, in a sentence of the builder (domain text). */
  label: string
  added: number
  removed_posts: number
  removed_teams: number
  renamed: number
  /** The people on the posts that would go, and what else points at them. Empty: nothing is left dangling. */
  blockers: EditBlocker[]
  /** What the apply must confirm: a preview that is not the one shown (or went stale) applies nothing. */
  fingerprint: string
}

/**
 * What still points at posts that would disappear, in the event's own records: a person standing on one, a person who stood on one (the history keeps
 * the post), an invitation or a badge made for one, a request to go somewhere that is still open. The records of the demo event are not looked at: they
 * are not the event's, and its posts of the same code are other posts.
 */
export function eventBlockers(view: Store, gone: { posts: { id: string }[] }, now: Date): EditBlocker[] {
  const ids = new Set(gone.posts.map((p) => p.id))
  if (ids.size === 0) return []
  const state = oameniState(view)
  const out: EditBlocker[] = []
  const holders = state.people.filter((p) => p.revoked_at === null && p.post_id !== null && ids.has(p.post_id))
  if (holders.length > 0) out.push({ code: 'holder', count: holders.length, message: `${holders.length === 1 ? 'Un om stă' : `${holders.length} oameni stau`} pe posturile care ar dispărea. Mută-i întâi din pagina Oameni.` })
  const past = state.people.filter((p) => p.revoked_at !== null && p.post_id !== null && ids.has(p.post_id)).length
  const trace = past + state.invitations.filter((i) => ids.has(i.post_id)).length + accreditationsOf(state).filter((a) => ids.has(a.post_id)).length
  if (trace > 0) out.push({ code: 'history', count: trace, message: `Posturile care ar dispărea apar în ${trace} înregistrări ale oamenilor (invitații, acreditări, oameni scoși de pe ele): istoricul nu se rescrie, deci postul rămâne.` })
  for (const b of referenceBlockers(view, { posts: gone.posts as never, subdepartments: [], departments: [], directions: [], workPoints: [] }, now)) if (b.code !== 'phone_link') out.push({ ...b, count: 1 })
  return out
}

const refused = (blockers: EditBlocker[]) => ({ ok: false as const, errors: blockers.map((b) => ({ code: `BLOCKED_${b.code}`, message: b.message })) })

/** Reads only: what one edit would do to the structure of the event, and what would stop it. */
export function previewEventEdit(real: Store, access: Access | null | undefined, eventId: string, op: Op, now: Date): Result<EditPreview> {
  if (!mayManageEvents(access)) return fail('NOT_ALLOWED', 'Doar organizatorul și proprietarul schimbă structura unui eveniment.')
  const event = real.evenimente.get(eventId)
  const view = event ? eventStore(real, eventId) : null
  if (!event || !view) return fail('EVENT_NOT_FOUND', 'Evenimentul nu există.')
  if (event.template === null) return fail('NO_TEMPLATE', 'Alege mai întâi șablonul de organigramă.')
  if (!allowedEdit(op)) return fail('OP_NOT_ALLOWED', 'Asta nu se poate face pe un eveniment pregătit: aici se redenumește, se șterge un post sau o echipă fără oameni și se adaugă un post sub o echipă.')
  const edits = event.edits ?? []
  if (edits.length >= MAX_EVENT_EDITS) return fail('EDIT_LIMIT', `Un eveniment ține cel mult ${MAX_EVENT_EDITS} de schimbări peste șablon.`)
  const model = modelOf(event.template, edits)
  if (!model) return fail('NO_TEMPLATE', 'Șablonul nu există.')
  const done = performOp(model, op, EDITOR, { now })
  if (!done.ok) return done
  const { patch } = done.value
  if (patch.length === 0) return fail('NOTHING', 'Schimbarea nu schimbă nimic.')
  const set = deletionOfPatch(patch)
  const renamed = patch.filter((e) => e.u && e.from && ('title' in e.from || 'name' in e.from || 'display_name' in e.from)).length
  return {
    ok: true,
    value: {
      label: done.value.label,
      added: patch.filter((e) => e.c === 'posts' && !e.u && e.from === null).length,
      removed_posts: set.posts.length,
      removed_teams: set.subdepartments.length,
      renamed,
      blockers: eventBlockers(view, set, now),
      fingerprint: fingerprint([eventId, edits.length, op, patch.map((e) => [e.c, e.id, e.u ?? false, JSON.stringify(e.to)])]),
    },
  }
}

/** Puts the edit on the event: only the one the preview showed (its fingerprint), only when nothing points at what it removes. One line in the journal. */
export function applyEventEdit(real: Store, access: Access | null | undefined, eventId: string, op: Op, confirm: string, now: Date): Result<{ label: string }> {
  const p = previewEventEdit(real, access, eventId, op, now)
  if (!p.ok) return p
  if (p.value.fingerprint !== confirm) return fail('EDIT_STALE', 'Structura sau schimbarea s-au modificat de la previzualizare. Privește din nou ce se schimbă, apoi confirmă.')
  if (p.value.blockers.length > 0) return refused(p.value.blockers)
  const event = real.evenimente.get(eventId)!
  real.evenimente.set(eventId, { ...event, edits: [...(event.edits ?? []), op], updated_at: now.toISOString() })
  append(real, { type: 'evenimente.structure_edited', actor: null, subject: eventId, data: { event_id: eventId, label: p.value.label, op: op.t, code: op.t === 'add' ? op.parent.id : op.t === 'rename' || op.t === 'delete' ? op.node.id : '', name: op.t === 'rename' || op.t === 'add' ? op.name : '', by: 'organizator' }, synthetic: true }, now)
  return { ok: true, value: { label: p.value.label } }
}

/** Takes back the last edit, unless that would take a post from somebody who stands on it now. */
export function undoEventEdit(real: Store, access: Access | null | undefined, eventId: string, now: Date): Result<{ label: string }> {
  if (!mayManageEvents(access)) return fail('NOT_ALLOWED', 'Doar organizatorul și proprietarul schimbă structura unui eveniment.')
  const event = real.evenimente.get(eventId)
  const view = event ? eventStore(real, eventId) : null
  if (!event || !view) return fail('EVENT_NOT_FOUND', 'Evenimentul nu există.')
  const edits = event.edits ?? []
  if (edits.length === 0) return fail('NOTHING', 'Nu mai e nimic de anulat.')
  const current = modelOf(event.template, edits)
  const before = modelOf(event.template, edits.slice(0, -1))
  if (!current || !before) return fail('NO_TEMPLATE', 'Șablonul nu există.')
  const blockers = eventBlockers(view, deletionOfPatch(diffPatch(current, before)), now)
  if (blockers.length > 0) return refused(blockers)
  real.evenimente.set(eventId, { ...event, edits: edits.slice(0, -1), updated_at: now.toISOString() })
  append(real, { type: 'evenimente.structure_edited', actor: null, subject: eventId, data: { event_id: eventId, label: 'Ultima schimbare a fost anulată.', op: 'undo', by: 'organizator' }, synthetic: true }, now)
  return { ok: true, value: { label: 'Ultima schimbare a structurii a fost anulată.' } }
}

/** What the screen can ask for. */
export const EDIT_ACTS = ['rename', 'remove', 'add'] as const
export type EditAct = (typeof EDIT_ACTS)[number]
export const isEditAct = (v: unknown): v is EditAct => typeof v === 'string' && (EDIT_ACTS as readonly string[]).includes(v)

/** The node of the event's structure with this code (a post `47a.1`, a team `sub-3a`, a department `dep-03`, a direction, a place), or null. */
export function nodeByCode(view: Store, raw: string): NodeRef | null {
  const code = raw.trim()
  if (code === '') return null
  if (view.posts.has(code)) return { kind: 'post', id: code }
  if (view.subdepartments.has(code)) return { kind: 'subdepartment', id: code }
  if (view.departments.has(code)) return { kind: 'department', id: code }
  if (view.directions.has(code)) return { kind: 'direction', id: code }
  if (view.workPoints.has(code)) return { kind: 'workpoint', id: code }
  return null
}

/** The operation a form asks for, or null when the code names nothing in the event's structure. `name`: the new name (a rename) or the title of the new post (an add). */
export function opFromForm(view: Store, act: EditAct, code: string, name: string): Op | null {
  const node = nodeByCode(view, code)
  if (!node) return null
  switch (act) {
    case 'rename':
      return { t: 'rename', node, name }
    case 'remove':
      return { t: 'delete', node }
    case 'add':
      return { t: 'add', kind: 'post', parent: node, name }
  }
}
