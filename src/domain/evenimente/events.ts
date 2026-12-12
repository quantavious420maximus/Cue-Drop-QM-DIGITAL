import type { Access } from '../acces/access'
import { append } from '../journal'
import { fold } from '../oameni/people'
import { EMPTY_OAMENI } from '../oameni/types'
import type { Store } from '../store'
import { templateById } from '../structura/builder/templates'
import { EMPTY_TEREN } from '../teren/types'
import { fail, failAll, MAX_DAYS, MAX_EVENTS, NAME_MAX, NAME_MIN, VENUE_MAX, type ErrorCode, type EventRecord, type Result, type Step } from './types'

const SEQ = 'evenimente_seq'
const DAY = 86_400_000

/** Who may prepare events and switch to them: the owner and the organiser. A post of any level, a client, an artist, the team: nobody. */
export const mayManageEvents = (access: Access | null | undefined): boolean => !!access && (access.kind === 'owner' || access.claim.role === 'organizator')

/** The author written in the journal. */
export const authorOf = (access: Access): string => (access.kind === 'owner' ? 'proprietar' : 'organizator')

/** The events, oldest first. Reading never writes. */
export const listEvents = (store: Store): EventRecord[] => [...store.evenimente.values()].sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id))

export const eventById = (store: Store, id: string): EventRecord | undefined => store.evenimente.get(id)

export interface EventDetails {
  name: string
  starts_on: string
  ends_on: string
  venue: string
}

/** Text kept as one plain line: control characters dropped, blanks folded, trimmed. */
const line = (raw: unknown): string => (typeof raw === 'string' ? raw.replace(/[\u0000-\u001F\u007F]+/g, ' ').replace(/\s+/g, ' ').trim() : '')

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/
/** The day as milliseconds at midnight UTC, or null when it is not a real calendar day (`2026-02-30` is not). */
function dayMs(v: string): number | null {
  if (!ISO_DAY.test(v)) return null
  const ms = Date.parse(`${v}T00:00:00Z`)
  return Number.isNaN(ms) || new Date(ms).toISOString().slice(0, 10) !== v ? null : ms
}

/** Checks the details of the first step. All the reasons come back together, so the screen can mark every field at once. */
export function checkDetails(input: Partial<Record<keyof EventDetails, unknown>>, now: Date): Result<EventDetails> {
  const name = line(input.name)
  const venue = line(input.venue)
  const starts_on = line(input.starts_on)
  const ends_on = line(input.ends_on) || starts_on
  const errors: ErrorCode[] = []
  if (name === '') errors.push('NAME_MISSING')
  else if (name.length < NAME_MIN) errors.push('NAME_SHORT')
  else if (name.length > NAME_MAX) errors.push('NAME_LONG')
  if (venue === '') errors.push('VENUE_MISSING')
  else if (venue.length > VENUE_MAX) errors.push('VENUE_LONG')
  const a = dayMs(starts_on)
  const b = dayMs(ends_on)
  if (a === null || b === null) errors.push('DATE_BAD')
  else {
    const today = Date.parse(`${now.toISOString().slice(0, 10)}T00:00:00Z`)
    if (a < today) errors.push('START_PAST')
    if (b < a) errors.push('END_BEFORE_START')
    else if ((b - a) / DAY + 1 > MAX_DAYS) errors.push('TOO_LONG')
  }
  return errors.length > 0 ? failAll(errors) : { ok: true, value: { name, starts_on, ends_on, venue } }
}

const nameTaken = (store: Store, name: string, except?: string): boolean => listEvents(store).some((e) => e.id !== except && fold(e.name) === fold(name))

/** The first step: makes the event, in preparation, with nobody on it and no structure yet. The active demo event is not read or written. */
export function createEvent(store: Store, access: Access | null | undefined, input: Partial<Record<keyof EventDetails, unknown>>, now: Date): Result<EventRecord> {
  if (!access || !mayManageEvents(access)) return fail('NOT_ALLOWED')
  const checked = checkDetails(input, now)
  if (!checked.ok) return checked
  if (store.evenimente.size >= MAX_EVENTS) return fail('LIMIT_EVENTS')
  if (nameTaken(store, checked.value.name)) return fail('NAME_TAKEN')
  const n = (store.counters.get(SEQ) ?? 0) + 1
  store.counters.set(SEQ, n)
  const by = authorOf(access)
  const event: EventRecord = { id: `ev${n}`, ...checked.value, status: 'pregatire', template: null, created_at: now.toISOString(), created_by: by, updated_at: now.toISOString(), setup_done_at: null, people: EMPTY_OAMENI, teren: EMPTY_TEREN, counters: {} }
  store.evenimente.set(event.id, event)
  append(store, { type: 'evenimente.created', actor: null, subject: event.id, data: { event_id: event.id, by }, synthetic: true }, now)
  return { ok: true, value: event }
}

/** Changes the details of an event (the first step again). */
export function updateDetails(store: Store, access: Access | null | undefined, id: string, input: Partial<Record<keyof EventDetails, unknown>>, now: Date): Result<EventRecord> {
  if (!access || !mayManageEvents(access)) return fail('NOT_ALLOWED')
  const event = store.evenimente.get(id)
  if (!event) return fail('EVENT_NOT_FOUND')
  const checked = checkDetails(input, now)
  if (!checked.ok) return checked
  if (nameTaken(store, checked.value.name, id)) return fail('NAME_TAKEN')
  const next: EventRecord = { ...event, ...checked.value, updated_at: now.toISOString() }
  store.evenimente.set(id, next)
  append(store, { type: 'evenimente.details_changed', actor: null, subject: id, data: { event_id: id, by: authorOf(access) }, synthetic: true }, now)
  return { ok: true, value: next }
}

/** The second step: which template the structure is made from. Refused once people stand on posts, since the posts would change under them. */
export function chooseTemplate(store: Store, access: Access | null | undefined, id: string, templateId: string, now: Date): Result<EventRecord> {
  if (!access || !mayManageEvents(access)) return fail('NOT_ALLOWED')
  const event = store.evenimente.get(id)
  if (!event) return fail('EVENT_NOT_FOUND')
  if (!templateById(templateId)) return fail('UNKNOWN_TEMPLATE')
  if (event.template === templateId) return { ok: true, value: event }
  if (event.people.people.some((p) => p.post_id !== null && p.revoked_at === null) || event.people.invitations.length > 0) return fail('TEMPLATE_LOCKED')
  // the edits were made on the old template: they would not mean anything on the new one
  const next: EventRecord = { ...event, template: templateId, edits: [], updated_at: now.toISOString() }
  store.evenimente.set(id, next)
  append(store, { type: 'evenimente.template_chosen', actor: null, subject: id, data: { event_id: id, template: templateId, by: authorOf(access) }, synthetic: true }, now)
  return { ok: true, value: next }
}

/** The last step: the wizard is done. The event stays in preparation; this only says the five steps were walked. Saying it twice changes nothing. */
export function finishSetup(store: Store, access: Access | null | undefined, id: string, now: Date): Result<EventRecord> {
  if (!access || !mayManageEvents(access)) return fail('NOT_ALLOWED')
  const event = store.evenimente.get(id)
  if (!event) return fail('EVENT_NOT_FOUND')
  if (event.template === null) return fail('NO_TEMPLATE')
  if (event.setup_done_at !== null) return { ok: true, value: event }
  const next: EventRecord = { ...event, setup_done_at: now.toISOString(), updated_at: now.toISOString() }
  store.evenimente.set(id, next)
  append(store, { type: 'evenimente.setup_done', actor: null, subject: id, data: { event_id: id, by: authorOf(access) }, synthetic: true }, now)
  return { ok: true, value: next }
}

/** The furthest step that makes sense to open: the first one whose work is not done yet (five once everything is). */
export function stepReached(event: EventRecord): Step {
  if (event.template === null) return 2
  if (event.people.people.length === 0) return 3
  if (event.people.invitations.length === 0) return 4
  return 5
}
