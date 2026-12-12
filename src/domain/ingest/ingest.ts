import type { Store } from '../store'
import { applyTicketing, type TicketingApplied, type TicketingInput } from '../platform/mirror'
import { anyEventSchema, checkRefs, EVENT_SCHEMA_VERSION, isTicketingEvent, MAX_BATCH, refsOf, toStored, type RejectReason, type StoredEvent } from './events'
import type { ProducerDef } from './producers'
import type { EventSink } from './sink'

export interface BatchRejection {
  index: number
  reason: RejectReason
  /** For a schema failure: the name of the first field at fault. Never a value. */
  field?: string
}

export interface BatchResult {
  /** Events that were new and are now stored. */
  accepted: number
  /** Events whose id was already stored (a replay): nothing changed for them. */
  duplicates: number
  rejected: number
  errors: BatchRejection[]
}

/** Takes validated ticketing events into the mirror. The route passes one that holds the store while it writes; the default writes into the store the batch was checked against. */
export type TicketingWriter = (items: readonly TicketingInput[]) => Promise<TicketingApplied> | TicketingApplied

export type BatchOutcome = { ok: true; result: BatchResult } | { ok: false; status: 400; message: string }

/** What a batch looks like before anything is checked: `{ "events": [ ... ] }` with 1 to `MAX_BATCH` entries. */
export function batchEvents(body: unknown): unknown[] | null {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return null
  const events = (body as { events?: unknown }).events
  return Array.isArray(events) && events.length >= 1 && events.length <= MAX_BATCH ? events : null
}

/**
 * Checks and stores one batch. Every event is judged on its own: a bad one is listed with its index and reason, the good ones go in.
 * The check is the schema (strict: an unknown field is a refusal), who is sending (the event's `source` is the producer the key proved,
 * and the producer may send this kind, and weights only if it is the demo emitter), then the store (every id exists, the time is sane,
 * a location is inside the perimeter). The sink then drops the ids it already has.
 */
export async function ingestBatch(input: {
  store: Store
  sink: EventSink
  producer: ProducerDef
  body: unknown
  /** Scena's receive time: read once by the caller when the request arrived. It stamps `received_at` and is what the sender's `ts` is judged against. Nothing here reads a clock. */
  now: Date
  ticketing?: TicketingWriter
}): Promise<BatchOutcome> {
  const raw = batchEvents(input.body)
  if (!raw) return { ok: false, status: 400, message: `Corpul trebuie să fie { "events": [...] } cu 1 până la ${MAX_BATCH} de evenimente.` }
  const refs = refsOf(input.store)
  const errors: BatchRejection[] = []
  const good: StoredEvent[] = []
  const tickets: TicketingInput[] = []
  const seen = new Set<string>()
  const reject = (index: number, reason: RejectReason, field?: string): void => void errors.push(field ? { index, reason, field } : { index, reason })
  raw.forEach((item, index) => {
    // a version this endpoint does not speak is its own refusal, not a vague schema error
    if (typeof item === 'object' && item !== null && 'v' in item && (item as { v?: unknown }).v !== undefined && (item as { v?: unknown }).v !== EVENT_SCHEMA_VERSION) return reject(index, 'unsupported_version', 'v')
    const parsed = anyEventSchema.safeParse(item)
    if (!parsed.success) return reject(index, 'schema', parsed.error.issues[0]?.path.join('.') || undefined)
    const e = parsed.data
    if (e.source !== input.producer.id) return reject(index, 'source_mismatch')
    if (!input.producer.kinds.includes(e.kind)) return reject(index, 'kind_not_allowed')
    if (!isTicketingEvent(e)) {
      if ((e.n ?? 1) > 1 && !input.producer.weights) return reject(index, 'weight_not_allowed')
      if (e.epoch !== undefined && !input.producer.weights) return reject(index, 'epoch_not_allowed')
    }
    const checked = checkRefs(e, refs, input.now)
    if (!checked.ok) return reject(index, checked.reason)
    if (seen.has(e.id)) return reject(index, 'duplicate_in_batch')
    seen.add(e.id)
    if (isTicketingEvent(e)) tickets.push({ index, event: e })
    else good.push(toStored(e, input.now))
  })
  const stored = good.length > 0 ? await input.sink.append(good, input.now.getTime()) : { accepted: 0, duplicates: 0 }
  // the ticketing events go to the mirror, not to the per-minute store; nothing is asked of the store's owner unless there is one
  if (tickets.length > 0) {
    const write: TicketingWriter = input.ticketing ?? ((items) => applyTicketing(input.store, items, input.now))
    const applied = await write(tickets)
    stored.accepted += applied.accepted
    stored.duplicates += applied.duplicates
    for (const err of applied.errors) reject(err.index, err.reason)
    errors.sort((a, b) => a.index - b.index)
  }
  if (errors.length > 0) {
    const counts: Record<string, number> = {}
    for (const r of errors) counts[r.reason] = (counts[r.reason] ?? 0) + 1
    await input.sink.noteRejects(input.producer.id, counts, input.now.getTime()).catch(() => undefined)
  }
  return { ok: true, result: { accepted: stored.accepted, duplicates: stored.duplicates, rejected: errors.length, errors } }
}

/** The one line the ingest route logs: counts and the producer, never an event, never a field of one. */
export function logLine(producer: string, received: number, result: BatchResult | null, status: number): string {
  return JSON.stringify({ evt: 'ingest', producer, status, received, ...(result ? { accepted: result.accepted, duplicates: result.duplicates, rejected: result.rejected } : {}) })
}
