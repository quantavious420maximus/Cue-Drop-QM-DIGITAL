import { append } from '../journal'
import { isAll, type Scope } from '../control/scope'
import type { Store } from '../store'
import type { Post } from '../structura/types'
import { headPostOf, isHeadPost } from '../departament/access'
import { mayUseBox, threadVisible } from './access'
import { checkActor, cleanText, fail, newThread, nextId, touchMessaging, writeMessage } from './messages'
import { HANDOFF_STATUS_LABEL, isObjectKind, isOpenStatus, type Handoff, type HandoffStatus, type ObjectRef, type Result } from './types'

export interface HandoffInput {
  from_post_id: string
  subject: string
  detail?: string
  /** ISO: when it has to be done. */
  due: string
  object?: ObjectRef | null
  /** Hand over to a department (`predare`)… */
  to_department_id?: string | null
}

const SUBJECT_MAX = 140

function checkCommon(store: Store, scope: Scope | null, input: HandoffInput): Result<{ from: Post; subject: string; detail: string }> {
  const actor = checkActor(store, scope, input.from_post_id)
  if (!actor.ok) return actor
  const subject = (input.subject ?? '').trim()
  if (subject === '') return fail('EMPTY_SUBJECT', 'Spune ce se predă.')
  if (subject.length > SUBJECT_MAX) return fail('SUBJECT_TOO_LONG', `Titlul are peste ${SUBJECT_MAX} de caractere.`)
  if (typeof input.due !== 'string' || Number.isNaN(Date.parse(input.due))) return fail('BAD_DUE', 'Termenul nu e o dată validă.')
  const detail = (input.detail ?? '').trim() === '' ? { ok: true as const, value: '' } : cleanText(input.detail)
  if (!detail.ok) return detail
  if (input.object && !isObjectKind(input.object.kind)) return fail('BAD_OBJECT', 'Obiectul nu e valid.')
  return { ok: true, value: { from: actor.value, subject, detail: detail.value } }
}

/** The message that opens a handoff's thread: the subject, the term and the detail, in plain words. */
const openingText = (subject: string, detail: string, due: string, to: string): string => `Predare către ${to}: ${subject}. Termen: ${due.slice(0, 16).replace('T', ' ')}.${detail ? `\n${detail}` : ''}`

function create(store: Store, scope: Scope, kind: Handoff['kind'], from: Post, subject: string, detail: string, input: HandoffInput, to: { department_id: string | null; post_id: string | null }, now: Date): Result<Handoff> {
  const id = nextId(store, 'handoff_seq', 'pre')
  const thread = newThread(store, scope, from, { to_department_id: to.department_id, to_post_id: to.post_id, object: input.object ?? null, subject, handoff_id: id }, now)
  if (!thread.ok) return thread
  const toName = to.post_id ? (store.posts.get(to.post_id)?.title ?? to.post_id) : (store.departments.get(to.department_id ?? '')?.name ?? '')
  const text = cleanText(openingText(subject, detail, input.due, toName))
  if (!text.ok) return text
  const written = writeMessage(store, thread.value, { from_post_id: from.id, text: text.value, mentions: [], to_department_id: to.department_id, to_post_id: to.post_id }, now)
  const handoff: Handoff = {
    id,
    kind,
    thread_id: written.thread.id,
    subject,
    detail,
    object: input.object ?? null,
    from_post_id: from.id,
    from_department_id: from.department_id,
    to_department_id: to.department_id,
    to_post_id: to.post_id,
    due: new Date(input.due).toISOString(),
    status: 'trimisa',
    refuse_reason: null,
    created_at: now.toISOString(),
    updated_at: now.toISOString(),
    history: [{ status: 'trimisa', at: now.toISOString(), by_post_id: from.id }],
  }
  store.handoffs.set(id, handoff)
  touchMessaging(store)
  append(store, { type: 'mesaje.handoff_created', actor: from.id, subject: `handoff:${id}`, data: { handoff_id: id, kind, thread_id: written.thread.id, to_department_id: to.department_id, to_post_id: to.post_id }, synthetic: true }, now)
  return { ok: true, value: handoff }
}

/** Hands a task to another department, with a term; the destination sees it in „Ce cere atenție” and in its box. A session hands over only as its own post. */
export function createHandoff(store: Store, scope: Scope | null, input: HandoffInput, now: Date): Result<Handoff> {
  const common = checkCommon(store, scope, input)
  if (!common.ok) return common
  const to = input.to_department_id ?? null
  if (!to || !store.departments.has(to)) return fail('DEPARTMENT_NOT_FOUND', 'Alege departamentul care primește.')
  if (to === common.value.from.department_id) return fail('SAME_DEPARTMENT', 'Predarea merge către alt departament; în același departament folosește atribuirea către un post.')
  return create(store, scope!, 'predare', common.value.from, common.value.subject, common.value.detail, input, { department_id: to, post_id: null }, now)
}

/** Assigns a task to one post. The assignee, and only the assignee, confirms receipt. */
export function assignTask(store: Store, scope: Scope | null, input: Omit<HandoffInput, 'to_department_id'> & { to_post_id: string }, now: Date): Result<Handoff> {
  const common = checkCommon(store, scope, input)
  if (!common.ok) return common
  const target = store.posts.get(input.to_post_id)
  if (!target) return fail('POST_NOT_FOUND', `Postul ${input.to_post_id} nu există.`)
  if (target.id === common.value.from.id) return fail('SELF_ASSIGN', 'Nu îți poți atribui singur o sarcină.')
  return create(store, scope!, 'atribuire', common.value.from, common.value.subject, common.value.detail, input, { department_id: target.department_id, post_id: target.id }, now)
}

/**
 * Whether a post is the one that takes a handoff: the assignee for an assignment, the head of the receiving department for a handoff between departments.
 * A plain post of the receiving department reads the handoff (its thread is in the department's box) and does not answer it.
 */
export function isRecipient(store: Store, handoff: Handoff, postId: string): boolean {
  if (handoff.to_post_id) return handoff.to_post_id === postId
  const post = store.posts.get(postId)
  return !!post && handoff.to_department_id !== null && post.department_id === handoff.to_department_id && isHeadPost(store, post)
}

const LEVELS: Post['level'][] = ['directie_generala', 'director_directie', 'sef_departament', 'sef_echipa', 'executie']

/**
 * The post the organiser acts as on a handoff to a department that has no head post: the most senior post the department still has (the lowest id among
 * equals). Null when the handoff goes to a post, when the department has a head (the head is the one who answers) or when it has no post at all.
 */
export function standInFor(store: Store, handoff: Handoff): Post | null {
  const dep = handoff.to_department_id
  if (handoff.to_post_id || !dep || !store.departments.has(dep) || headPostOf(store, dep)) return null
  const posts = [...store.posts.values()].filter((p) => p.department_id === dep)
  posts.sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level) || a.id.localeCompare(b.id, 'en', { numeric: true }))
  return posts[0] ?? null
}

/** Whether a post may answer a handoff as this session: the recipient, or, for a department without a head, the organiser or the owner acting as the stand-in post. */
const mayAnswer = (store: Store, scope: Scope | null, handoff: Handoff, postId: string): boolean => isRecipient(store, handoff, postId) || (!!scope && isAll(scope) && standInFor(store, handoff)?.id === postId)

export type HandoffStep = 'primeste' | 'in_lucru' | 'inchide' | 'refuza'
export const HANDOFF_STEPS: readonly HandoffStep[] = ['primeste', 'in_lucru', 'inchide', 'refuza']
export const isHandoffStep = (v: unknown): v is HandoffStep => typeof v === 'string' && (HANDOFF_STEPS as readonly string[]).includes(v)

const FROM: Record<HandoffStep, readonly HandoffStatus[]> = {
  primeste: ['trimisa'],
  in_lucru: ['primita'],
  inchide: ['primita', 'in_lucru'],
  refuza: ['trimisa', 'primita'],
}
const TO: Record<HandoffStep, HandoffStatus> = { primeste: 'primita', in_lucru: 'in_lucru', inchide: 'inchisa', refuza: 'refuzata' }

/** The steps a post may take on a handoff now: none unless it is the recipient and the handoff is open. */
export function stepsFor(store: Store, handoff: Handoff, postId: string, scope: Scope | null = null): HandoffStep[] {
  if (!isOpenStatus(handoff.status) || !mayAnswer(store, scope, handoff, postId)) return []
  return HANDOFF_STEPS.filter((s) => FROM[s].includes(handoff.status))
}

/**
 * Moves a handoff one step: received, in work, closed, or refused with a reason. Only the recipient (the assignee, or a post of the receiving
 * department) moves it, and only in order. Each step is kept in its history, written as a message in its thread and in the journal.
 */
export function advanceHandoff(store: Store, scope: Scope | null, handoffId: string, step: HandoffStep, byPostId: string, now: Date, reason?: string): Result<Handoff> {
  const actor = checkActor(store, scope, byPostId)
  if (!actor.ok) return actor
  const handoff = store.handoffs.get(handoffId)
  if (!handoff) return fail('HANDOFF_NOT_FOUND', 'Predarea nu există.')
  const thread = store.threads.get(handoff.thread_id)
  if (!thread || (!isAll(scope!) && !threadVisible(store, scope, thread))) return fail('HANDOFF_NOT_FOUND', 'Predarea nu există.')
  if (!isHandoffStep(step)) return fail('BAD_STEP', 'Pasul nu există.')
  if (!mayAnswer(store, scope, handoff, actor.value.id)) return fail('NOT_ENTITLED', handoff.to_post_id ? 'Doar cel căruia i s-a atribuit sarcina o confirmă.' : 'Predarea o primește departamentul destinatar.')
  if (!isOpenStatus(handoff.status)) return fail('ALREADY_CLOSED', 'Predarea e încheiată.')
  if (!FROM[step].includes(handoff.status)) return fail('STEP_ORDER', `Din „${HANDOFF_STATUS_LABEL[handoff.status]}” nu se poate face acest pas.`)
  let why = ''
  if (step === 'refuza') {
    const cleaned = cleanText(reason ?? '')
    if (!cleaned.ok) return fail('REASON_REQUIRED', 'Un refuz are nevoie de un motiv.')
    why = cleaned.value
  }
  const status = TO[step]
  // the department has no head: the organiser answers in the name of its most senior post, and the history and the journal say so
  const standIn = !isRecipient(store, handoff, actor.value.id)
  const next: Handoff = { ...handoff, status, refuse_reason: step === 'refuza' ? why : handoff.refuse_reason, updated_at: now.toISOString(), history: [...handoff.history, { status, at: now.toISOString(), by_post_id: actor.value.id, ...(why ? { reason: why } : {}), ...(standIn ? { stand_in: true as const } : {}) }] }
  store.handoffs.set(handoff.id, next)
  const line = cleanText(`${HANDOFF_STATUS_LABEL[status]}: ${handoff.subject}.${why ? ` Motiv: ${why}` : ''}${standIn ? ' (Departamentul nu are șef: a răspuns organizatorul.)' : ''}`)
  if (line.ok) writeMessage(store, thread, { from_post_id: actor.value.id, text: line.value, mentions: [], to_department_id: null, to_post_id: null }, now)
  touchMessaging(store)
  append(store, { type: 'mesaje.handoff_status', actor: actor.value.id, subject: `handoff:${handoff.id}`, data: { handoff_id: handoff.id, from: handoff.status, to: status, ...(why ? { reason: why } : {}), ...(standIn ? { stand_in: true } : {}) }, synthetic: true }, now)
  return { ok: true, value: next }
}

export interface OpenHandoff {
  handoff: Handoff
  /** `incoming`: the department (or post) receives it; `outgoing`: it handed it over; `all`: the session sees every handoff and is neither side. */
  direction: 'incoming' | 'outgoing' | 'all'
}

/**
 * A department's open handoffs, coming in and going out, most urgent term first (the voice assistant's „what is waiting for Security”). Empty for a
 * department the session may not open (its own and those it owns; the owner and the organiser open any).
 */
export function listOpenHandoffs(store: Store, scope: Scope | null, departmentId: string): OpenHandoff[] {
  if (!mayUseBox(store, scope, { kind: 'department', id: departmentId })) return []
  return [...store.handoffs.values()]
    .filter((h) => isOpenStatus(h.status) && (h.to_department_id === departmentId || h.from_department_id === departmentId))
    .map((h): OpenHandoff => ({ handoff: h, direction: h.to_department_id === departmentId ? 'incoming' : 'outgoing' }))
    .sort((a, b) => a.handoff.due.localeCompare(b.handoff.due) || a.handoff.id.localeCompare(b.handoff.id))
}

/**
 * The open handoffs a session has to look at: the ones whose thread it may read (so coming to its post or its department, or sent by them). The whole
 * scope sees every open one. `incoming` is what waits for it, `outgoing` what it handed over.
 */
export function handoffsForSession(store: Store, scope: Scope | null): OpenHandoff[] {
  if (!scope) return []
  return [...store.handoffs.values()]
    .filter((h) => {
      const thread = store.threads.get(h.thread_id)
      return isOpenStatus(h.status) && !!thread && threadVisible(store, scope, thread)
    })
    .map((h): OpenHandoff => ({ handoff: h, direction: isAll(scope) ? 'all' : (scope.post_id !== null && isRecipient(store, h, scope.post_id)) || (h.to_department_id !== null && (scope.department_ids.has(h.to_department_id) || (scope.post_id !== null && store.posts.get(scope.post_id)?.department_id === h.to_department_id))) ? 'incoming' : 'outgoing' }))
    .sort((a, b) => a.handoff.due.localeCompare(b.handoff.due) || a.handoff.id.localeCompare(b.handoff.id))
}
