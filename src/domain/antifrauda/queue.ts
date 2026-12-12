import { append } from '../journal'
import type { Store } from '../store'
import { getLaunch } from './launch'
import { signToken, TOKEN_TTL_MS } from './token'
import type { Lane, QueueEntry, QueueStatus } from './types'

const SLOW_EVERY = 3

function nextSeq(store: Store): number {
  const seq = (store.counters.get('seq') ?? 0) + 1
  store.counters.set('seq', seq)
  return seq
}

function waiting(store: Store, lane: Lane): QueueEntry[] {
  return [...store.queue.values()].filter((e) => e.lane === lane && e.admitted_at === null).sort((a, b) => a.seq - b.seq)
}

function statusOf(store: Store, entry: QueueEntry | undefined, now: Date): QueueStatus {
  if (!entry) return { position: 0, ahead: 0, admitted: false, token: null, state: 'absent', lane: null }
  if (entry.admitted_at !== null && entry.expires_at !== null) {
    const expires = new Date(entry.expires_at)
    if (expires.getTime() > now.getTime()) {
      return { position: 0, ahead: 0, admitted: true, token: signToken(entry.session_id, expires), state: 'admitted', lane: entry.lane }
    }
    return { position: 0, ahead: 0, admitted: false, token: null, state: 'expired', lane: entry.lane }
  }
  const ahead = waiting(store, entry.lane).filter((e) => e.seq < entry.seq).length
  return { position: ahead + 1, ahead, admitted: false, token: null, state: 'waiting', lane: entry.lane }
}

/** Where a session stands. A session that never joined is `absent`. */
export function queueStatus(store: Store, sessionId: string, now: Date): QueueStatus {
  return statusOf(store, store.queue.get(sessionId), now)
}

/**
 * Takes a place at the end of the normal queue. Joining again changes nothing, except that a session whose
 * admission has run out goes to the end of the line once more.
 */
export function joinQueue(store: Store, sessionId: string, now: Date, opts: { synthetic?: boolean } = {}): QueueStatus {
  const existing = store.queue.get(sessionId)
  const state = statusOf(store, existing, now).state
  if (existing && state !== 'expired') return statusOf(store, existing, now)
  const entry: QueueEntry = {
    session_id: sessionId,
    lane: 'normal',
    seq: nextSeq(store),
    joined_at: now.toISOString(),
    admitted_at: null,
    expires_at: null,
    synthetic: opts.synthetic ?? existing?.synthetic ?? false,
  }
  store.queue.set(sessionId, entry)
  append(store, { type: 'queue.joined', actor: null, subject: `session:${sessionId}`, data: { lane: 'normal', requeued: Boolean(existing), simulated: entry.synthetic }, synthetic: true }, now)
  return statusOf(store, entry, now)
}

/** Sends a session to the end of the slow queue (its admission, if any, is withdrawn). */
export function moveToSlowQueue(store: Store, sessionId: string, now: Date, opts: { synthetic?: boolean } = {}): void {
  const existing = store.queue.get(sessionId)
  const entry: QueueEntry = {
    session_id: sessionId,
    lane: 'slow',
    seq: nextSeq(store),
    joined_at: now.toISOString(),
    admitted_at: null,
    expires_at: null,
    synthetic: opts.synthetic ?? existing?.synthetic ?? false,
  }
  store.queue.set(sessionId, entry)
  append(store, { type: 'queue.joined', actor: null, subject: `session:${sessionId}`, data: { lane: 'slow', requeued: Boolean(existing), simulated: entry.synthetic }, synthetic: true }, now)
}

/**
 * One tick: lets in `admit_per_tick` sessions from the normal queue, and one from the slow queue on every third tick.
 * Nothing happens while no launch is on. Returns how many were admitted.
 */
export function admitNext(store: Store, now: Date): number {
  const launch = getLaunch(store)
  if (!launch.active) return 0
  const tick = (store.counters.get('ticks') ?? 0) + 1
  store.counters.set('ticks', tick)
  const picked = waiting(store, 'normal').slice(0, launch.admit_per_tick)
  if (tick % SLOW_EVERY === 0) picked.push(...waiting(store, 'slow').slice(0, 1))
  const expires = new Date(now.getTime() + TOKEN_TTL_MS).toISOString()
  for (const e of picked) {
    store.queue.set(e.session_id, { ...e, admitted_at: now.toISOString(), expires_at: expires })
    append(store, { type: 'queue.admitted', actor: null, subject: `session:${e.session_id}`, data: { lane: e.lane, simulated: e.synthetic }, synthetic: true }, now)
  }
  return picked.length
}

/** The waiting room advances by itself: a tick when at least `everyMs` passed since the last one. Returns how many it admitted. */
export function tickIfDue(store: Store, now: Date, everyMs = 3000): number {
  if (!getLaunch(store).active) return 0
  const last = store.counters.get('last_tick') ?? 0
  if (now.getTime() - last < everyMs) return 0
  store.counters.set('last_tick', now.getTime())
  return admitNext(store, now)
}
