import { createHash } from 'node:crypto'
import type { IngestEvent } from '../ingest/events'
import { ingestBatch } from '../ingest/ingest'
import { producerById } from '../ingest/producers'
import type { EventSink } from '../ingest/sink'
import type { Store } from '../store'
import { applyScan, validateAtGate, type GateRequest, type GateVerdict } from './validare'

const hash = (text: string): string => createHash('sha256').update(text).digest('hex')

export interface ScanOutcome {
  verdict: GateVerdict
  /** Whether the event reached the sink: true, false (the sink refused or could not be reached), or null when a refusal sends nothing. */
  ingested: boolean | null
}

/** The id of an event is the badge, the direction and the second, so a job that runs twice (a store conflict) sends the same event, which the sink keeps once. */
/** The event a good scan sends. A ticket goes out as the gate scan every producer sends; an accreditation as the staff gate scan, which no public figure counts. */
export function eventFor(verdict: GateVerdict, now: Date): IngestEvent | null {
  if (!verdict.ok) return null
  const base = { v: 1 as const, source: 'porti', ts: now.toISOString(), gate: verdict.gate, dir: verdict.dir, lane: 1 }
  if (verdict.kind === 'ticket') return { ...base, id: `porti-bil-${hash(verdict.barcode).slice(0, 12)}-${verdict.dir}-${Math.floor(now.getTime() / 1000)}`, kind: 'gate_scan', wristband: hash(`bilet:${verdict.barcode}`) }
  // a demo badge of a Frontrow fan is not staff: it sends nothing, so no staff figure of Event Control moves
  if (verdict.type === 'fan') return null
  return { ...base, id: `porti-acr-${verdict.accreditation_id}-${verdict.dir}-${Math.floor(now.getTime() / 1000)}`, kind: 'staff_gate', badge: hash(`acreditare:${verdict.accreditation_id}`), badge_type: verdict.type }
}

/**
 * A scan at a gate, whole: read the code (the one validation for tickets and accreditations), write what it means, and send the entry through the
 * ingestion endpoint's own code as the `porti` producer. If the sink cannot take the event the answer still stands and says so: the badge is inside,
 * the screen shows that the event did not arrive, and nothing is retried silently.
 */
export async function scanAtGate(store: Store, sink: EventSink, req: GateRequest, now: Date): Promise<ScanOutcome> {
  const verdict = validateAtGate(store, req, now)
  applyScan(store, verdict, now)
  const event = eventFor(verdict, now)
  if (!event) return { verdict, ingested: null }
  const producer = producerById('porti')
  if (!producer) return { verdict, ingested: false }
  try {
    const out = await ingestBatch({ store, sink, producer, body: { events: [event] }, now })
    return { verdict, ingested: out.ok && out.result.accepted + out.result.duplicates === 1 }
  } catch {
    return { verdict, ingested: false }
  }
}
