import type { HandoffStep } from '../domain/mesaje/handoffs'
import type { ThreadDetail, ThreadRow } from '../domain/mesaje/views'
import { gql } from './control-client'

/** The messaging calls of the screens: one GraphQL read or write each. Reads never mark anything read; only `markRead` does, when somebody opens a thread. */

type Errors = { code: string; message: string }[]
export interface Done {
  ok: boolean
  error: string | null
  thread_id?: string
}

const failed = (errors?: Errors): Done => ({ ok: false, error: errors?.[0]?.message ?? 'Nu s-a putut trimite. Încearcă din nou.' })

export interface BoxArg {
  box?: 'department' | 'post' | null
  boxId?: string | null
}

const LIST = 'query ScenaThreads($box: String, $boxId: String) { scena_threads(box: $box, boxId: $boxId) }'
const ONE = 'query ScenaThread($id: String!, $box: String, $boxId: String) { scena_thread(id: $id, box: $box, boxId: $boxId) }'
const TARGETS = 'query ScenaTargets { scena_messageTargets }'
const SEND = 'mutation ScenaSend($fromPostId: String!, $text: String!, $threadId: String, $toDepartmentId: String, $toPostId: String, $objectKind: String, $objectId: String, $subject: String, $mentions: [String!]) { scena_sendMessage(fromPostId: $fromPostId, text: $text, threadId: $threadId, toDepartmentId: $toDepartmentId, toPostId: $toPostId, objectKind: $objectKind, objectId: $objectId, subject: $subject, mentions: $mentions) }'
const READ = 'mutation ScenaRead($threadId: String!, $box: String, $boxId: String) { scena_markThreadRead(threadId: $threadId, box: $box, boxId: $boxId) }'
const READ_ALL = 'mutation ScenaReadAll($box: String, $boxId: String) { scena_markAllRead(box: $box, boxId: $boxId) }'
const HANDOFF = 'mutation ScenaHandoff($fromPostId: String!, $toDepartmentId: String!, $subject: String!, $detail: String, $due: String!, $objectKind: String, $objectId: String) { scena_createHandoff(fromPostId: $fromPostId, toDepartmentId: $toDepartmentId, subject: $subject, detail: $detail, due: $due, objectKind: $objectKind, objectId: $objectId) }'
const ASSIGN = 'mutation ScenaAssign($fromPostId: String!, $toPostId: String!, $subject: String!, $detail: String, $due: String!, $objectKind: String, $objectId: String) { scena_assignTask(fromPostId: $fromPostId, toPostId: $toPostId, subject: $subject, detail: $detail, due: $due, objectKind: $objectKind, objectId: $objectId) }'
const ADVANCE = 'mutation ScenaAdvance($id: String!, $step: String!, $byPostId: String!, $reason: String) { scena_advanceHandoff(id: $id, step: $step, byPostId: $byPostId, reason: $reason) }'

export async function fetchThreads(box: BoxArg = {}): Promise<ThreadRow[] | null> {
  const r = (await gql<{ scena_threads: { ok: boolean; threads: ThreadRow[] } }>(LIST, { box: box.box ?? null, boxId: box.boxId ?? null }))?.scena_threads
  return r?.ok ? r.threads : null
}

export async function fetchThread(id: string, box: BoxArg = {}): Promise<ThreadDetail | null> {
  const r = (await gql<{ scena_thread: (ThreadDetail & { ok: boolean }) | { ok: false } }>(ONE, { id, box: box.box ?? null, boxId: box.boxId ?? null }))?.scena_thread
  return r && r.ok ? (r as ThreadDetail) : null
}

export const fetchTargets = async (): Promise<{ id: string; name: string }[]> => (await gql<{ scena_messageTargets: { id: string; name: string }[] }>(TARGETS, {}))?.scena_messageTargets ?? []

async function write(query: string, variables: Record<string, unknown>, key: string): Promise<Done> {
  const data = await gql<Record<string, { ok: boolean; thread_id?: string; user_errors: Errors }>>(query, variables)
  const r = data?.[key]
  return r?.ok ? { ok: true, error: null, thread_id: r.thread_id } : failed(r?.user_errors)
}

export interface SendArgs {
  fromPostId: string
  text: string
  threadId?: string | null
  toDepartmentId?: string | null
  toPostId?: string | null
  object?: { kind: string; id: string } | null
  subject?: string | null
  mentions?: string[]
}

export const sendMessageTo = (a: SendArgs): Promise<Done> =>
  write(SEND, { fromPostId: a.fromPostId, text: a.text, threadId: a.threadId ?? null, toDepartmentId: a.toDepartmentId ?? null, toPostId: a.toPostId ?? null, objectKind: a.object?.kind ?? null, objectId: a.object?.id ?? null, subject: a.subject ?? null, mentions: a.mentions ?? [] }, 'scena_sendMessage')

/** The explicit read: called when somebody opens a thread, never by a poll. */
export const markRead = (threadId: string, box: BoxArg = {}): Promise<Done> => write(READ, { threadId, box: box.box ?? null, boxId: box.boxId ?? null }, 'scena_markThreadRead')
export const markEverythingRead = (box: BoxArg = {}): Promise<Done> => write(READ_ALL, { box: box.box ?? null, boxId: box.boxId ?? null }, 'scena_markAllRead')

export interface HandoffArgs {
  fromPostId: string
  subject: string
  detail?: string
  due: string
  object?: { kind: string; id: string } | null
}

export const handOver = (a: HandoffArgs & { toDepartmentId: string }): Promise<Done> => write(HANDOFF, { fromPostId: a.fromPostId, toDepartmentId: a.toDepartmentId, subject: a.subject, detail: a.detail ?? '', due: a.due, objectKind: a.object?.kind ?? null, objectId: a.object?.id ?? null }, 'scena_createHandoff')
export const assignTo = (a: HandoffArgs & { toPostId: string }): Promise<Done> => write(ASSIGN, { fromPostId: a.fromPostId, toPostId: a.toPostId, subject: a.subject, detail: a.detail ?? '', due: a.due, objectKind: a.object?.kind ?? null, objectId: a.object?.id ?? null }, 'scena_assignTask')
export const stepHandoff = (id: string, step: HandoffStep, byPostId: string, reason?: string): Promise<Done> => write(ADVANCE, { id, step, byPostId, reason: reason ?? null }, 'scena_advanceHandoff')
