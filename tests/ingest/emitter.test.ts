import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { emitterKey, handleEmitter } from '../../src/twin/emitter-http'
import { handleIngest } from '../../src/twin/ingest-http'
import { controlState, writeControl } from '../../src/domain/control/state'
import { festivalMinute } from '../../src/domain/control/programme'
import { generateWindow, MAX_EVENTS_PER_TICK, mergeToCap } from '../../src/domain/ingest/emitter'
import { eventSchema, type IngestEvent } from '../../src/domain/ingest/events'
import { dataSourceOf, ingestConfig } from '../../src/domain/ingest/config'
import { getTwinStore } from '../../src/twin/context'
import { setEventSink } from '../../src/twin/ingest-context'
import { at, controlStore } from '../control/helpers'
import { KEYS, setupIngestEnv, valid } from './helpers'
import type { MemorySink } from '../../src/domain/ingest/sink'

const NOW = at(21, 0)

describe('generatorul de evenimente', () => {
  it('e determinist: aceleași instante, aceeași sămânță, aceleași evenimente cu aceleași id-uri', () => {
    const store = controlStore()
    const from = NOW.getTime() - 30 * 60_000
    const a = generateWindow(store, NOW, from)
    const b = generateWindow(store, NOW, from)
    expect(a).toEqual(b)
    const c = generateWindow(store, NOW, from, { seed: 7 })
    expect(c.events.map((e) => e.id)).not.toEqual(a.events.map((e) => e.id))
  })

  it('fiecare eveniment trece prin schema strictă și are un id unic', () => {
    const store = controlStore()
    // a window that does not fit one tick is cut and goes on in the next ones, until the end of the time it was asked for
    let cursor = NOW.getTime() - 60 * 60_000
    const events: IngestEvent[] = []
    for (let i = 0; i < 40; i++) {
      const r = generateWindow(store, NOW, cursor)
      events.push(...r.events)
      expect(r.coveredUntilMs).toBeGreaterThan(cursor)
      cursor = r.coveredUntilMs
      if (!r.more) break
    }
    expect(cursor).toBe(NOW.getTime())
    expect(events.length).toBeGreaterThan(0)
    for (const e of events) expect(eventSchema.safeParse(e).success, JSON.stringify(e)).toBe(true)
    expect(new Set(events.map((e) => e.id)).size).toBe(events.length)
    expect(events.every((e) => e.source === 'demo-emitter')).toBe(true)
  })

  it('o fereastră lungă se face în mai multe ticuri: cel mult 120 de minute simulate pe tick, și nu mai mult decât plafonul de evenimente', () => {
    const store = controlStore()
    const from = NOW.getTime() - 5 * 3_600_000
    const r = generateWindow(store, NOW, from)
    expect(r.more).toBe(true)
    expect(r.coveredUntilMs).toBeGreaterThan(from)
    expect(r.coveredUntilMs).toBeLessThanOrEqual(from + 120 * 60_000)
    expect(r.events.length).toBeLessThanOrEqual(MAX_EVENTS_PER_TICK)
  })

  it('după recuperare, porțile au o scanare pe fiecare minut: ritmul din ultimele minute nu are vârfuri', () => {
    const store = controlStore()
    let cursor = NOW.getTime() - 3 * 3_600_000
    const perMinute = new Map<number, number>()
    for (let i = 0; i < 60; i++) {
      const r = generateWindow(store, NOW, cursor)
      for (const e of r.events) if (e.kind === 'gate_scan' && e.dir === 'in' && e.gate === 'poarta-1') perMinute.set(Math.floor(Date.parse(e.ts) / 60_000), (perMinute.get(Math.floor(Date.parse(e.ts) / 60_000)) ?? 0) + (e.n ?? 1))
      cursor = r.coveredUntilMs
      if (!r.more) break
    }
    const counts = [...perMinute.values()]
    expect(counts.length).toBeGreaterThan(150)
    expect(Math.max(...counts)).toBeLessThanOrEqual(130) // a gate lane serves 120 a minute: nothing close to a burst of a quarter of an hour in one minute
  })

  it('o fereastră goală sau în viitor nu dă nimic și nu înaintează cursorul', () => {
    const store = controlStore()
    expect(generateWindow(store, NOW, NOW.getTime())).toMatchObject({ events: [], coveredUntilMs: NOW.getTime() })
    expect(generateWindow(store, NOW, NOW.getTime() + 60_000).events).toEqual([])
  })

  it('pingurile sunt doar în perimetru și numai pentru cei cu acord (cota simulată), nu pentru toți dinăuntru', () => {
    const store = controlStore()
    const r = generateWindow(store, NOW, NOW.getTime() - 5 * 60_000)
    const pings = r.events.filter((e) => e.kind === 'location_ping')
    expect(pings.length).toBeGreaterThan(0)
    const inside = valid(store, NOW.getTime()).ref.cells
    for (const p of pings) if (p.kind === 'location_ping') expect(inside).toContain(p.cell)
    const people = pings.reduce((n, p) => n + (p.n ?? 1), 0) / 5
    expect(people).toBeLessThan(80_000 * 0.6)
  })

  it('plafonul îmbină evenimentele fără să schimbe numărătoarea', () => {
    const store = controlStore()
    const full = generateWindow(store, NOW, NOW.getTime() - 90 * 60_000)
    const total = (list: IngestEvent[], kind: IngestEvent['kind'], dir?: string): number =>
      list.filter((e) => e.kind === kind && (dir === undefined || (e.kind === 'gate_scan' && e.dir === dir))).reduce((n, e) => n + (e.kind === 'stock_move' ? e.delta : (e.n ?? 1)), 0)
    const cut = mergeToCap(full.events, 60)
    expect(cut.length).toBeLessThanOrEqual(60)
    expect(total(cut, 'gate_scan', 'in')).toBe(total(full.events, 'gate_scan', 'in'))
    expect(total(cut, 'gate_scan', 'out')).toBe(total(full.events, 'gate_scan', 'out'))
    // the stock moves of products that were kept add up too
    const kept = new Set(cut.filter((e) => e.kind === 'stock_move').map((e) => (e.kind === 'stock_move' ? `${e.place}|${e.product}` : '')))
    for (const k of kept) {
      const sum = (list: IngestEvent[]): number => list.reduce((n, e) => (e.kind === 'stock_move' && `${e.place}|${e.product}` === k ? n + e.delta : n), 0)
      expect(sum(cut)).toBe(sum(full.events))
    }
    expect(mergeToCap(full.events, 100_000)).toBe(full.events)
  })
})

describe('ruta emițătorului din Regie', () => {
  let sink: MemorySink
  beforeEach(() => {
    sink = setupIngestEnv()
    vi.stubEnv('SCENA_EMITTER_KEY', KEYS['demo-emitter'])
    // the emitter POSTs to the real endpoint: here the "network" is the route's own handler
    vi.stubGlobal('fetch', (url: string | URL, init?: RequestInit) => handleIngest(new Request(url, init)))
    // put the simulated day at 21:00 whatever the real hour is, so the tick has something to send
    const store = getTwinStore()
    const real = new Date()
    writeControl(store, { ...controlState(store), clock_offset_min: 21 * 60 - festivalMinute(real) })
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    setEventSink(null)
  })

  const post = (action: string, headers: Record<string, string> = {}) => handleEmitter(new Request('https://scena.test/api/regie/emitator', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify({ action }) }))

  it('fără sesiune dă 401; cu parola setată și fără cookie nu pornește nimic', async () => {
    vi.stubEnv('SCENA_PASSWORD', 'parola-de-test')
    vi.stubEnv('SCENA_SESSION_SECRET', 'un-secret-destul-de-lung-1234')
    expect((await post('start')).status).toBe(401)
    expect(ingestConfig(getTwinStore()).emitter.running).toBe(false)
  })

  it('un tick fără start nu face nimic; o acțiune necunoscută dă 400', async () => {
    expect((await post('tick')).status).toBe(409)
    expect((await post('zboara')).status).toBe(400)
    expect(sink.size).toBe(0)
  })

  it('pornește, trimite prin endpointul real, avansează cursorul și poate fi oprit; cheia nu iese niciodată', async () => {
    const started = (await (await post('start')).json()) as { emitter: { running: boolean } }
    expect(started.emitter.running).toBe(true)
    let last: { ok: boolean; accepted: number; more: boolean; emitter: { sent_total: number; last_error: string | null; cursor: string } } | null = null
    let accepted = 0
    for (let i = 0; i < 60; i++) {
      const res = await post('tick')
      last = (await res.json()) as typeof last
      expect(res.status).toBe(200)
      accepted += last!.accepted
      expect(JSON.stringify(last)).not.toContain(KEYS['demo-emitter'])
      if (!last!.more) break
    }
    expect(last!.more).toBe(false)
    expect(accepted).toBeGreaterThan(100)
    expect(last!.emitter.sent_total).toBe(accepted)
    expect(last!.emitter.last_error).toBeNull()
    expect(sink.size).toBe(accepted)
    // the cursor is where the simulated day is now; the next tick sends only a few seconds of it
    const before = sink.size
    const next = (await (await post('tick')).json()) as { accepted: number }
    expect(next.accepted).toBeLessThan(before)
    const stopped = (await (await post('stop')).json()) as { emitter: { running: boolean } }
    expect(stopped.emitter.running).toBe(false)
    expect(dataSourceOf(getTwinStore())).toBe('simulator') // starting the emitter does not switch the screens by itself
  })

  it('cu cheia greșită în configurare, endpointul răspunde 401 și cursorul nu se mișcă', async () => {
    vi.stubEnv('SCENA_EMITTER_KEY', 'alta-cheie')
    await post('start')
    const cursor = ingestConfig(getTwinStore()).emitter.cursor_ms
    const res = await post('tick')
    expect(res.status).toBe(502)
    const body = (await res.json()) as { emitter: { last_error: string } }
    expect(body.emitter.last_error).toMatch(/401/)
    expect(ingestConfig(getTwinStore()).emitter.cursor_ms).toBe(cursor)
    expect(JSON.stringify(body)).not.toContain('alta-cheie')
  })

  it('cheia emițătorului: în producție doar din mediu (altfel null, deci 503), în dezvoltare una de dezvoltare', () => {
    expect(emitterKey({ NODE_ENV: 'production' })).toBeNull()
    expect(emitterKey({ NODE_ENV: 'production', SCENA_EMITTER_KEY: '  ' })).toBeNull()
    expect(emitterKey({ NODE_ENV: 'production', SCENA_EMITTER_KEY: 'cheia-mea' })).toBe('cheia-mea')
    expect(emitterKey({ NODE_ENV: 'development' })).toMatch(/^scena-dev-key-/)
  })
})
