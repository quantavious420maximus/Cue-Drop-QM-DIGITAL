import { describe, expect, it } from 'vitest'
import { createSeededStore, seedEverything } from '../../src/domain/demo-data'
import { applyLayout, BEACH_DECOR, currentLayout, DEFAULT_LAYOUT, LAYOUT_KEY, LAYOUT_SEED_KEY, LAYOUTS } from '../../src/domain/structura/layouts'
import { moveWorkPoint, renameWorkPoint } from '../../src/domain/structura/edit'
import { seedStructura } from '../../src/domain/structura/seed'
import { createMemoryStore } from '../../src/domain/store'
import { fullStore, genericStore, NOW } from '../integration/helpers'

const NAMES: Record<string, string> = {
  'scena-1': 'Beach, Please! Stage', 'scena-2': 'Essence Stage', 'scena-3': 'Nibiru Arena', 'scena-4': 'The Fool Stand-up Comedy', 'scena-5': 'Eclipse Music Spot', 'scena-6': 'The Bus',
  'poarta-1': 'Intrarea de nord-vest', 'poarta-2': 'Fast Lane nord-vest', 'poarta-3': 'Intrarea de sud-est', 'poarta-4': 'Fast Lane sud-est',
  'bar-8': 'Coffee / Bar', 'stand-1': 'Food Corner 1', 'stand-10': 'Food Corner 10', 'magazin-1': 'Fashion Street 1', 'magazin-3': 'Nibiru Merch Store',
  'bar-1': 'Bar VIP', 'punct-info-1': 'Info', 'punct-info-2': 'Check-in și bilete', 'punct-info-3': 'Info sud', 'punct-info-4': 'Info est',
  'sector-1': 'Zona Beach, Please! Stage', 'sector-2': 'Zona Nibiru Arena', 'sector-3': 'Centru și Food Corner', 'sector-4': 'Zona Essence și est', central: 'Comandă',
}

describe('dispunerea Beach, Please! 2026', () => {
  const s = fullStore()
  const points = [...s.workPoints.values()]

  it('e cea de pornire și păstrează exact 48 de puncte și 959 de posturi', () => {
    expect(DEFAULT_LAYOUT).toBe('beach-please-2026')
    expect(currentLayout(s)).toBe('beach-please-2026')
    expect(points).toHaveLength(48)
    expect(s.posts.size).toBe(959)
  })

  it('numele afișate sunt cele din hartă', () => {
    for (const [id, name] of Object.entries(NAMES)) expect(s.workPoints.get(id)?.display_name, id).toBe(name)
    expect(s.workPoints.get('bar-2')?.display_name).toBe('Bar 2')
    expect(s.workPoints.get('stand-6')?.display_name).toBe('Food Corner 6')
  })

  it('fiecare poziție e în pătratul de la 0 la 100, iar două puncte nu stau la mai puțin de 2 unități', () => {
    for (const p of points) {
      expect(p.x, p.id).toBeGreaterThanOrEqual(0)
      expect(p.x, p.id).toBeLessThanOrEqual(100)
      expect(p.z, p.id).toBeGreaterThanOrEqual(0)
      expect(p.z, p.id).toBeLessThanOrEqual(100)
    }
    for (let i = 0; i < points.length; i++) for (let j = i + 1; j < points.length; j++) expect(Math.hypot(points[i].x - points[j].x, points[i].z - points[j].z), `${points[i].id} ${points[j].id}`).toBeGreaterThanOrEqual(2)
  })

  it('fiecare sector are zona lui, cu centrul înăuntru și cel puțin o scenă sau zona de mâncare', () => {
    const sectors = points.filter((p) => p.kind === 'sector')
    expect(sectors).toHaveLength(4)
    for (const sec of sectors) {
      const r = sec.rect!
      expect(r, sec.id).toBeDefined()
      expect(sec.x).toBeGreaterThanOrEqual(r.x0)
      expect(sec.x).toBeLessThanOrEqual(r.x1)
      expect(sec.z).toBeGreaterThanOrEqual(r.z0)
      expect(sec.z).toBeLessThanOrEqual(r.z1)
      const inside = points.filter((p) => p.kind !== 'sector' && p.x >= r.x0 && p.x <= r.x1 && p.z >= r.z0 && p.z <= r.z1)
      expect(inside.some((p) => p.kind === 'scena' || p.kind === 'stand'), sec.id).toBe(true)
    }
  })

  it('scenele au mărimi și fețe: două mari, una medie, una acoperită, două platforme', () => {
    const size = (id: string) => s.workPoints.get(id)?.size
    expect([size('scena-1'), size('scena-3')]).toEqual(['mare', 'mare'])
    expect(size('scena-2')).toBe('medie')
    expect(size('scena-4')).toBe('acoperita')
    expect([size('scena-5'), size('scena-6')]).toEqual(['platforma', 'platforma'])
    expect(s.workPoints.get('scena-1')?.facing).toBe('n')
    expect(s.workPoints.get('scena-3')?.facing).toBe('n')
  })

  it('programul poartă numele noi ale scenelor', () => {
    const stages = new Set([...s.slots.values()].map((x) => x.stage))
    expect(stages).toEqual(new Set(['Beach, Please! Stage', 'Essence Stage', 'Nibiru Arena', 'The Fool Stand-up Comedy']))
  })

  it('scenele și porțile sunt unde le pune fișa de teren', () => {
    const at = (id: string) => [s.workPoints.get(id)?.x, s.workPoints.get(id)?.z]
    expect(at('scena-1')).toEqual([24, 79])
    expect(at('scena-2')).toEqual([88, 18])
    expect(at('scena-3')).toEqual([55, 81])
    expect(at('scena-4')).toEqual([74, 60])
    expect(at('scena-5')).toEqual([59, 33])
    expect(at('scena-6')).toEqual([30, 40])
    expect(at('poarta-1')).toEqual([2, 1])
    expect(at('poarta-2')).toEqual([7, 5])
    expect(at('poarta-3')).toEqual([96, 93])
    expect(at('poarta-4')).toEqual([91, 90])
    expect(s.workPoints.get('scena-2')?.facing).toBe('sw')
  })

  it('fiecare loc din structură are coordonate în dispunere', () => {
    const preset = LAYOUTS['beach-please-2026'].points!
    for (const p of points) expect(preset[p.name], p.name).toMatchObject({ x: expect.any(Number), z: expect.any(Number) })
    expect(Object.keys(preset)).toHaveLength(48)
  })

  it('decorul nu are puncte de lucru: marea la est, calea ferată la vest, campingul la nord, drumurile, parcările, heliportul', () => {
    const byId = new Map(BEACH_DECOR.map((d) => [d.id, d]))
    const kinds = new Set(BEACH_DECOR.map((d) => d.kind))
    for (const k of ['sea', 'beach', 'boat', 'road', 'railway', 'station', 'crossing', 'parking', 'heliport', 'bus_stop', 'camping', 'alley', 'roundabout', 'tent', 'booth', 'amusement', 'hype', 'ferris', 'tower', 'dome', 'court', 'hospital', 'vip', 'shop', 'medical', 'topup', 'atm', 'cable', 'town'] as const) expect(kinds.has(k), k).toBe(true)
    expect(byId.get('sea')!.x).toBeGreaterThan(104)
    expect(byId.get('gara')!.label).toBe('Gara Costinești')
    expect(byId.get('camping')!.z).toBeLessThan(0)
    expect(byId.get('ferris')).toMatchObject({ x: 26, z: 32 })
    expect(byId.get('lidl-tower')).toMatchObject({ x: 45, z: 52 })
    expect(byId.get('cablu-turn')!.path).toEqual([[45, 52], [34, 37]])
    expect(byId.get('heliport')).toMatchObject({ x: -38, z: -4 })
    expect(BEACH_DECOR.filter((d) => d.kind === 'topup')).toHaveLength(5)
    expect(BEACH_DECOR.filter((d) => d.kind === 'roundabout')).toHaveLength(4)
    expect(byId.get('parcare-mare')).toMatchObject({ rows: 3 })
    expect(byId.get('dn39')!.path![0][0]).toBeLessThan(-72)
    // nothing of the decor is a work point: no id of it is one
    for (const d of BEACH_DECOR) expect(s.workPoints.has(d.id), d.id).toBe(false)
    expect(LAYOUTS.generic.points).toBeNull()
  })

  it('o stocare de pe dispunerea generică primește dispunerea nouă la seed, o singură dată', () => {
    const old = genericStore()
    old.counters.delete(LAYOUT_SEED_KEY)
    old.counters.delete(LAYOUT_KEY)
    expect(old.workPoints.get('scena-1')?.display_name).toBe('Scenă 1')
    seedStructura(old, NOW)
    expect(old.workPoints.get('scena-1')).toMatchObject({ x: 24, z: 79, display_name: 'Beach, Please! Stage' })
    expect([...old.slots.values()].some((x) => x.stage === 'Scenă 1')).toBe(false)
    // an organiser drags a point afterwards: a new run of the seed leaves it where it is
    moveWorkPoint(old, 'bar-1', 10, 10, 'test', NOW)
    seedStructura(old, NOW)
    expect(old.workPoints.get('bar-1')).toMatchObject({ x: 10, z: 10 })
  })

  it('mutarea și redenumirea merg mai departe, iar generic se poate alege înapoi', () => {
    const t = fullStore()
    expect(moveWorkPoint(t, 'scena-1', 30, 70, 'test', NOW).ok).toBe(true)
    expect(renameWorkPoint(t, 'scena-1', 'Scena mare', 'test', NOW).ok).toBe(true)
    expect([...t.slots.values()].filter((x) => x.work_point_id === 'scena-1').every((x) => x.stage === 'Scena mare')).toBe(true)
    expect(applyLayout(t, 'generic', NOW)).toMatchObject({ ok: true })
    expect(t.workPoints.get('scena-1')).toMatchObject({ x: 50, z: 12, display_name: 'Scenă 1' })
    expect(currentLayout(t)).toBe('generic')
    expect(applyLayout(t, 'generic', NOW)).toMatchObject({ ok: true, value: { changed: 0 } })
    expect(applyLayout(t, 'nu-exista', NOW)).toMatchObject({ ok: false })
    applyLayout(t, 'beach-please-2026', NOW)
    expect(t.workPoints.get('scena-1')?.display_name).toBe('Beach, Please! Stage')
  })

  it('o stocare nouă se seamănă direct pe dispunerea de pornire', () => {
    const fresh = createSeededStore(createMemoryStore(), NOW)
    seedEverything(fresh, NOW)
    expect(fresh.counters.get(LAYOUT_SEED_KEY)).toBe(2)
    expect(fresh.workPoints.get('central')).toMatchObject({ x: 18, z: 8, display_name: 'Comandă' })
  })
})
