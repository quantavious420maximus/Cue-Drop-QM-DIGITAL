import { describe, expect, it } from 'vitest'
import { nearbyPeople, partnerPlaces, partnersView } from '../../src/domain/bani/partners'
import { writeIngest } from '../../src/domain/ingest/config'
import { MIN_CELL } from '../../src/domain/locatie/population'
import { at, controlStore } from '../control/helpers'

const NOW = at(22, 14)

describe('parteneri: trafic din câmpul agregat, regula k≥20', () => {
  const store = controlStore()
  const v = partnersView(store, NOW)

  it('sunt locurile din teren (standuri și magazine), cu numele lor, fără sponsori inventați', () => {
    const ids = partnerPlaces(store).map((p) => p.id)
    expect(v.rows.map((r) => r.id)).toEqual(ids)
    expect(v.rows.every((r) => store.workPoints.get(r.id)?.display_name === r.name)).toBe(true)
    expect(v.rows.every((r) => r.kind === 'stand' || r.kind === 'magazin')).toBe(true)
    expect(v.source).toBe('simulator')
    expect(v.note).toMatch(/simulate/)
  })

  it('nicio cifră sub 20 de oameni nu se arată, nici în vreo oră, nici ca vârf', () => {
    for (const r of v.rows) {
      for (const n of [r.now, r.peak?.people ?? null, r.average, ...r.hours.map((h) => h.people)]) if (n !== null) expect(n).toBeGreaterThanOrEqual(MIN_CELL)
    }
    expect(v.rows.some((r) => r.now !== null)).toBe(true)
  })

  it('un loc lângă celule sub prag nu arată nimic', () => {
    const cells = [{ x: 10, z: 10, n: 19 }, { x: 14, z: 10, n: 5 }]
    expect(nearbyPeople(cells, { x: 10, z: 10 })).toBeNull()
    expect(nearbyPeople([{ x: 10, z: 10, n: 20 }], { x: 10, z: 10 })).toBe(20)
    expect(nearbyPeople([{ x: 90, z: 90, n: 500 }], { x: 10, z: 10 })).toBeNull()
  })

  it('vârful e maximul orelor și media nu depășește vârful', () => {
    for (const r of v.rows) if (r.peak && r.average !== null) expect(r.average).toBeLessThanOrEqual(r.peak.people)
  })
})

describe('parteneri în Live', () => {
  it('doar prezentul, fără istoric inventat', () => {
    const store = controlStore()
    writeIngest(store, { source: 'live' })
    const v = partnersView(store, NOW)
    expect(v.source).toBe('live')
    expect(v.samples).toBe(0)
    for (const r of v.rows) {
      expect(r.peak).toBeNull()
      expect(r.hours).toEqual([])
      if (r.now !== null) expect(r.now).toBeGreaterThanOrEqual(MIN_CELL)
    }
  })
})

describe('fără cifre care nu spun nimic', () => {
  it('nu există timp de stat pe partener: modelul de poziții îi refă pe toți la zece minute', () => {
    const v = partnersView(controlStore(), NOW)
    expect(v.rows.length).toBeGreaterThan(0)
    for (const r of v.rows) expect(Object.keys(r)).not.toContain('dwell_min')
    expect(v.note).not.toMatch(/timpul de stat/i)
  })
})
