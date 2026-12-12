import { createHash } from 'node:crypto'
import { vi } from 'vitest'
import { writeIngest } from '../../src/domain/ingest/config'
import type { IngestEvent } from '../../src/domain/ingest/events'
import { referenceOf } from '../../src/domain/ingest/reference'
import type { Store } from '../../src/domain/store'
import { setEventSink } from '../../src/twin/ingest-context'
import { MemorySink } from '../../src/domain/ingest/sink'
import { controlStore } from '../control/helpers'

export const sha = (t: string): string => createHash('sha256').update(t).digest('hex')

/** Fixture keys, made up for the tests. Nothing here is a real key. */
export const KEYS = { 'demo-emitter': 'fixture-key-demo', porti: 'fixture-key-porti', cashless: 'fixture-key-cashless', aplicatie: 'fixture-key-aplicatie', ticketing: 'fixture-key-ticketing' } as const
export type Producer = keyof typeof KEYS

export const keysEnv = (): string => JSON.stringify(Object.fromEntries(Object.entries(KEYS).map(([id, key]) => [id, sha(key)])))

/** Env for the route tests: the fixture keys, a memory sink that nothing else shares, no password gate. */
export function setupIngestEnv(): MemorySink {
  vi.stubEnv('SCENA_INGEST_KEYS', keysEnv())
  vi.stubEnv('SCENA_PERSIST', '0')
  vi.stubEnv('SCENA_STORE', '')
  const sink = new MemorySink()
  setEventSink(sink)
  return sink
}

export const HASH = 'a'.repeat(40)
export const iso = (ms: number): string => new Date(ms).toISOString()

let n = 0
export const uid = (prefix = 'ev'): string => `${prefix}-${Date.now().toString(36)}-${(n++).toString(36)}`

/** One valid event of each kind, from the ids the store really has. */
export function valid(store: Store, at: number, source: Producer = 'demo-emitter') {
  const ref = referenceOf(store)
  const gate = ref.gates[0]
  const place = ref.places[0]
  const cell = ref.cells[Math.floor(ref.cells.length / 2)]
  const post = ref.posts[0]
  return {
    ref,
    gate: (over: Record<string, unknown> = {}): IngestEvent => ({ id: uid('g'), source, kind: 'gate_scan', ts: iso(at), gate, dir: 'in', lane: 1, wristband: HASH, ...over }) as IngestEvent,
    payment: (over: Record<string, unknown> = {}): IngestEvent => ({ id: uid('p'), source, kind: 'payment', ts: iso(at), place: place.id, amount: 2400, items: 2, wristband: HASH, ...over }) as IngestEvent,
    stock: (over: Record<string, unknown> = {}): IngestEvent => ({ id: uid('s'), source, kind: 'stock_move', ts: iso(at), place: place.id, product: place.products[0], delta: -3, ...over }) as IngestEvent,
    ping: (over: Record<string, unknown> = {}): IngestEvent => ({ id: uid('l'), source, kind: 'location_ping', ts: iso(at), cell, consent: HASH, ...over }) as IngestEvent,
    staff: (over: Record<string, unknown> = {}): IngestEvent => ({ id: uid('c'), source, kind: 'staff_checkin', ts: iso(at), post: post.id, place: post.place, ...over }) as IngestEvent,
  }
}

export const liveStore = (): Store => {
  const store = controlStore()
  writeIngest(store, { source: 'live' })
  return store
}
