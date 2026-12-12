import { bearerToken } from '../lib/secrets'
import { EVENT_SCHEMA_VERSION, MAX_BODY_BYTES, MAX_BATCH } from '../domain/ingest/events'
import { applyTicketing } from '../domain/platform/mirror'
import { ingestBatch, logLine, batchEvents } from '../domain/ingest/ingest'
import { referenceOf } from '../domain/ingest/reference'
import { authenticate, keyTableFromEnv, type ProducerDef } from '../domain/ingest/producers'
import type { Store } from '../domain/store'
import { getRemoteStore, getTwinStore } from './context'
import { withStore } from './request'
import { getEventSink, getRateLimiter } from './ingest-context'

const HEADERS = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Scena-Schema': String(EVENT_SCHEMA_VERSION) }

const MESSAGES = {
  not_configured: 'Primirea de evenimente nu este configurată (SCENA_INGEST_KEYS lipsește).',
  missing_key: 'Lipsește cheia: trimite Authorization: Bearer <cheie>.',
  missing_producer: 'Lipsește antetul X-Scena-Producer cu numele producătorului.',
  unknown_producer: 'Producător necunoscut sau fără cheie.',
  bad_key: 'Cheie greșită.',
  unsupported_media_type: 'Trimite cererea ca JSON (Content-Type: application/json).',
  too_large: `Cererea depășește ${MAX_BODY_BYTES / 1024} KB.`,
  bad_json: 'Corpul nu este JSON valid.',
  bad_batch: `Corpul trebuie să fie { "events": [...] } cu 1 până la ${MAX_BATCH} de evenimente.`,
  rate_limited: 'Prea multe cereri de la acest producător. Mai încearcă peste câteva secunde.',
  store_unavailable: 'Nu pot citi datele de referință. Încearcă din nou.',
  sink_unavailable: 'Nu pot salva evenimentele. Încearcă din nou: ce a fost trimis poate fi retrimis, fiindcă fiecare id se păstrează o singură dată.',
} as const

/** The `error.code` of every refusal at the door; `docs/CONTRACT-INTEGRARE.md` lists them and a test keeps the two equal. */
export const INGEST_ERROR_CODES = Object.keys(MESSAGES) as (keyof typeof MESSAGES)[]

/** Every refusal has the same shape: `{ error: { code, message } }`, and never echoes anything the caller sent. */
export function ingestError(status: number, code: keyof typeof MESSAGES, extra: Record<string, unknown> = {}, headers: Record<string, string> = {}): Response {
  return Response.json({ error: { code, message: MESSAGES[code], ...extra } }, { status, headers: { ...HEADERS, ...headers } })
}

/** The store the ids are checked against: read, never written. */
async function referenceStore(): Promise<Store> {
  const remote = getRemoteStore()
  return remote ? remote.read() : getTwinStore()
}

type Authed = { ok: true; producer: ProducerDef } | { ok: false; response: Response }

function authed(request: Request): Authed {
  const a = authenticate(keyTableFromEnv(process.env), request.headers.get('x-scena-producer'), bearerToken(request.headers.get('authorization')))
  if (a.ok) return { ok: true, producer: a.producer }
  console.warn(JSON.stringify({ evt: 'ingest', status: a.status, refused: a.code }))
  return { ok: false, response: ingestError(a.status, a.code, {}, a.status === 401 ? { 'WWW-Authenticate': 'Bearer realm="scena-ingest"' } : {}) }
}

/**
 * `POST /api/ingest/events`. Machines call it, so it is outside the password gate and has its own: a producer key (see `producers.ts`).
 * Order: key (401, or 503 when the keys are not configured), the media type (415), the size (413), the JSON (400), the shape of the batch (400),
 * the rate limit (429), then each event on its own. Answers 200 with counts and per-index reasons; a replayed batch answers `accepted: 0`.
 */
export async function handleIngest(request: Request): Promise<Response> {
  const who = authed(request)
  if (!who.ok) return who.response
  const { producer } = who
  const type = (request.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase()
  if (type !== 'application/json') return ingestError(415, 'unsupported_media_type')
  const declared = Number(request.headers.get('content-length') ?? '0')
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return ingestError(413, 'too_large')
  const text = await request.text()
  if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) return ingestError(413, 'too_large')
  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    return ingestError(400, 'bad_json')
  }
  const events = batchEvents(body)
  if (!events) return ingestError(400, 'bad_batch')
  // Scena's receive time: the one clock read of the request, here at the door. It stamps `received_at`, judges the sender's `ts` and meters the rate.
  // It is never the demo clock (the simulated time, the `clock_paused` switch and the time cursor only move what the screens show).
  const now = new Date()
  const wait = getRateLimiter().take(producer.id, events.length, now.getTime())
  if (wait !== null) return ingestError(429, 'rate_limited', { retry_after_seconds: wait }, { 'Retry-After': String(wait) })
  let store: Store
  try {
    store = await referenceStore()
  } catch {
    return ingestError(503, 'store_unavailable')
  }
  try {
    // the ticketing events change the mirror, which lives in the store: only then is the store held for a write (a batch of gate scans never touches it)
    const outcome = await ingestBatch({ store, sink: getEventSink(), producer, body, now, ticketing: (items) => withStore((s) => applyTicketing(s, items, now)) })
    if (!outcome.ok) return ingestError(400, 'bad_batch')
    console.info(logLine(producer.id, events.length, outcome.result, 200))
    return Response.json(outcome.result, { headers: HEADERS })
  } catch {
    console.error(logLine(producer.id, events.length, null, 503))
    return ingestError(503, 'sink_unavailable')
  }
}

/** `GET /api/ingest/health`: behind the same key. Says whether the sink can be reached and when data last arrived; no secret, no count of people. */
export async function handleHealth(request: Request): Promise<Response> {
  const who = authed(request)
  if (!who.ok) return who.response
  const sink = getEventSink()
  const [health, last] = await Promise.all([sink.health(), sink.lastReceivedAt().catch(() => null)])
  const now = Date.now()
  return Response.json(
    {
      ok: health.reachable,
      sink: sink.kind,
      reachable: health.reachable,
      last_aggregate_minute: health.last_minute === null ? null : new Date(health.last_minute).toISOString(),
      last_received_at: last === null ? null : new Date(last).toISOString(),
      seconds_since_last_event: last === null ? null : Math.max(0, Math.round((now - last) / 1000)),
      server_time: new Date(now).toISOString(),
    },
    { status: health.reachable ? 200 : 503, headers: HEADERS },
  )
}

/** `GET /api/ingest/reference`: the ids a producer may use (gates, bars and stands with their products, cells of the perimeter, posts). Behind the same key. */
export async function handleReference(request: Request): Promise<Response> {
  const who = authed(request)
  if (!who.ok) return who.response
  try {
    return Response.json(referenceOf(await referenceStore()), { headers: HEADERS })
  } catch {
    return ingestError(503, 'store_unavailable')
  }
}
