import { expect, test } from './base'
import { INGEST_KEY } from './helpers'

const HASH = 'b'.repeat(40)

test.describe('9. Ingestie de evenimente (doar serverul local)', () => {
  test.beforeAll(() => {
    const host = new URL(process.env.E2E_BASE_URL ?? 'http://invalid').hostname
    expect(host, 'ingestion tests may only talk to the local server').toMatch(/^(localhost|127\.0\.0\.1)$/)
  })

  const headers = (producer: string, key: string) => ({ 'x-scena-producer': producer, authorization: `Bearer ${key}`, 'content-type': 'application/json' })

  test('o cheie greșită este refuzată cu 401, fără cheie la fel', async ({ request }) => {
    const bad = await request.post('/api/ingest/events', { headers: headers('porti', 'cheie-gresita'), data: { events: [] } })
    expect(bad.status()).toBe(401)
    expect((await bad.json()).error.code).toBe('bad_key')
    const none = await request.post('/api/ingest/events', { headers: { 'content-type': 'application/json' }, data: { events: [] } })
    expect(none.status()).toBe(401)
    const unknown = await request.post('/api/ingest/events', { headers: headers('necunoscut', INGEST_KEY), data: { events: [] } })
    expect(unknown.status()).toBe(401)
  })

  test('un lot valid este primit, retrimis nu se mai numără, un eveniment prost e respins pe indexul lui', async ({ request }) => {
    const ref = await request.get('/api/ingest/reference', { headers: headers('porti', INGEST_KEY) })
    expect(ref.status()).toBe(200)
    const gate = ((await ref.json()) as { gates: string[] }).gates[0]
    expect(gate).toBeTruthy()
    const good = { id: `e2e-gate-${Date.now()}`, source: 'porti', kind: 'gate_scan', ts: new Date().toISOString(), gate, dir: 'in', lane: 1, wristband: HASH }
    const bad = { id: `e2e-bad-${Date.now()}`, source: 'porti', kind: 'gate_scan', ts: new Date().toISOString(), gate: 'poarta-care-nu-exista', dir: 'in', lane: 1, wristband: HASH }
    const first = await request.post('/api/ingest/events', { headers: headers('porti', INGEST_KEY), data: { events: [good, bad] } })
    expect(first.status()).toBe(200)
    const body = await first.json()
    expect(body.accepted).toBe(1)
    expect(JSON.stringify(body)).toMatch(/rejected|refuz|respins/i)
    const again = await request.post('/api/ingest/events', { headers: headers('porti', INGEST_KEY), data: { events: [good] } })
    expect((await again.json()).accepted).toBe(0)
    const health = await request.get('/api/ingest/health', { headers: headers('porti', INGEST_KEY) })
    expect(health.status()).toBe(200)
    expect((await health.json()).sink).toBe('memory')
  })

  test('forma lotului și tipul cererii sunt verificate', async ({ request }) => {
    const notJson = await request.post('/api/ingest/events', { headers: { ...headers('porti', INGEST_KEY), 'content-type': 'text/plain' }, data: 'x' })
    expect(notJson.status()).toBe(415)
    const emptyBatch = await request.post('/api/ingest/events', { headers: headers('porti', INGEST_KEY), data: { events: [] } })
    expect(emptyBatch.status()).toBe(400)
  })
})
