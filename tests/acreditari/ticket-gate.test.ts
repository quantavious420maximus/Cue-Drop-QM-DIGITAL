import { describe, expect, it } from 'vitest'
import { dayKeyOf } from '../../src/domain/ingest/events'
import { MemorySink } from '../../src/domain/ingest/sink'
import { list } from '../../src/domain/journal'
import { accessOfSku } from '../../src/domain/porti/ticket-access'
import { scanAtGate } from '../../src/domain/porti/scan'
import { applyScan, validateAtGate } from '../../src/domain/porti/validare'
import { at } from '../control/helpers'
import { gateOf, world, type World } from './helpers'

const T = at(21, 0)
const day = dayKeyOf(T.getTime())
const total = async (sink: MemorySink, series: 'gate_in' | 'gate_out'): Promise<number> => (await sink.days([day], [series])).reduce((n, r) => n + r.count, 0)
const scan = (w: World, code: string, over: Record<string, unknown> = {}, now = T) => validateAtGate(w.store, { code, gate: gateOf(w), zone: 'perimetru', dir: 'in', ...over } as never, now)
const ticketOf = (w: World, sku: string) => {
  const found = [...w.store.tickets.values()].find((t) => t.mapping_name === sku)
  if (found) return found
  const base = [...w.store.tickets.values()][0]
  const made = { ...base, barcode: `T-${sku}`, entity_id: 90_000 + w.store.tickets.size, mapping_name: sku }
  w.store.tickets.set(made.barcode, made)
  return made
}

describe('clasa de acces a unui tip de bilet, citită din ce spune magazinul demo', () => {
  it('general, premium sau nespus', () => {
    expect(accessOfSku('BEACHPLEASE_2027_GA')).toBe('general')
    expect(accessOfSku('BEACHPLEASE_2027_GAP')).toBe('general')
    expect(accessOfSku('BEACHPLEASE_GA_DAY4_PDV')).toBe('general')
    expect(accessOfSku('BEACHPLEASE_BP_PARTY_1911_GA_TIER2')).toBe('general')
    for (const sku of ['BEACHPLEASE_2027_VIP', 'BEACHPLEASE_2027_UVIP', 'BEACHPLEASE_2027_UVIP+GC', 'BEACHPLEASE_2027_GC', 'BEACHPLEASE_UVIP_DAY4_PDV']) expect(accessOfSku(sku), sku).toBe('premium')
    for (const sku of ['BEACHPLEASE_2027_CMP_CAMPING_PLACE', 'BG_ADRIANNOROCEL_1908_CATA', 'TICKET-UPGRADE', 'PROGRAM_TEST_BILET_ZI_0708', '']) expect(accessOfSku(sku), sku).toBeNull()
  })
})

describe('poarta: biletul nu mai e valid doar pentru că există', () => {
  it('a doua intrare fără ieșire e refuzată cu motiv; după ieșire intră din nou; ieșirea fără intrare e refuzată', () => {
    const w = world()
    const code = ticketOf(w, 'BEACHPLEASE_2027_GA').barcode
    expect(scan(w, code, { dir: 'out' })).toMatchObject({ ok: false, kind: 'ticket', reason: 'NOT_INSIDE' })
    const first = scan(w, code)
    expect(first).toMatchObject({ ok: true, kind: 'ticket', barcode: code })
    applyScan(w.store, first, T)
    expect(w.store.tickets.get(code)!.inside_since).toBe(T.toISOString())
    expect(scan(w, code, {}, new Date(T.getTime() + 1000))).toMatchObject({ ok: false, kind: 'ticket', reason: 'ALREADY_INSIDE' })
    const out = scan(w, code, { dir: 'out' }, new Date(T.getTime() + 2000))
    expect(out.ok).toBe(true)
    applyScan(w.store, out, new Date(T.getTime() + 2000))
    expect(w.store.tickets.get(code)!.inside_since).toBeNull()
    expect(scan(w, code, {}, new Date(T.getTime() + 3000)).ok).toBe(true)
  })

  it('un bilet general nu intră în zona VIP; unul premium da; un tip care nu spune nu are verificare de zonă', () => {
    const w = world()
    const ga = ticketOf(w, 'BEACHPLEASE_2027_GA').barcode
    const vip = ticketOf(w, 'BEACHPLEASE_2027_VIP').barcode
    const golden = ticketOf(w, 'BEACHPLEASE_2027_GC').barcode
    const day = ticketOf(w, 'PROGRAM_TEST_BILET_ZI_0708').barcode
    expect(scan(w, ga, { zone: 'vip-vest' })).toMatchObject({ ok: false, kind: 'ticket', reason: 'ZONE_NOT_ALLOWED' })
    expect(scan(w, ga, { zone: 'perimetru' }).ok).toBe(true)
    expect(scan(w, vip, { zone: 'vip-vest' }).ok).toBe(true)
    expect(scan(w, golden, { zone: 'vip-vest' }).ok).toBe(true)
    expect(scan(w, day, { zone: 'vip-vest' }).ok).toBe(true)
  })

  it('zona se verifică la intrare, nu la ieșire, și înaintea lui „deja înăuntru”', () => {
    const w = world()
    const ga = ticketOf(w, 'BEACHPLEASE_2027_GA').barcode
    applyScan(w.store, scan(w, ga), T)
    expect(scan(w, ga, { zone: 'vip-vest' })).toMatchObject({ ok: false, reason: 'ZONE_NOT_ALLOWED' })
    expect(scan(w, ga, { zone: 'vip-vest', dir: 'out' }).ok).toBe(true)
  })

  it('validarea nu scrie nimic: același răspuns de două ori, bilet neschimbat', () => {
    const w = world()
    const code = ticketOf(w, 'BEACHPLEASE_2027_GA').barcode
    const before = JSON.stringify(w.store.tickets.get(code))
    expect(scan(w, code)).toEqual(scan(w, code))
    expect(JSON.stringify(w.store.tickets.get(code))).toBe(before)
  })

  it('refuzul intră în jurnal doar cu id-uri (nu codul biletului)', () => {
    const w = world()
    const t = ticketOf(w, 'BEACHPLEASE_2027_GA')
    applyScan(w.store, scan(w, t.barcode), T)
    applyScan(w.store, scan(w, t.barcode, {}, new Date(T.getTime() + 1000)), new Date(T.getTime() + 1000))
    const refused = list(w.store, { type: 'bilete.refused' })
    expect(refused).toHaveLength(1)
    expect(refused[0].data).toMatchObject({ reason: 'ALREADY_INSIDE', gate: gateOf(w), zone: 'perimetru', dir: 'in' })
    expect(JSON.stringify(refused)).not.toContain(t.barcode)
  })
})

describe('cifrele publice rămân corecte: o scanare refuzată nu se numără nicăieri', () => {
  it('intrarea se numără o dată; a doua intrare, zona nepermisă și ieșirea fără intrare nu trimit nimic', async () => {
    const w = world()
    const sink = new MemorySink()
    const gate = gateOf(w)
    const ga = ticketOf(w, 'BEACHPLEASE_2027_GA').barcode
    const base = { gate, zone: 'perimetru' } as const
    expect(await scanAtGate(w.store, sink, { code: ga, ...base, dir: 'in' }, T)).toMatchObject({ ingested: true })
    expect(await scanAtGate(w.store, sink, { code: ga, ...base, dir: 'in' }, new Date(T.getTime() + 1000))).toMatchObject({ ingested: null, verdict: { ok: false, reason: 'ALREADY_INSIDE' } })
    expect(await scanAtGate(w.store, sink, { code: ga, gate, zone: 'vip-vest', dir: 'in' }, new Date(T.getTime() + 2000))).toMatchObject({ ingested: null, verdict: { ok: false } })
    const other = ticketOf(w, 'PROGRAM_TEST_BILET_ZI_0708').barcode
    expect(await scanAtGate(w.store, sink, { code: other, ...base, dir: 'out' }, new Date(T.getTime() + 3000))).toMatchObject({ ingested: null, verdict: { ok: false, reason: 'NOT_INSIDE' } })
    expect(await total(sink, 'gate_in')).toBe(1)
    expect(await total(sink, 'gate_out')).toBe(0)
    expect(sink.size).toBe(1)
    expect(await scanAtGate(w.store, sink, { code: ga, ...base, dir: 'out' }, new Date(T.getTime() + 4000))).toMatchObject({ ingested: true })
    expect(await total(sink, 'gate_out')).toBe(1)
  })
})
