/**
 * What the phone page of a post keeps when an action could not reach the server: a small queue, in the phone's own storage, of the answers,
 * the arrivals and the reports that are still to be sent. Pure functions over a list; the page does the storing and the sending.
 *
 * Sent once. The server takes no idempotency key, so "once" rests on what the server already does with a repeat:
 * - an answer to a request (`accept`, `refuse`) is taken once; a second one is refused with `ALREADY_ANSWERED`. Sending again is always safe.
 * - an arrival (`arrive`) is taken once; a second one is refused with `NOT_WALKING` while the page shows the post as arrived. Safe again.
 * - a report is NOT refused twice: the same kind at the same place from the same post is folded into the first one only for five minutes
 *   (`MERGE_WINDOW_MIN` of the domain). So a report whose first attempt may have arrived (the request left, no answer came back) is sent again
 *   by itself only inside `REPORT_SAFE_RETRY_MS`; later than that it stops in the state `check` and a person decides: send it again knowing it
 *   may show up twice, or drop it. A report that certainly never left the phone is sent whenever the signal is back.
 */

export type QueuedKind = 'accept' | 'refuse' | 'arrive' | 'report'
/** `waiting`: will be sent when the signal is back. `sending`: a request is out. `check`: a person must decide. `failed`: the server said no. */
export type QueuedState = 'waiting' | 'sending' | 'check' | 'failed'

export interface QueuedAction {
  /** The action's own id, made on the phone. */
  id: string
  kind: QueuedKind
  /** What it acts on: two actions with the same key are the same action and only one is kept. */
  key: string
  /** What the write needs. */
  vars: Record<string, string | number | null>
  /** The place by its name, for the line on screen. */
  place: string
  /** The kind of a report or the reason of a refusal, by its id. */
  detail: string | null
  created_at: number
  /** When a request for it first left the phone without an answer coming back: from then on it may have arrived. Null while it certainly has not. */
  tried_at: number | null
  /** When the request that is out now was started. */
  sending_at: number | null
  attempts: number
  state: QueuedState
  /** The server's words when it said no. */
  error: string | null
}

/** A report whose first attempt may have arrived is sent again by itself only this long after that attempt: one minute inside the server's five. */
export const REPORT_SAFE_RETRY_MS = 4 * 60_000
/** The queue is small on purpose: a phone that has been offline for an hour should be looked at, not emptied blindly. */
export const MAX_QUEUE = 12
export const QUEUE_VERSION = 1

/** One queue per post, so a phone that changes hands never sends one person's answers as another's. */
export const storageKey = (postId: string): string => `scena.eu.queue.v${QUEUE_VERSION}:${postId}`

export interface NewAction {
  kind: QueuedKind
  vars: Record<string, string | number | null>
  place: string
  detail?: string | null
}

export function keyOf(a: Pick<QueuedAction, 'kind' | 'vars'>): string {
  if (a.kind === 'accept' || a.kind === 'refuse') return `answer:${a.vars.id ?? ''}`
  if (a.kind === 'arrive') return `arrive:${a.vars.id ?? ''}`
  return `report:${a.vars.kind ?? ''}:${a.vars.placeId ?? ''}`
}

export const newAction = (input: NewAction, id: string, now: number): QueuedAction => ({
  id,
  kind: input.kind,
  key: keyOf(input),
  vars: input.vars,
  place: input.place,
  detail: input.detail ?? null,
  created_at: now,
  tried_at: null,
  sending_at: null,
  attempts: 0,
  state: 'waiting',
  error: null,
})

export type Enqueued = { queue: QueuedAction[]; added: true } | { queue: QueuedAction[]; added: false; why: 'duplicate' | 'full' }

/** Adds an action at the end. The same action twice (the same request answered again, the same report tapped again) keeps the first. */
export function enqueue(queue: QueuedAction[], a: QueuedAction): Enqueued {
  if (queue.some((x) => x.key === a.key || x.id === a.id)) return { queue, added: false, why: 'duplicate' }
  if (queue.length >= MAX_QUEUE) return { queue, added: false, why: 'full' }
  return { queue: [...queue, a], added: true }
}

/** Takes an action out because the person said so. One whose request is out right now stays: its answer is on the way. */
export const cancel = (queue: QueuedAction[], id: string): QueuedAction[] => queue.filter((a) => a.id !== id || a.state === 'sending')

const mayHaveArrived = (a: QueuedAction): boolean => a.tried_at !== null
const tooLateToRepeat = (a: QueuedAction, now: number): boolean => a.kind === 'report' && a.tried_at !== null && now - a.tried_at >= REPORT_SAFE_RETRY_MS

/** A waiting report that may have arrived and is past the safe window stops for a person to decide. */
export const ripen = (queue: QueuedAction[], now: number): QueuedAction[] => queue.map((a) => (a.state === 'waiting' && tooLateToRepeat(a, now) ? { ...a, state: 'check' as const } : a))

/** The next action to send: the oldest one that waits. Kept in order, so an arrival never goes before the answer it follows. */
export const next = (queue: QueuedAction[]): QueuedAction | null => queue.find((a) => a.state === 'waiting') ?? null

/** A request for it goes out now. */
export const begin = (queue: QueuedAction[], id: string, now: number): QueuedAction[] => queue.map((a) => (a.id === id ? { ...a, state: 'sending' as const, sending_at: now, attempts: a.attempts + 1, error: null } : a))

/**
 * How one attempt ended. `delivered`: the server took it. `already`: the server had it from before (an earlier attempt whose answer was lost, or
 * the same post on another phone). `network`: unknown, with `left` saying whether the request left the phone. `refused`: the server said no.
 */
export type Outcome = { type: 'delivered'; data?: Record<string, unknown> | null; repeat?: boolean } | { type: 'already' } | { type: 'network'; left: boolean } | { type: 'refused'; error: string }

/** The queue after an attempt ended. Delivered and already-there leave the queue; a network failure waits (or stops at `check`); a refusal stays, with the server's words. */
export function settle(queue: QueuedAction[], id: string, outcome: Outcome, now: number): QueuedAction[] {
  if (outcome.type === 'delivered' || outcome.type === 'already') return queue.filter((a) => a.id !== id)
  return queue.map((a) => {
    if (a.id !== id) return a
    if (outcome.type === 'refused') return { ...a, state: 'failed' as const, sending_at: null, error: outcome.error }
    const tried: QueuedAction = { ...a, state: 'waiting', sending_at: null, tried_at: outcome.left ? (a.tried_at ?? a.sending_at ?? now) : a.tried_at }
    return tooLateToRepeat(tried, now) ? { ...tried, state: 'check' as const } : tried
  })
}

/** The person decided to send a `check` report again: it waits like a new one. */
export const resend = (queue: QueuedAction[], id: string): QueuedAction[] => queue.map((a) => (a.id === id && a.state === 'check' ? { ...a, state: 'waiting' as const, tried_at: null } : a))

/**
 * A queue read back from storage after the page was closed: a request that was out when the page went away may have arrived, so it waits again
 * marked as such (and stops at `check` if it is a report past the safe window).
 */
export const restore = (queue: QueuedAction[], now: number): QueuedAction[] =>
  ripen(queue.map((a) => (a.state === 'sending' ? { ...a, state: 'waiting' as const, tried_at: a.tried_at ?? a.sending_at ?? a.created_at, sending_at: null } : a)), now)

/** What the server's answer to an attempt means for the action, given what is known about its earlier attempts. `arrivedNow`: the page's own read says the post has arrived. */
export function outcomeOf(a: QueuedAction, done: { ok: boolean; error: string | null; code?: string | null; data?: Record<string, unknown> | null; network?: boolean; left?: boolean }, arrivedNow = false): Outcome {
  if (done.ok) return { type: 'delivered', data: done.data ?? null, repeat: mayHaveArrived(a) }
  if (done.network) return { type: 'network', left: done.left !== false }
  // a repeat of something the server already has is not a refusal
  if (mayHaveArrived(a) && (a.kind === 'accept' || a.kind === 'refuse') && done.code === 'ALREADY_ANSWERED') return { type: 'already' }
  if (mayHaveArrived(a) && a.kind === 'arrive' && done.code === 'NOT_WALKING' && arrivedNow) return { type: 'already' }
  return { type: 'refused', error: done.error ?? '' }
}

const KINDS: QueuedKind[] = ['accept', 'refuse', 'arrive', 'report']
const STATES: QueuedState[] = ['waiting', 'sending', 'check', 'failed']
const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x)

function isAction(x: unknown): x is QueuedAction {
  if (typeof x !== 'object' || x === null) return false
  const o = x as Record<string, unknown>
  const vars = o.vars as Record<string, unknown> | null
  return (
    typeof o.id === 'string' && o.id !== '' && KINDS.includes(o.kind as QueuedKind) && STATES.includes(o.state as QueuedState) && typeof o.key === 'string' && typeof o.place === 'string' &&
    (o.detail === null || typeof o.detail === 'string') && num(o.created_at) && (o.tried_at === null || num(o.tried_at)) && (o.sending_at === null || num(o.sending_at)) && num(o.attempts) &&
    (o.error === null || typeof o.error === 'string') && typeof vars === 'object' && vars !== null && Object.values(vars).every((v) => v === null || typeof v === 'string' || num(v)) &&
    o.key === keyOf({ kind: o.kind as QueuedKind, vars: vars as QueuedAction['vars'] })
  )
}

/** The queue as written in storage. Anything that is not a queue of this version reads as empty: storage is never trusted. */
export function parse(raw: string | null | undefined): QueuedAction[] {
  if (!raw) return []
  try {
    const v = JSON.parse(raw) as { v?: unknown; items?: unknown }
    if (v?.v !== QUEUE_VERSION || !Array.isArray(v.items)) return []
    const seen = new Set<string>()
    return v.items.filter(isAction).filter((a) => (seen.has(a.key) ? false : (seen.add(a.key), true))).slice(0, MAX_QUEUE)
  } catch {
    return []
  }
}

export const serialize = (queue: QueuedAction[]): string => JSON.stringify({ v: QUEUE_VERSION, items: queue })
