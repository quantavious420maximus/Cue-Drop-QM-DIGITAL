import { append } from '../journal'
import { simRunOf } from '../control/state'
import { isAll, type Scope } from '../control/scope'
import type { Store } from '../store'
import type { Post } from '../structura/types'
import { mayAttach, objectLabel, threadVisible, inBox, type Box } from './access'
import { MENTIONS_MAX, MESSAGE_MAX, isObjectKind, type Message, type ObjectRef, type Result, type Thread } from './types'

export const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

/** Counts every change of what the screens show (a new message, a handoff moving). A screen reads it with the poll it already makes, and reloads its lists when it moves. */
export const STAMP_KEY = 'mesaje_stamp'
export const messagingStamp = (store: Store): number => store.counters.get(STAMP_KEY) ?? 0
export const touchMessaging = (store: Store): void => void store.counters.set(STAMP_KEY, messagingStamp(store) + 1)

const pad = (n: number): string => String(n).padStart(4, '0')
export function nextId(store: Store, counter: string, prefix: string): string {
  const n = (store.counters.get(counter) ?? 0) + 1
  store.counters.set(counter, n)
  return `${prefix}-${pad(n)}`
}

/**
 * The text of a message as it is kept: line ends made `\n`, control characters (but not new lines and tabs) dropped, trimmed. Never interpreted:
 * no markup, no markdown, no links. Empty or over `MESSAGE_MAX` characters is refused.
 */
export function cleanText(raw: unknown): Result<string> {
  if (typeof raw !== 'string') return fail('BAD_TEXT', 'Mesajul trebuie să fie text.')
  const text = raw.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim()
  if (text === '') return fail('EMPTY_TEXT', 'Mesajul e gol.')
  if (text.length > MESSAGE_MAX) return fail('TEXT_TOO_LONG', `Mesajul are peste ${MESSAGE_MAX} de caractere.`)
  return { ok: true, value: text }
}

/** The mark of the simulation run that is on, for a thread or a message written now. */
const mark = (store: Store): { sim_run?: string } => {
  const run = simRunOf(store)
  return run !== undefined ? { sim_run: run } : {}
}

const unique = <T>(list: readonly T[]): T[] => [...new Set(list)]

export interface SendInput {
  from_post_id: string
  text: string
  /** A reply in an existing thread. */
  thread_id?: string | null
  /** A new thread to a department, or to a post, or both. */
  to_department_id?: string | null
  to_post_id?: string | null
  /** What a new thread is about. */
  object?: ObjectRef | null
  subject?: string | null
  /** Picked from the list of posts, never typed. */
  mentions?: readonly string[]
}

/** The department a post answers to: its own, else null (a director of a direction has none of its own). */
export const departmentOfPost = (store: Store, postId: string): string | null => store.posts.get(postId)?.department_id ?? null

/** Adds a message to a thread and the thread's bookkeeping; the one place messages are written. */
export function writeMessage(store: Store, thread: Thread, input: { from_post_id: string; text: string; mentions: string[]; to_department_id: string | null; to_post_id: string | null }, now: Date): { thread: Thread; message: Message } {
  const n = thread.message_count + 1
  const message: Message = { id: nextId(store, 'message_seq', 'msg'), thread_id: thread.id, n, from_post_id: input.from_post_id, at: now.toISOString(), text: input.text, mentions: input.mentions, to_department_id: input.to_department_id, to_post_id: input.to_post_id, ...mark(store) }
  store.messages.set(message.id, message)
  const next: Thread = { ...thread, message_count: n, last_at: message.at, post_ids: unique([...thread.post_ids, input.from_post_id, ...input.mentions, ...(input.to_post_id ? [input.to_post_id] : [])]), department_ids: unique([...thread.department_ids, ...(input.to_department_id ? [input.to_department_id] : [])]) }
  store.threads.set(thread.id, next)
  touchMessaging(store)
  append(store, { type: 'mesaje.message_sent', actor: input.from_post_id, subject: `thread:${thread.id}`, data: { thread_id: thread.id, message_id: message.id, to_department_id: input.to_department_id, to_post_id: input.to_post_id, mentions: input.mentions.length }, synthetic: true }, now)
  return { thread: next, message }
}

/** The mentions of a message: existing posts, unique, at most `MENTIONS_MAX`. */
export function checkMentions(store: Store, mentions: readonly string[] | undefined): Result<string[]> {
  const list = unique(mentions ?? [])
  if (list.length > MENTIONS_MAX) return fail('TOO_MANY_MENTIONS', `Cel mult ${MENTIONS_MAX} mențiuni într-un mesaj.`)
  const missing = list.find((id) => !store.posts.has(id))
  return missing ? fail('POST_NOT_FOUND', `Postul ${missing} nu există.`) : { ok: true, value: list }
}

/** The actor of a write: the session may only write as its own post; the owner and the organiser name the post they write as. */
export function checkActor(store: Store, scope: Scope | null, postId: string): Result<Post> {
  if (!scope) return fail('NOT_ENTITLED', 'Nu ești autentificat.')
  const post = store.posts.get(postId)
  if (!post) return fail('POST_NOT_FOUND', `Postul ${postId} nu există.`)
  if (!isAll(scope) && scope.post_id !== post.id) return fail('NOT_ENTITLED', 'Scrii doar în numele postului tău.')
  return { ok: true, value: post }
}

/** Where a new thread goes and what it is about: the participants, the kind and the subject. Null for a request that names nobody and nothing. */
export function newThread(store: Store, scope: Scope, from: Post, input: { to_department_id: string | null; to_post_id: string | null; object: ObjectRef | null; subject: string | null; handoff_id?: string | null }, now: Date): Result<Thread> {
  const { to_department_id, to_post_id, object } = input
  if (to_department_id && !store.departments.has(to_department_id)) return fail('DEPARTMENT_NOT_FOUND', `Departamentul ${to_department_id} nu există.`)
  if (to_post_id && !store.posts.has(to_post_id)) return fail('POST_NOT_FOUND', `Postul ${to_post_id} nu există.`)
  if (!to_department_id && !to_post_id) return fail('NO_RECIPIENT', 'Spune cui scrii: un departament sau un post.')
  if (object) {
    if (!isObjectKind(object.kind) || typeof object.id !== 'string' || object.id === '') return fail('BAD_OBJECT', 'Obiectul firului nu e valid.')
    if (!mayAttach(store, scope, object, now)) return fail('NOT_ENTITLED', 'Nu poți scrie despre un lucru pe care nu îl vezi.')
  }
  const fromDepartment = from.department_id
  const departments = unique([...(fromDepartment && to_department_id ? [fromDepartment] : []), ...(to_department_id ? [to_department_id] : [])])
  const toName = to_post_id ? (store.posts.get(to_post_id)?.title ?? to_post_id) : (store.departments.get(to_department_id ?? '')?.name ?? '')
  const subject = (input.subject ?? '').trim().slice(0, 140) || (object ? objectLabel(store, object) : `Mesaj către ${toName}`)
  const kind: Thread['kind'] = object ? 'obiect' : to_department_id && fromDepartment && fromDepartment !== to_department_id ? 'departamente' : 'directa'
  const thread: Thread = {
    id: nextId(store, 'thread_seq', 'fir'),
    kind,
    subject,
    object: object ?? null,
    department_ids: departments,
    post_ids: unique([from.id, ...(to_post_id ? [to_post_id] : [])]),
    created_by_post_id: from.id,
    created_at: now.toISOString(),
    last_at: now.toISOString(),
    message_count: 0,
    handoff_id: input.handoff_id ?? null,
    ...mark(store),
  }
  store.threads.set(thread.id, thread)
  return { ok: true, value: thread }
}

/**
 * Sends a message: a reply in a thread the session can read, or a new thread to a department or a post (about an object, when one is named).
 * The text is kept as plain text; mentions are posts. A session writes only as its own post. Writes the message and a line in the journal.
 */
export function sendMessage(store: Store, scope: Scope | null, input: SendInput, now: Date): Result<{ thread: Thread; message: Message }> {
  const actor = checkActor(store, scope, input.from_post_id)
  if (!actor.ok) return actor
  const text = cleanText(input.text)
  if (!text.ok) return text
  const mentions = checkMentions(store, input.mentions)
  if (!mentions.ok) return mentions
  const to_department_id = input.to_department_id || null
  const to_post_id = input.to_post_id || null
  let thread: Thread
  if (input.thread_id) {
    const found = store.threads.get(input.thread_id)
    if (!found || !threadVisible(store, scope, found)) return fail('THREAD_NOT_FOUND', 'Firul nu există.')
    thread = found
    if (to_department_id && !store.departments.has(to_department_id)) return fail('DEPARTMENT_NOT_FOUND', `Departamentul ${to_department_id} nu există.`)
    if (to_post_id && !store.posts.has(to_post_id)) return fail('POST_NOT_FOUND', `Postul ${to_post_id} nu există.`)
  } else {
    const created = newThread(store, scope!, actor.value, { to_department_id, to_post_id, object: input.object ?? null, subject: input.subject ?? null }, now)
    if (!created.ok) return created
    thread = created.value
  }
  return { ok: true, value: writeMessage(store, thread, { from_post_id: actor.value.id, text: text.value, mentions: mentions.value, to_department_id, to_post_id }, now) }
}

type Plain = Omit<SendInput, 'to_department_id' | 'to_post_id' | 'thread_id'>

/** Sends a message to a whole department (the voice assistant's „write to Security”). */
export const sendMessageToDepartment = (store: Store, scope: Scope | null, input: Plain & { department_id: string }, now: Date) => sendMessage(store, scope, { ...input, to_department_id: input.department_id }, now)

/** Sends a message to one post. */
export const sendMessageToPost = (store: Store, scope: Scope | null, input: Plain & { post_id: string }, now: Date) => sendMessage(store, scope, { ...input, to_post_id: input.post_id }, now)

/** The threads a session may read, newest first; one box only when `box` is given (and the session may open it). */
export function visibleThreads(store: Store, scope: Scope | null, box?: Box | null): Thread[] {
  return [...store.threads.values()]
    .filter((t) => threadVisible(store, scope, t) && (!box || inBox(box, t)))
    .sort((a, b) => b.last_at.localeCompare(a.last_at) || b.id.localeCompare(a.id))
}

/** The messages of a thread, oldest first. */
export const messagesOf = (store: Store, threadId: string): Message[] => [...store.messages.values()].filter((m) => m.thread_id === threadId).sort((a, b) => a.n - b.n)

export interface MentionCandidate {
  post_id: string
  title: string
  holder: string
  department: string
}

/**
 * The posts a message in this thread may mention, to pick from: the posts already in it, and the heads and leads of the departments in it and of the
 * sender's own. A short list (at most 80), not the whole structure; a session picks, never types.
 */
export function mentionCandidates(store: Store, scope: Scope | null, threadId: string | null, fromPostId: string): MentionCandidate[] {
  if (!scope) return []
  const thread = threadId ? store.threads.get(threadId) : null
  if (thread && !threadVisible(store, scope, thread)) return []
  const departments = new Set<string>([...(thread?.department_ids ?? [])])
  const own = departmentOfPost(store, fromPostId)
  if (own) departments.add(own)
  const ids = new Set<string>(thread?.post_ids ?? [])
  for (const p of store.posts.values()) if (p.department_id && departments.has(p.department_id) && (p.level === 'sef_departament' || p.level === 'sef_echipa')) ids.add(p.id)
  return [...ids]
    .map((id) => store.posts.get(id))
    .filter((p): p is Post => !!p && p.id !== fromPostId)
    .map((p) => ({ post_id: p.id, title: p.title, holder: p.holder, department: store.departments.get(p.department_id ?? '')?.name ?? store.directions.get(p.direction_id)?.name ?? '' }))
    .sort((a, b) => a.department.localeCompare(b.department, 'ro') || a.title.localeCompare(b.title, 'ro'))
    .slice(0, 80)
}
