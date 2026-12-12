import type { Scope } from '../control/scope'
import type { Store } from '../store'
import { seenKey, threadVisible, type Box } from './access'
import { fail, visibleThreads } from './messages'
import type { Result, Thread } from './types'

/** The number of the last message of a thread this reader has read (0: none). A pure read. */
export const readUpTo = (store: Store, key: string, threadId: string): number => store.msgSeen.get(key)?.threads[threadId] ?? 0

/**
 * Messages of a thread this reader has not read and did not write. Derived from the reader's „last seen” alone: nothing here writes, so the
 * poll can ask for it as often as it likes. A reader that is a post does not count its own messages; the owner and the organiser (no post) count all.
 */
export function unreadIn(store: Store, thread: Thread, key: string, ownPostId: string | null): number {
  const seen = readUpTo(store, key, thread.id)
  if (thread.message_count <= seen) return 0
  let n = 0
  for (const m of store.messages.values()) if (m.thread_id === thread.id && m.n > seen && m.from_post_id !== ownPostId) n++
  return n
}

/** The unread total over the threads a session may read (or one box of them). A pure read. */
export function unreadFor(store: Store, scope: Scope | null, box?: Box | null): number {
  if (!scope) return 0
  const key = seenKey(scope, box)
  let total = 0
  for (const t of visibleThreads(store, scope, box)) total += unreadIn(store, t, key, scope.post_id)
  return total
}

/**
 * The explicit read: opening a thread marks it read up to its last message, for this reader only. The one place a „last seen” is written, and only
 * when somebody opens a thread (never from a poll). Refused for a thread the session may not read.
 */
export function markThreadRead(store: Store, scope: Scope | null, threadId: string, box?: Box | null): Result<{ read_up_to: number }> {
  const thread = store.threads.get(threadId)
  if (!thread || !threadVisible(store, scope, thread)) return fail('THREAD_NOT_FOUND', 'Firul nu există.')
  const key = seenKey(scope!, box)
  const record = store.msgSeen.get(key) ?? { key, threads: {} }
  if ((record.threads[thread.id] ?? 0) < thread.message_count) store.msgSeen.set(key, { key, threads: { ...record.threads, [thread.id]: thread.message_count } })
  return { ok: true, value: { read_up_to: thread.message_count } }
}

/** „Mark everything read”: the same, for every thread the session reads (or one box of them), in one write. */
export function markAllRead(store: Store, scope: Scope | null, box?: Box | null): Result<{ threads: number }> {
  if (!scope) return fail('NOT_ENTITLED', 'Nu ești autentificat.')
  const key = seenKey(scope, box)
  const record = store.msgSeen.get(key) ?? { key, threads: {} }
  const threads = { ...record.threads }
  let changed = 0
  for (const t of visibleThreads(store, scope, box)) {
    if ((threads[t.id] ?? 0) < t.message_count) {
      threads[t.id] = t.message_count
      changed++
    }
  }
  if (changed > 0) store.msgSeen.set(key, { key, threads })
  return { ok: true, value: { threads: changed } }
}
