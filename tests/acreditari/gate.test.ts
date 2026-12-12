import { describe, expect, it } from 'vitest'
import { applyScan, validateAtGate } from '../../src/domain/porti/validare'
import { list } from '../../src/domain/journal'
import { revokePerson } from '../../src/domain/oameni/people'
import { oameniState } from '../../src/domain/oameni/state'
import { barcodes, gateOf, later, NOW, staffed, world } from './helpers'

const scan = (w: ReturnType<typeof world>, code: string, over: Record<string, unknown> = {}, at = NOW) => validateAtGate(w.store, { code, gate: gateOf(w), zone: 'perimetru', dir: 'in', ...over } as never, at)

describe('poarta: un cod de acreditare trece prin aceeași validare ca un bilet', () => {
  it('staff într-o zonă permisă: „staff, permis în zona X”', () => {
    const w = world()
    const { accreditation: a } = staffed(w)
    const v = scan(w, a.code)
    expect(v).toMatchObject({ ok: true, kind: 'staff', type: 'staff', accreditation_id: a.id, zone: 'perimetru', post_id: a.post_id })
  })

  it('zonă nepermisă: refuz cu motivul', () => {
    const w = world()
    const { accreditation: a } = staffed(w)
    expect(scan(w, a.code, { zone: 'vip-vest' })).toMatchObject({ ok: false, kind: 'staff', reason: 'ZONE_NOT_ALLOWED', accreditation_id: a.id })
  })

  it('retrasă: refuz; retrasă are întâietate față de expirată și de zonă', () => {
    const w = world()
    const { accreditation: a, person } = staffed(w)
    revokePerson(w.store, w.all, person.id, NOW)
    expect(scan(w, a.code)).toMatchObject({ ok: false, reason: 'REVOKED' })
    expect(scan(w, a.code, { zone: 'vip-vest' }, later(1000))).toMatchObject({ ok: false, reason: 'REVOKED' })
  })

  it('expirată și încă nevalabilă', () => {
    const w = world()
    const { accreditation: a } = staffed(w)
    expect(scan(w, a.code, {}, new Date(a.valid_until))).toMatchObject({ ok: false, reason: 'EXPIRED' })
    expect(scan(w, a.code, {}, new Date(NOW.getTime() - 60_000))).toMatchObject({ ok: false, reason: 'NOT_YET_VALID' })
  })

  it('deja înăuntru: a doua intrare e refuzată; după ieșire, intră din nou; ieșirea fără intrare e refuzată', () => {
    const w = world()
    const { accreditation: a } = staffed(w)
    expect(scan(w, a.code, { dir: 'out' })).toMatchObject({ ok: false, reason: 'NOT_INSIDE' })
    const first = scan(w, a.code)
    expect(first.ok).toBe(true)
    applyScan(w.store, first, NOW)
    expect(oameniState(w.store).accreditations![0].inside_since).toBe(NOW.toISOString())
    expect(scan(w, a.code, {}, later(1))).toMatchObject({ ok: false, reason: 'ALREADY_INSIDE' })
    const out = scan(w, a.code, { dir: 'out' }, later(2))
    expect(out.ok).toBe(true)
    applyScan(w.store, out, later(2))
    expect(oameniState(w.store).accreditations![0].inside_since).toBeNull()
    expect(scan(w, a.code, {}, later(3)).ok).toBe(true)
  })

  it('cod necunoscut, poartă necunoscută, zonă necunoscută, cod gol', () => {
    const w = world()
    const { accreditation: a } = staffed(w)
    expect(scan(w, 'ACR-NU-EXISTA-0000')).toMatchObject({ ok: false, kind: 'unknown', reason: 'UNKNOWN_CODE' })
    expect(scan(w, '   ')).toMatchObject({ ok: false, reason: 'UNKNOWN_CODE' })
    expect(scan(w, a.code, { gate: 'nu-exista' })).toMatchObject({ ok: false, reason: 'BAD_GATE' })
    expect(scan(w, a.code, { gate: w.own[0].work_point_id })).toMatchObject({ ok: false, reason: 'BAD_GATE' })
    expect(scan(w, a.code, { zone: 'zona-inventata' })).toMatchObject({ ok: false, reason: 'BAD_ZONE' })
  })

  it('un bilet de participant trece prin aceeași funcție, ca bilet', () => {
    const w = world()
    const barcode = barcodes(w)[0]
    expect(scan(w, barcode)).toMatchObject({ ok: true, kind: 'ticket', barcode })
  })

  it('validarea nu scrie nimic: același răspuns de două ori, starea neschimbată', () => {
    const w = world()
    const { accreditation: a } = staffed(w)
    const before = JSON.stringify(oameniState(w.store))
    const n = list(w.store, {}).length
    expect(scan(w, a.code)).toEqual(scan(w, a.code))
    expect(JSON.stringify(oameniState(w.store))).toBe(before)
    expect(list(w.store, {}).length).toBe(n)
  })

  it('aplicarea scrie în jurnal doar id-uri (acreditarea, poarta, zona, sensul), niciodată codul sau numele', () => {
    const w = world()
    const { accreditation: a } = staffed(w, 'Ana Popescu')
    applyScan(w.store, scan(w, a.code), NOW)
    applyScan(w.store, scan(w, a.code, { zone: 'vip-vest' }), NOW)
    const entry = list(w.store, { type: 'acreditari.entry' })
    const refused = list(w.store, { type: 'acreditari.refused' })
    expect(entry).toHaveLength(1)
    expect(entry[0].data).toMatchObject({ accreditation_id: a.id, gate: gateOf(w), zone: 'perimetru', dir: 'in' })
    expect(refused[0].data).toMatchObject({ accreditation_id: a.id, reason: 'ZONE_NOT_ALLOWED' })
    const all = JSON.stringify(list(w.store, {}))
    expect(all).not.toContain('Ana Popescu')
    expect(all).not.toContain(a.code)
  })
})
