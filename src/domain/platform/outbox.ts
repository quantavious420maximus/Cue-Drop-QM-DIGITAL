import type { Store } from '../store'
import type { OutboxIntent, OutboxIntentType } from '../types'

/**
 * The outbox: what Scena would ask the organiser's ticketing platform to do, written down in the same job as the decision that makes it.
 * Today exactly one decision writes here: a Frontrow request for a festival ticket that an organiser approves (`grant_ticket`). `issue_coupon` and
 * `open_refund_case` are named by the audit and have no producer yet; the page says so.
 *
 * Nothing delivers an intent. There is no webhook and no call to an outside system, so every intent stays `not_sent` (a signed delivery with retries is
 * the work after the contest). An intent names the decision, never a person: no address, no fan name, no code a gate reads.
 */
export const OUTBOX_TYPES: readonly OutboxIntentType[] = ['grant_ticket', 'issue_coupon', 'open_refund_case']

const idOf = (type: OutboxIntentType, ref: string): string => `${type}:${ref}`

/**
 * Writes the intention of one decision, once: asked again for the same decision (a second press, a retry after a conflict) it finds the one that exists and
 * writes nothing. Returns the intent and whether this call wrote it.
 */
export function recordIntent(store: Store, input: { type: OutboxIntentType; ref: string; detail: string }, now: Date): { intent: OutboxIntent; created: boolean } {
  const id = idOf(input.type, input.ref)
  const have = store.outbox.get(id)
  if (have) return { intent: have, created: false }
  const intent: OutboxIntent = { id, type: input.type, ref: input.ref, detail: input.detail, created_at: now.toISOString(), delivery: 'not_sent' }
  store.outbox.set(id, intent)
  return { intent, created: true }
}

/** Every intent, newest first (ties by id, so the order never depends on insertion). */
export const outboxIntents = (store: Store): OutboxIntent[] => [...store.outbox.values()].sort((a, b) => b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id))

/** How many intents of each type there are, all three types always present. */
export function outboxCounts(store: Store): Record<OutboxIntentType, number> {
  const out: Record<OutboxIntentType, number> = { grant_ticket: 0, issue_coupon: 0, open_refund_case: 0 }
  for (const i of store.outbox.values()) out[i.type]++
  return out
}
