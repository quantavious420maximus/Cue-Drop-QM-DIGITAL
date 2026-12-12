import { createHash, timingSafeEqual } from 'node:crypto'
import { EVENT_KINDS, type EventKind } from './events'

/** The producers Scena knows. A key in `SCENA_INGEST_KEYS` for any other name is ignored: an unknown producer is a 401. */
export interface ProducerDef {
  id: string
  label: string
  /** What it sends, in a sentence, for the integrator's page. */
  about: string
  kinds: readonly EventKind[]
  /** May send `n` above 1 (only the demo emitter: it samples the simulation and keeps the counts right with the weight). */
  weights: boolean
}

export const PRODUCERS: readonly ProducerDef[] = [
  { id: 'demo-emitter', label: 'Emițător de evenimente (demo)', about: 'Transformă simularea în evenimente individuale și le trimite prin același endpoint ca orice sistem real. Pentru comenzile și biletele făcute în magazinul stand-in trimite evenimentele de bilete, cu source demo-emitter, ca să se vadă că vin din stand-in.', kinds: EVENT_KINDS, weights: true },
  { id: 'porti', label: 'Porți', about: 'Scanerele de la porți: intrări și ieșiri, pe culoar (participanți și, separat, acreditări de staff), plus pontajul personalului.', kinds: ['gate_scan', 'staff_checkin', 'staff_gate'], weights: false },
  { id: 'cashless', label: 'Cashless', about: 'Terminalele de plată de la baruri și standuri, plus mișcările de stoc.', kinds: ['payment', 'stock_move'], weights: false },
  { id: 'aplicatie', label: 'Aplicație participant', about: 'Pingurile de locație ale celor care au dat acordul, doar în perimetru.', kinds: ['location_ping'], weights: false },
  { id: 'ticketing', label: 'Platforma de bilete', about: 'Platforma organizatorului, sursa de adevăr pentru comenzi și bilete: comandă plasată, bilet emis, bilet schimbat (personalizat, intrat, transferat), comandă rambursată. Nu este conectată în demo; magazinul stand-in trimite aceleași evenimente sub numele emițătorului demo.', kinds: ['order_placed', 'ticket_issued', 'ticket_updated', 'order_refunded'], weights: false },
  { id: 'teren', label: 'Teren (telefonul postului)', about: 'Pontajul „Sunt la post” de pe pagina /eu a fiecărui post: un staff_checkin trimis de server, cu cheia lui, în numele postului legat de sesiune.', kinds: ['staff_checkin'], weights: false },
]

export const producerById = (id: string): ProducerDef | undefined => PRODUCERS.find((p) => p.id === id)

export const sha256Hex = (text: string): string => createHash('sha256').update(text).digest('hex')

export type KeyTable = { kind: 'keys'; hashes: ReadonlyMap<string, string> } | { kind: 'unset' }

/**
 * `SCENA_INGEST_KEYS`: a JSON object, producer id to the SHA-256 (64 hex characters) of its key. The key itself is never stored here.
 * Missing, empty or not that shape: `unset`, and the endpoint then refuses everything (503 in production). A bad entry is skipped, not trusted.
 * Outside production only, with the variable absent, each producer has the development key `devKeyOf(id)`, so a laptop works without setup.
 */
export function keyTableFromEnv(env: { NODE_ENV?: string; SCENA_INGEST_KEYS?: string }): KeyTable {
  const raw = (env.SCENA_INGEST_KEYS ?? '').trim()
  if (raw === '') {
    if (env.NODE_ENV === 'production') return { kind: 'unset' }
    return { kind: 'keys', hashes: new Map(PRODUCERS.map((p) => [p.id, sha256Hex(devKeyOf(p.id))])) }
  }
  try {
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return { kind: 'unset' }
    const hashes = new Map<string, string>()
    for (const [id, hash] of Object.entries(parsed)) if (producerById(id) && typeof hash === 'string' && /^[0-9a-f]{64}$/i.test(hash)) hashes.set(id, hash.toLowerCase())
    return hashes.size === 0 ? { kind: 'unset' } : { kind: 'keys', hashes }
  } catch {
    return { kind: 'unset' }
  }
}

/** The key of a producer on a laptop (never in production). Public by design: it opens nothing outside development. */
export const devKeyOf = (producerId: string): string => `scena-dev-key-${producerId}`

export type Auth = { ok: true; producer: ProducerDef } | { ok: false; status: 401 | 503; code: 'not_configured' | 'missing_key' | 'missing_producer' | 'unknown_producer' | 'bad_key' }

const DUMMY = Buffer.alloc(32)

/**
 * Who is calling. The producer is named in the `X-Scena-Producer` header and proved with `Authorization: Bearer <key>`: the SHA-256 of the key
 * must equal the one registered for that producer, compared in constant time. An unknown producer does the same work as a known one, so the
 * answer time does not tell which names exist.
 */
export function authenticate(table: KeyTable, producerHeader: string | null, bearer: string | null): Auth {
  if (table.kind === 'unset') return { ok: false, status: 503, code: 'not_configured' }
  if (bearer === null || bearer === '') return { ok: false, status: 401, code: 'missing_key' }
  const id = (producerHeader ?? '').trim()
  if (id === '') return { ok: false, status: 401, code: 'missing_producer' }
  const expected = table.hashes.get(id)
  const given = createHash('sha256').update(bearer).digest()
  const wanted = expected ? Buffer.from(expected, 'hex') : DUMMY
  const same = timingSafeEqual(given, wanted)
  const def = producerById(id)
  if (!expected || !def) return { ok: false, status: 401, code: 'unknown_producer' }
  return same ? { ok: true, producer: def } : { ok: false, status: 401, code: 'bad_key' }
}

/** Per producer, per instance: how many batches and how many events one minute may carry. A burst over the limit gets a 429 with the seconds to wait. */
export interface RateLimits {
  batchesPerMinute: number
  eventsPerMinute: number
}
export const RATE_LIMITS: RateLimits = { batchesPerMinute: 120, eventsPerMinute: 60_000 }

export class RateLimiter {
  private readonly windows = new Map<string, { start: number; batches: number; events: number }>()
  constructor(private readonly limits: RateLimits = RATE_LIMITS) {}

  /** Counts a batch of `events` against the producer; the seconds to wait when it is over the limit, else null. */
  take(producer: string, events: number, nowMs: number): number | null {
    const w = this.windows.get(producer)
    const fresh = !w || nowMs - w.start >= 60_000
    const cur = fresh ? { start: nowMs, batches: 0, events: 0 } : w
    if (cur.batches + 1 > this.limits.batchesPerMinute || cur.events + events > this.limits.eventsPerMinute) {
      this.windows.set(producer, cur)
      return Math.max(1, Math.ceil((cur.start + 60_000 - nowMs) / 1000))
    }
    cur.batches += 1
    cur.events += events
    this.windows.set(producer, cur)
    return null
  }
}
