import { describe, expect, it } from 'vitest'
import { telemetryTrace } from '../../src/domain/control/telemetry'
import { dayKeyOf } from '../../src/domain/ingest/events'
import { writeIngest } from '../../src/domain/ingest/config'
import { loadLiveFeed } from '../../src/domain/ingest/feed'
import { MemorySink } from '../../src/domain/ingest/sink'
import { scanAtGate } from '../../src/domain/porti/scan'
import { at } from '../control/helpers'
import { barcodes, gateOf, staffed, world } from './helpers'

const T = at(21, 0)
const day = dayKeyOf(T.getTime())
const total = async (sink: MemorySink, series: 'gate_in' | 'gate_out' | 'staff_in' | 'staff_out'): Promise<number> => (await sink.days([day], [series])).reduce((n, r) => n + r.count, 0)

describe('intrările de staff trec prin ingestie, cu tip propriu', () => {
  it('o intrare de staff e un staff_gate: se numără ca staff_in, nu ca gate_in', async () => {
    const w = world()
    const sink = new MemorySink()
    const { accreditation: a } = staffed(w, 'Ana', w.own[0].id, undefined, T)
    const out = await scanAtGate(w.store, sink, { code: a.code, gate: gateOf(w), zone: 'perimetru', dir: 'in' }, T)
    expect(out).toMatchObject({ ingested: true, verdict: { ok: true, kind: 'staff' } })
    expect(await total(sink, 'staff_in')).toBe(1)
    expect(await total(sink, 'gate_in')).toBe(0)
    const out2 = await scanAtGate(w.store, sink, { code: a.code, gate: gateOf(w), zone: 'perimetru', dir: 'out' }, new Date(T.getTime() + 60_000))
    expect(out2.ingested).toBe(true)
    expect(await total(sink, 'staff_out')).toBe(1)
    expect(await total(sink, 'gate_out')).toBe(0)
  })

  it('un refuz nu trimite niciun eveniment', async () => {
    const w = world()
    const sink = new MemorySink()
    const { accreditation: a } = staffed(w, 'Ana', w.own[0].id, undefined, T)
    const out = await scanAtGate(w.store, sink, { code: a.code, gate: gateOf(w), zone: 'vip-vest', dir: 'in' }, T)
    expect(out).toMatchObject({ ingested: null, verdict: { ok: false, reason: 'ZONE_NOT_ALLOWED' } })
    expect(sink.size).toBe(0)
  })

  it('un bilet trece prin aceeași funcție și se numără ca public (gate_in)', async () => {
    const w = world()
    const sink = new MemorySink()
    const barcode = barcodes(w)[0]
    const out = await scanAtGate(w.store, sink, { code: barcode, gate: gateOf(w), zone: 'perimetru', dir: 'in' }, T)
    expect(out).toMatchObject({ ingested: true, verdict: { ok: true, kind: 'ticket' } })
    expect(await total(sink, 'gate_in')).toBe(1)
    expect(await total(sink, 'staff_in')).toBe(0)
  })

  it('o magazie care nu răspunde: răspunsul rămâne, evenimentul e marcat ca netrimis', async () => {
    const w = world()
    const sink = new MemorySink()
    sink.append = async () => {
      throw new Error('jos')
    }
    const { accreditation: a } = staffed(w, 'Ana', w.own[0].id, undefined, T)
    const out = await scanAtGate(w.store, sink, { code: a.code, gate: gateOf(w), zone: 'perimetru', dir: 'in' }, T)
    expect(out).toMatchObject({ ingested: false, verdict: { ok: true } })
  })

  it('evenimentul nu poartă numele omului, nici codul acreditării', async () => {
    const w = world()
    const sink = new MemorySink()
    const { accreditation: a } = staffed(w, 'Ana Popescu', w.own[0].id, undefined, T)
    await scanAtGate(w.store, sink, { code: a.code, gate: gateOf(w), zone: 'perimetru', dir: 'in' }, T)
    const rows = JSON.stringify([...(await sink.minutes({ fromMs: 0, toMs: Number.MAX_SAFE_INTEGER, series: ['staff_in'] }))])
    expect(rows).not.toContain('Ana')
    expect(rows).not.toContain(a.code)
  })
})

describe('intrările de staff nu umflă prezența publicului', () => {
  it('în live: intrați, plecați și dinăuntru rămân la fel după scanări de staff; cresc după un bilet', async () => {
    const w = world()
    writeIngest(w.store, { source: 'live' })
    const sink = new MemorySink()
    const gate = gateOf(w)
    const tickets = barcodes(w)
    for (let i = 0; i < 3; i++) await scanAtGate(w.store, sink, { code: tickets[i], gate, zone: 'perimetru', dir: 'in' }, new Date(T.getTime() - (i + 1) * 60_000))
    await loadLiveFeed(w.store, sink, T)
    const before = telemetryTrace(w.store, T).at(-1)!.totals
    expect(before.entered).toBe(3)
    const people = ['Ana', 'Bob', 'Cleo'].map((n, i) => staffed(w, n, w.own[i].id, undefined, T).accreditation)
    for (const a of people) await scanAtGate(w.store, sink, { code: a.code, gate, zone: 'perimetru', dir: 'in' }, T)
    await scanAtGate(w.store, sink, { code: people[0].code, gate, zone: 'perimetru', dir: 'out' }, new Date(T.getTime() + 1000))
    const later = new Date(T.getTime() + 2000)
    await loadLiveFeed(w.store, sink, later)
    const after = telemetryTrace(w.store, later).at(-1)!.totals
    expect(after).toEqual(before)
    expect(await total(sink, 'staff_in')).toBe(3)
    await scanAtGate(w.store, sink, { code: tickets[5], gate, zone: 'perimetru', dir: 'in' }, new Date(T.getTime() + 3000))
    await loadLiveFeed(w.store, sink, new Date(T.getTime() + 4000))
    expect(telemetryTrace(w.store, new Date(T.getTime() + 4000)).at(-1)!.totals.entered).toBe(4)
  })
})
