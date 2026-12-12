'use server'

import { revalidatePath } from 'next/cache'
import { isAccreditationType } from '../../../domain/acreditari/types'
import { addPerson, commitImport, planImport, type ImportReport, type PlannedRow } from '../../../domain/oameni/import'
import { inviteToPost, revokeInvitation } from '../../../domain/oameni/invitations'
import { assignPerson, matchName, postIndex, reachable, revokePerson } from '../../../domain/oameni/people'
import { peopleScope, type PeopleScope } from '../../../domain/oameni/scope'
import { plain } from '../../../domain/oameni/state'
import { MAX_CSV_CHARS } from '../../../domain/oameni/types'
import type { Store } from '../../../domain/store'
import { currentAccess } from '../../../lib/session'
import { actionStore } from '../../../twin/active'
import { eventIdText } from '../../../domain/evenimente/active'
import { readStore, withStore } from '../../../twin/request'

const PATH = '/consola/oameni'

/** What an action answers with: success with what the screen needs, or the codes of why not (the screen words them in its own language). */
export type Answer<T = unknown> = ({ ok: true } & T) | { ok: false; codes: string[] }

const no = (...codes: string[]): { ok: false; codes: string[] } => ({ ok: false, codes })
const refused = no('NOT_ALLOWED')
const text = (v: unknown, cap: number): string => (typeof v === 'string' ? v.slice(0, cap) : '')

/** Who is asking, worked out here: nothing the browser sends decides how far the caller reaches. */
async function scopeNow(store: Store, now: Date): Promise<PeopleScope | null> {
  return peopleScope(store, await currentAccess(), now)
}

/**
 * The store an action works in: the one of the event the page drew (`eventId`; null or nothing is the demo event). A name that is not an event id, or an
 * event the caller may not open, is the same refusal as no right at all.
 */
async function targetOf(real: Store, eventId: unknown): Promise<Store | null> {
  const id = eventId === null || eventId === undefined ? null : eventIdText(eventId)
  if (eventId !== null && eventId !== undefined && id === null) return null
  return actionStore(real, await currentAccess(), id)
}

export interface PlanView {
  rows: PlannedRow[]
  ignored: string[]
  add: number
  skip: number
}

/** Reads and checks a pasted or uploaded CSV. Writes nothing at all. */
export async function previewImportAction(csv: unknown, eventId: string | null = null): Promise<Answer<{ plan: PlanView }>> {
  const body = text(csv, MAX_CSV_CHARS + 1)
  // a read, not a `withStore`: the preview must leave the store, and its saved copy, exactly as it was
  const store = await targetOf(await readStore(), eventId)
  if (!store) return refused
  const scope = await scopeNow(store, new Date())
  if (!scope) return refused
  const plan = planImport(store, scope, body)
  if (!plan.ok) return no(...plan.errors.map((e) => e.code))
  const { rows, ignored, add, skip } = plan.value
  return { ok: true, plan: { rows, ignored, add, skip } }
}

/** Confirms an import: the text is checked again against what is there now, and only the rows that still pass are written. */
export async function confirmImportAction(csv: unknown, eventId: string | null = null): Promise<Answer<{ report: ImportReport }>> {
  const body = text(csv, MAX_CSV_CHARS + 1)
  return withStore(async (real) => {
    const now = new Date()
    const store = await targetOf(real, eventId)
    if (!store) return refused
    const scope = await scopeNow(store, now)
    if (!scope) return refused
    const r = commitImport(store, scope, body, now)
    if (!r.ok) return no(...r.errors.map((e) => e.code))
    revalidatePath(PATH)
    return { ok: true, report: r.value }
  })
}

export async function addPersonAction(input: unknown, eventId: string | null = null): Promise<Answer<{ name: string }>> {
  const o = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>
  const fields = { name: text(o.name, 300), email: text(o.email, 300), phone: text(o.phone, 300), firm: text(o.firm, 300), post: text(o.post, 300) }
  return withStore(async (real) => {
    const now = new Date()
    const store = await targetOf(real, eventId)
    if (!store) return refused
    const scope = await scopeNow(store, now)
    if (!scope) return refused
    const r = addPerson(store, scope, fields, now)
    if (!r.ok) return no(...r.errors.map((e) => e.code))
    revalidatePath(PATH)
    return { ok: true, name: r.value.name }
  })
}

/** Puts a person on a post, or moves them: the post is a code or a name, resolved inside the caller's reach. */
export async function placePersonAction(personId: unknown, postRef: unknown, eventId: string | null = null): Promise<Answer<{ name: string }>> {
  const id = text(personId, 60)
  const ref = plain(text(postRef, 300))
  return withStore(async (real) => {
    const now = new Date()
    const store = await targetOf(real, eventId)
    if (!store) return refused
    const scope = await scopeNow(store, now)
    if (!scope) return refused
    const match = matchName(store, scope, postIndex(store), ref)
    if (match.kind === 'none') return no('POST_UNKNOWN')
    if (match.kind === 'unknown') return no('POST_UNKNOWN')
    if (match.kind === 'out') return no('POST_OUT_OF_SCOPE')
    if (match.kind === 'ambiguous') return no('POST_AMBIGUOUS')
    const r = assignPerson(store, scope, id, match.post.id, now)
    if (!r.ok) return no(...r.errors.map((e) => e.code))
    revalidatePath(PATH)
    return { ok: true, name: r.value.person.name }
  })
}

export async function revokePersonAction(personId: unknown, eventId: string | null = null): Promise<Answer<{ name: string }>> {
  const id = text(personId, 60)
  return withStore(async (real) => {
    const now = new Date()
    const store = await targetOf(real, eventId)
    if (!store) return refused
    const scope = await scopeNow(store, now)
    if (!scope) return refused
    const r = revokePerson(store, scope, id, now)
    if (!r.ok) return no(...r.errors.map((e) => e.code))
    revalidatePath(PATH)
    return { ok: true, name: r.value.name }
  })
}

export async function inviteAction(personId: unknown, hours: unknown, type?: unknown, eventId: string | null = null): Promise<Answer<{ name: string }>> {
  const id = text(personId, 60)
  const h = Number(hours)
  const kind = isAccreditationType(type) ? type : 'staff'
  return withStore(async (real) => {
    const now = new Date()
    const store = await targetOf(real, eventId)
    if (!store) return refused
    const scope = await scopeNow(store, now)
    if (!scope) return refused
    const r = inviteToPost(store, scope, id, h, now, { type: kind })
    if (!r.ok) return no(...r.errors.map((e) => e.code))
    revalidatePath(PATH)
    revalidatePath('/consola/acreditari')
    return { ok: true, name: reachable(store, scope, id)?.name ?? '' }
  })
}

export async function revokeInvitationAction(invitationId: unknown, eventId: string | null = null): Promise<Answer> {
  const id = text(invitationId, 60)
  return withStore(async (real) => {
    const now = new Date()
    const store = await targetOf(real, eventId)
    if (!store) return refused
    const scope = await scopeNow(store, now)
    if (!scope) return refused
    const r = revokeInvitation(store, scope, id, now)
    if (!r.ok) return no(...r.errors.map((e) => e.code))
    revalidatePath(PATH)
    return { ok: true }
  })
}
