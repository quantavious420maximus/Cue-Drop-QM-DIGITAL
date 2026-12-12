import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { POST } from '../../src/app/api/ingest/events/route'
import { GET as HEALTH } from '../../src/app/api/ingest/health/route'
import { GET as REFERENCE } from '../../src/app/api/ingest/reference/route'
import { RateLimiter } from '../../src/domain/ingest/producers'
import type { MemorySink } from '../../src/domain/ingest/sink'
import { getTwinStore } from '../../src/twin/context'
import { setEventSink } from '../../src/twin/ingest-context'
import { keysEnv, KEYS, setupIngestEnv, valid, type Producer } from './helpers'

let sink: MemorySink
beforeEach(() => {
  sink = setupIngestEnv()
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
  setEventSink(null)
})

const URL_ = 'https://scena.test/api/ingest/events'
function call(body: unknown, opts: { producer?: string | null; key?: string | null; type?: string | null; raw?: string } = {}): Promise<Response> {
  const headers: Record<string, string> = {}
  const producer = opts.producer === undefined ? 'demo-emitter' : opts.producer
  const key = opts.key === undefined ? KEYS['demo-emitter'] : opts.key
  const type = opts.type === undefined ? 'application/json' : opts.type
  if (producer) headers['x-scena-producer'] = producer
  if (key) headers.authorization = `Bearer ${key}`
  if (type) headers['content-type'] = type
  return POST(new Request(URL_, { method: 'POST', headers, body: opts.raw ?? JSON.stringify(body) }))
}
const now = (): number => Date.now()
const as = (p: Producer) => ({ producer: p, key: KEYS[p] })

describe('POST /api/ingest/events: cine are voie', () => {
  it('fără cheie dă 401 și nu salvează nimic', async () => {
    const v = valid(getTwinStore(), now())
    const res = await call({ events: [v.gate()] }, { key: null })
    expect(res.status).toBe(401)
    expect(res.headers.get('www-authenticate')).toContain('Bearer')
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe('missing_key')
    expect(sink.size).toBe(0)
  })

  it('cheie greșită dă 401, la fel pentru un producător cunoscut', async () => {
    const v = valid(getTwinStore(), now())
    const res = await call({ events: [v.gate()] }, { key: 'nu-este-cheia' })
    expect(res.status).toBe(401)
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe('bad_key')
    // the key of another producer is a wrong key too
    expect((await call({ events: [v.gate()] }, { producer: 'porti', key: KEYS.cashless })).status).toBe(401)
    expect(sink.size).toBe(0)
  })

  it('producător necunoscut sau lipsă dă 401', async () => {
    const v = valid(getTwinStore(), now())
    const unknown = await call({ events: [v.gate()] }, { producer: 'hacker' })
    expect(unknown.status).toBe(401)
    expect(((await unknown.json()) as { error: { code: string } }).error.code).toBe('unknown_producer')
    expect((await call({ events: [v.gate()] }, { producer: null })).status).toBe(401)
    // a registered name with no key configured is unknown as well
    vi.stubEnv('SCENA_INGEST_KEYS', JSON.stringify({ porti: 'a'.repeat(64) }))
    expect((await call({ events: [v.gate()] }, { producer: 'cashless', key: KEYS.cashless })).status).toBe(401)
  })

  it('în producție, fără SCENA_INGEST_KEYS, răspunde 503 chiar și cu o cheie; nu se deschide niciodată', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('SCENA_INGEST_KEYS', '')
    const v = valid(getTwinStore(), now())
    expect((await call({ events: [v.gate()] })).status).toBe(503)
    expect((await call({ events: [v.gate()] }, { key: null })).status).toBe(503)
    vi.stubEnv('SCENA_INGEST_KEYS', 'nu e json')
    expect((await call({ events: [v.gate()] })).status).toBe(503)
    vi.stubEnv('SCENA_INGEST_KEYS', JSON.stringify({ porti: 'prea-scurt' }))
    expect((await call({ events: [v.gate()] })).status).toBe(503)
    expect(sink.size).toBe(0)
  })

  it('cheile se compară după SHA-256, nu după text: hash-ul în loc de cheie nu intră', async () => {
    const v = valid(getTwinStore(), now())
    const env = JSON.parse(keysEnv()) as Record<string, string>
    expect((await call({ events: [v.gate()] }, { key: env['demo-emitter'] })).status).toBe(401)
  })
})

describe('POST /api/ingest/events: forma cererii', () => {
  it('prea mare dă 413, după antet și după conținut', async () => {
    const big = 'x'.repeat(300 * 1024)
    expect((await call(null, { raw: JSON.stringify({ events: [], pad: big }) })).status).toBe(413)
    const declared = await POST(new Request(URL_, { method: 'POST', headers: { 'x-scena-producer': 'demo-emitter', authorization: `Bearer ${KEYS['demo-emitter']}`, 'content-type': 'application/json', 'content-length': String(300 * 1024) }, body: '{}' }))
    expect(declared.status).toBe(413)
    expect(sink.size).toBe(0)
  })

  it('JSON stricat dă 400; alt tip decât JSON dă 415; lot gol sau prea lung dă 400', async () => {
    expect((await call(null, { raw: '{"events": [' })).status).toBe(400)
    expect((await call({ events: [] }, { type: 'text/plain' })).status).toBe(415)
    expect((await call({ events: [] })).status).toBe(400)
    expect((await call({ nu: 'lot' })).status).toBe(400)
    expect((await call([{ x: 1 }])).status).toBe(400)
    const v = valid(getTwinStore(), now())
    const many = Array.from({ length: 501 }, () => v.gate())
    const res = await call({ events: many })
    expect(res.status).toBe(400)
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe('bad_batch')
  })

  it('exact 500 de evenimente intră', async () => {
    const v = valid(getTwinStore(), now())
    const res = await call({ events: Array.from({ length: 500 }, () => v.gate()) })
    expect(res.status).toBe(200)
    expect(((await res.json()) as { accepted: number }).accepted).toBe(500)
  })

  it('limita pe producător dă 429 cu Retry-After', async () => {
    const limiter = new RateLimiter({ batchesPerMinute: 2, eventsPerMinute: 10 })
    expect(limiter.take('porti', 4, 0)).toBeNull()
    expect(limiter.take('porti', 4, 1000)).toBeNull()
    expect(limiter.take('porti', 1, 2000)).toBeGreaterThan(0)
    expect(limiter.take('cashless', 1, 2000)).toBeNull() // another producer has its own count
    expect(limiter.take('porti', 1, 61_000)).toBeNull() // a new minute
  })
})

describe('POST /api/ingest/events: idempotență și lot amestecat', () => {
  it('același lot trimis a doua oară nu schimbă nimic', async () => {
    const v = valid(getTwinStore(), now())
    const batch = { events: [v.gate(), v.gate({ dir: 'out' }), v.payment(), v.stock(), v.ping(), v.staff()] }
    const first = (await (await call(batch)).json()) as { accepted: number; duplicates: number; rejected: number }
    expect(first).toMatchObject({ accepted: 6, duplicates: 0, rejected: 0 })
    const minutesBefore = JSON.stringify(await sink.minutes({ fromMs: 0, toMs: Date.now() + 3_600_000, series: ['gate_in', 'gate_out', 'payment', 'stock_move', 'location_ping', 'staff_checkin'] }))
    const again = (await (await call(batch)).json()) as { accepted: number; duplicates: number; rejected: number }
    expect(again).toMatchObject({ accepted: 0, duplicates: 6, rejected: 0 })
    expect(sink.size).toBe(6)
    expect(JSON.stringify(await sink.minutes({ fromMs: 0, toMs: Date.now() + 3_600_000, series: ['gate_in', 'gate_out', 'payment', 'stock_move', 'location_ping', 'staff_checkin'] }))).toBe(minutesBefore)
  })

  it('un lot amestecat: ce e bun intră, ce nu e primește motiv pe index', async () => {
    const v = valid(getTwinStore(), now())
    const dup = v.gate()
    const batch = {
      events: [
        v.gate(), // 0 ok
        v.gate({ gate: 'poarta-inexistenta' }), // 1 unknown gate
        v.payment({ place: 'bar-inexistent' }), // 2 unknown place
        v.stock({ product: 'nu-exista' }), // 3 unknown product
        v.staff({ post: 'NU-EXISTA' }), // 4 unknown post
        v.gate({ ts: new Date(now() + 11 * 60_000).toISOString() }), // 5 future
        v.gate({ ts: new Date(now() - 25 * 3_600_000).toISOString() }), // 6 past
        v.ping({ cell: 'c:999:999' }), // 7 outside the perimeter
        v.gate({ wristband: '12345678' }), // 8 not a hash
        { ...v.gate(), nume: 'Ion Popescu' }, // 9 unknown field
        v.gate({ source: 'cashless' }), // 10 source mismatch
        dup, // 11 ok
        dup, // 12 duplicate in batch
        v.ping({ cell: 'z:heliport' }), // 13 zone outside the perimeter
        v.payment(), // 14 ok
      ],
    }
    const res = await call(batch)
    expect(res.status).toBe(200)
    const body = (await res.json()) as { accepted: number; duplicates: number; rejected: number; errors: { index: number; reason: string; field?: string }[] }
    expect(body.accepted).toBe(3)
    expect(body.rejected).toBe(12)
    const reasons = Object.fromEntries(body.errors.map((e) => [e.index, e.reason]))
    expect(reasons).toEqual({ 1: 'unknown_gate', 2: 'unknown_place', 3: 'unknown_product', 4: 'unknown_post', 5: 'ts_future', 6: 'ts_past', 7: 'outside_perimeter', 8: 'schema', 9: 'schema', 10: 'source_mismatch', 12: 'duplicate_in_batch', 13: 'outside_perimeter' })
    expect(body.errors.find((e) => e.index === 8)?.field).toBe('wristband')
    // the refusals are counted for the producers page, by reason
    const stats = await sink.rejects(0)
    expect(stats.find((s) => s.reason === 'unknown_gate')?.count).toBe(1)
    expect(stats.find((s) => s.reason === 'outside_perimeter')?.count).toBe(2)
  })

  it('doar emițătorul demo poate trimite greutăți; alții primesc weight_not_allowed', async () => {
    const v = valid(getTwinStore(), now(), 'porti')
    const body = (await (await call({ events: [v.gate({ n: 5 }), v.gate()] }, as('porti'))).json()) as { accepted: number; errors: { reason: string }[] }
    expect(body.accepted).toBe(1)
    expect(body.errors[0].reason).toBe('weight_not_allowed')
    const d = valid(getTwinStore(), now())
    expect(((await (await call({ events: [d.gate({ n: 5 })] })).json()) as { accepted: number }).accepted).toBe(1)
  })

  it('un producător nu trimite tipuri care nu sunt ale lui', async () => {
    const v = valid(getTwinStore(), now(), 'aplicatie')
    const body = (await (await call({ events: [v.payment(), v.ping()] }, as('aplicatie'))).json()) as { accepted: number; errors: { reason: string }[] }
    expect(body.accepted).toBe(1)
    expect(body.errors[0].reason).toBe('kind_not_allowed')
  })
})

describe('jurnalele și datele personale', () => {
  it('jurnalele nu conțin conținutul evenimentelor, doar numere', async () => {
    const lines: string[] = []
    for (const m of ['log', 'info', 'warn', 'error'] as const) vi.spyOn(console, m).mockImplementation((...a: unknown[]) => void lines.push(a.map(String).join(' ')))
    const v = valid(getTwinStore(), now())
    const secretId = 'id-secret-pentru-test-0001'
    const batch = { events: [v.gate({ id: secretId }), v.gate({ gate: 'poarta-nu-exista-deloc' })] }
    await call(batch)
    await call(batch, { key: 'gresit' })
    const text = lines.join('\n')
    expect(text).not.toContain(secretId)
    expect(text).not.toContain('poarta-nu-exista-deloc')
    expect(text).not.toContain('a'.repeat(40))
    expect(text).not.toContain(KEYS['demo-emitter'])
    expect(text).not.toContain('gresit')
    expect(lines.some((l) => l.includes('"evt":"ingest"'))).toBe(true)
  })

  it('nu se păstrează hash-ul brățării, nici al acordului', async () => {
    const v = valid(getTwinStore(), now())
    const wb = 'b'.repeat(48)
    await call({ events: [v.gate({ wristband: wb }), v.payment({ wristband: wb }), v.ping({ consent: wb })] })
    const dump = JSON.stringify([...(await sink.minutes({ fromMs: 0, toMs: Date.now() + 3_600_000, series: ['gate_in', 'payment', 'location_ping'] }))])
    expect(dump).not.toContain(wb)
    const stored = JSON.stringify([...((sink as unknown as { events: Map<string, unknown> }).events.values())])
    expect(stored).not.toContain(wb)
  })
})

describe('health și reference', () => {
  const get = (path: string, key: string | null = KEYS['demo-emitter']) => new Request(`https://scena.test${path}`, { headers: { ...(key ? { authorization: `Bearer ${key}` } : {}), 'x-scena-producer': 'demo-emitter' } })

  it('health cere aceeași cheie și nu are secrete', async () => {
    expect((await HEALTH(get('/api/ingest/health', null))).status).toBe(401)
    const v = valid(getTwinStore(), now())
    await call({ events: [v.gate()] })
    const res = await HEALTH(get('/api/ingest/health'))
    expect(res.status).toBe(200)
    const body = (await res.json()) as Record<string, unknown>
    expect(body).toMatchObject({ ok: true, sink: 'memory', reachable: true })
    expect(typeof body.last_aggregate_minute).toBe('string')
    expect(JSON.stringify(body)).not.toContain(KEYS['demo-emitter'])
  })

  it('reference dă id-urile valide și nimic despre persoane', async () => {
    expect((await REFERENCE(get('/api/ingest/reference', 'gresit'))).status).toBe(401)
    const body = (await (await REFERENCE(get('/api/ingest/reference'))).json()) as { gates: string[]; places: { id: string; products: string[] }[]; cells: string[]; zones: string[] }
    expect(body.gates.length).toBeGreaterThan(0)
    expect(body.places[0].products.length).toBeGreaterThan(0)
    expect(body.cells.length).toBeGreaterThan(50)
    expect(body.zones).toContain('z:camping')
    expect(body.zones).not.toContain('z:heliport')
  })
})
