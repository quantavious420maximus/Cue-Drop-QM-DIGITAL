import type { Scope } from '../control/scope'
import type { Store } from '../store'
import { findPost } from '../structura/roles'
import { mayUseBox, objectLabel, seenKey, threadVisible, type Box } from './access'
import { handoffsForSession, standInFor, stepsFor, type HandoffStep, type OpenHandoff } from './handoffs'
import { mentionCandidates, messagesOf, messagingStamp, visibleThreads, type MentionCandidate } from './messages'
import { readUpTo, unreadFor, unreadIn } from './seen'
import { HANDOFF_STATUS_LABEL, type Handoff, type Message, type Result, type Thread } from './types'

export interface Who {
  post_id: string
  title: string
  holder: string
  department: string
}

export interface HandoffRow {
  id: string
  kind: Handoff['kind']
  thread_id: string
  subject: string
  detail: string
  status: Handoff['status']
  status_label: string
  due: string
  from: Who
  to: string
  to_post: Who | null
  object_label: string | null
  refuse_reason: string | null
  direction: OpenHandoff['direction']
  /** The steps the session may take now, and the post it takes them as. Empty when it is not the recipient. */
  steps: HandoffStep[]
  act_as: string | null
}

export interface ThreadRow {
  id: string
  kind: Thread['kind']
  subject: string
  object_label: string | null
  with: string
  last_at: string
  preview: string
  count: number
  unread: number
  handoff_status: string | null
}

export interface MessageRow {
  id: string
  n: number
  at: string
  from: Who
  text: string
  mentions: Who[]
  unread: boolean
  mine: boolean
}

export interface ThreadDetail {
  thread: ThreadRow
  messages: MessageRow[]
  handoff: HandoffRow | null
  mentionable: MentionCandidate[]
  /** The post the session writes as: its own, or, for the owner and the organiser, the desk of Event Control. */
  act_as: Who | null
}

export function whoIs(store: Store, postId: string): Who {
  const p = store.posts.get(postId)
  if (!p) return { post_id: postId, title: postId, holder: '', department: '' }
  return { post_id: p.id, title: p.title, holder: p.holder, department: store.departments.get(p.department_id ?? '')?.name ?? store.directions.get(p.direction_id)?.name ?? '' }
}

/** The post the owner and the organiser write as: the desk of Event Control. A session bound to a post writes as its own. */
export function actAs(store: Store, scope: Scope | null): string | null {
  if (!scope) return null
  if (scope.post_id) return scope.post_id
  return (findPost(store, 'Manager Event Control') ?? findPost(store, 'Director general'))?.id ?? null
}

const departmentsText = (store: Store, ids: readonly string[]): string => ids.map((d) => store.departments.get(d)?.name ?? d).join(' ↔ ')

function threadRow(store: Store, scope: Scope, t: Thread, key: string): ThreadRow {
  const last = messagesOf(store, t.id).at(-1)
  const handoff = t.handoff_id ? store.handoffs.get(t.handoff_id) : null
  const people = t.department_ids.length > 0 ? departmentsText(store, t.department_ids) : t.post_ids.slice(0, 3).map((p) => store.posts.get(p)?.title ?? p).join(', ')
  return {
    id: t.id,
    kind: t.kind,
    subject: t.subject,
    object_label: t.object ? objectLabel(store, t.object) : null,
    with: people,
    last_at: t.last_at,
    preview: last ? last.text.replace(/\s+/g, ' ').slice(0, 120) : '',
    count: t.message_count,
    unread: unreadIn(store, t, key, scope.post_id),
    handoff_status: handoff ? HANDOFF_STATUS_LABEL[handoff.status] : null,
  }
}

export function handoffRow(store: Store, scope: Scope, open: OpenHandoff | { handoff: Handoff; direction: OpenHandoff['direction'] }): HandoffRow {
  const h = open.handoff
  const head = h.to_department_id ? [...store.posts.values()].find((p) => p.department_id === h.to_department_id && p.level === 'sef_departament') : undefined
  const candidate = h.to_post_id ?? head?.id ?? standInFor(store, h)?.id ?? null
  const mine = scope.post_id
  // a session acts as its own post; the owner and the organiser act as the one that takes the handoff
  const actingAs = mine ?? candidate
  const steps = actingAs ? stepsFor(store, h, actingAs, scope) : []
  return {
    id: h.id,
    kind: h.kind,
    thread_id: h.thread_id,
    subject: h.subject,
    detail: h.detail,
    status: h.status,
    status_label: HANDOFF_STATUS_LABEL[h.status],
    due: h.due,
    from: whoIs(store, h.from_post_id),
    to: h.to_post_id ? (store.posts.get(h.to_post_id)?.title ?? h.to_post_id) : (store.departments.get(h.to_department_id ?? '')?.name ?? ''),
    to_post: h.to_post_id ? whoIs(store, h.to_post_id) : null,
    object_label: h.object ? objectLabel(store, h.object) : null,
    refuse_reason: h.refuse_reason,
    direction: open.direction,
    steps,
    act_as: steps.length > 0 ? actingAs : null,
  }
}

/** The threads a session reads (or one box of them), with the unread count of each, newest first. A pure read: it writes nothing. */
export function threadList(store: Store, scope: Scope | null, box?: Box | null): Result<ThreadRow[]> {
  if (!scope) return { ok: false, errors: [{ code: 'NOT_ENTITLED', message: 'Nu ești autentificat.' }] }
  if (box && !mayUseBox(store, scope, box)) return { ok: false, errors: [{ code: 'NOT_ENTITLED', message: 'Cutia asta nu e a ta.' }] }
  const key = seenKey(scope, box)
  return { ok: true, value: visibleThreads(store, scope, box).map((t) => threadRow(store, scope, t, key)) }
}

/** One thread with its messages and what it is about. Reading it does not mark it read: that is an explicit step (`markThreadRead`). */
export function threadDetail(store: Store, scope: Scope | null, threadId: string, box?: Box | null): Result<ThreadDetail> {
  const thread = store.threads.get(threadId)
  if (!scope || !thread || !threadVisible(store, scope, thread)) return { ok: false, errors: [{ code: 'THREAD_NOT_FOUND', message: 'Firul nu există.' }] }
  const key = seenKey(scope, box)
  const seen = readUpTo(store, key, thread.id)
  const handoff = thread.handoff_id ? store.handoffs.get(thread.handoff_id) : null
  const act = actAs(store, scope)
  return {
    ok: true,
    value: {
      thread: threadRow(store, scope, thread, key),
      messages: messagesOf(store, thread.id).map((m: Message): MessageRow => ({ id: m.id, n: m.n, at: m.at, from: whoIs(store, m.from_post_id), text: m.text, mentions: m.mentions.map((id) => whoIs(store, id)), unread: m.n > seen && m.from_post_id !== scope.post_id, mine: m.from_post_id === scope.post_id })),
      handoff: handoff ? handoffRow(store, scope, { handoff, direction: 'incoming' }) : null,
      mentionable: act ? mentionCandidates(store, scope, thread.id, act) : [],
      act_as: act ? whoIs(store, act) : null,
    },
  }
}

/** What the department list of a „write to…” form offers: every department, by code. */
export const messageTargets = (store: Store): { id: string; name: string }[] => [...store.departments.values()].sort((a, b) => a.code.localeCompare(b.code, 'en', { numeric: true })).map((d) => ({ id: d.id, name: `${d.code} · ${d.name}` }))

export interface MessagingView {
  /** Unread messages over everything the session reads. */
  unread: number
  threads: number
  /** Moves whenever a message or a handoff changes: the screen reloads its lists when it differs from the last one it saw. */
  stamp: number
  /** The post the session writes as, null when there is none to write as. */
  act_as: Who | null
  /** The open handoffs of the session: coming to it, and sent by it. */
  handoffs: HandoffRow[]
}

/** The messaging part of the control room's poll. Pure: nothing here writes, the unread count comes from the reader's „last seen” alone. */
export function messagingView(store: Store, scope: Scope): MessagingView {
  const act = actAs(store, scope)
  return {
    unread: unreadFor(store, scope),
    threads: visibleThreads(store, scope).length,
    stamp: messagingStamp(store),
    act_as: act ? whoIs(store, act) : null,
    handoffs: handoffsForSession(store, scope).map((o) => handoffRow(store, scope, o)),
  }
}

