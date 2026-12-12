import { describe, expect, it } from 'vitest'
import { sceneKind, STAGE_COLORS, toScene } from '../../src/components/harta3d/adapter'
import { toWorld } from '../../src/components/harta3d/coords'
import { pointHref, overviewHref, postHref } from '../../src/components/harta3d/links'
import { mapData, type MapData } from '../../src/domain/structura/map-data'
import { genericStore as fullStore } from '../integration/helpers'

const NOON = new Date('2026-11-26T12:30:00Z')
const store = fullStore()
const data = mapData(store, NOON)

describe('toScene', () => {
  const scene = toScene(data)
  it('has one scene point per work point and one scene person per person on the ground', () => {
    expect(scene.points).toHaveLength(data.work_points.length)
    expect(scene.people).toHaveLength(data.people.length)
    expect(scene.people.every((p) => scene.points.some((w) => w.id === p.point_id))).toBe(true)
  })
  it('counts match: kinds of the ground, badges and people on duty', () => {
    const count = (kind: string) => scene.points.filter((p) => p.kind === kind).length
    expect([count('scena'), count('sector'), count('poarta'), count('bar'), count('stand'), count('bloc_sanitar'), count('magazin'), count('punct_info'), count('central')]).toEqual([6, 4, 4, 8, 10, 8, 3, 4, 1])
    for (const w of data.work_points) {
      const p = scene.points.find((x) => x.id === w.id)
      expect(p).toMatchObject({ signals: w.signals, tasks: w.tasks, total: w.total, on_duty: w.on_duty, label: w.display_name })
    }
  })
  it('puts every point where the map data says, through toWorld', () => {
    for (const w of data.work_points) expect(scene.points.find((p) => p.id === w.id)?.world).toEqual(toWorld(w.x, w.z))
  })
  it('follows a moved work point without any code change', () => {
    const moved: MapData = { ...data, work_points: data.work_points.map((w) => (w.id === 'bar-1' ? { ...w, x: 10, z: 90, display_name: 'Bar Nou' } : w)) }
    const p = toScene(moved).points.find((x) => x.id === 'bar-1')
    expect(p?.world).toEqual(toWorld(10, 90))
    expect(p?.label).toBe('Bar Nou')
  })
  it('makes Scenă 1 the main stage, and gives each stage its own colour', () => {
    const stages = scene.points.filter((p) => p.kind === 'scena')
    expect(stages.filter((s) => s.main).map((s) => s.name)).toEqual(['Scenă 1'])
    expect(new Set(stages.map((s) => s.color)).size).toBe(stages.length)
    expect(stages.every((s) => (STAGE_COLORS as readonly string[]).includes(s.color))).toBe(true)
  })
  it('no two people stand at the same spot', () => {
    const keys = new Set(scene.people.map((p) => `${p.world.x.toFixed(2)},${p.world.z.toFixed(2)}`))
    expect(keys.size).toBe(scene.people.length)
  })
  it('is stable: the same data gives the same scene', () => {
    expect(toScene(data)).toEqual(scene)
  })
  it('builds quadrants, paths, crowds (bigger for the main stage), queues, trees and garlands', () => {
    expect(scene.quadrants).toHaveLength(4)
    expect(scene.paths.length).toBeGreaterThanOrEqual(4)
    expect(scene.queues).toHaveLength(4 * 9)
    expect(scene.trees.length).toBeGreaterThan(20)
    expect(scene.garlands.length).toBeGreaterThan(0)
    const main = scene.points.find((p) => p.main)
    const near = (id: string) => scene.crowds.filter((d) => { const p = scene.points.find((x) => x.id === id); return !!p && Math.hypot(d.x - p.world.x, d.z - p.world.z) < 30 }).length
    expect(near(main?.id ?? '')).toBeGreaterThan(near('scena-4') / 2)
  })
  it('leaves the gates free of trees', () => {
    for (const g of scene.points.filter((p) => p.kind === 'poarta')) for (const t of scene.trees) expect(Math.hypot(t.x - g.world.x, t.z - g.world.z)).toBeGreaterThanOrEqual(11)
  })
  it('lights only the picked department and dims the places without its people', () => {
    const dep = data.departments[0]
    const picked = toScene(mapData(store, NOON, { department_id: dep.id }))
    expect(picked.lit_people).toBe(dep.on_ground)
    expect(picked.department_id).toBe(dep.id)
    const lit = new Set(picked.people.filter((p) => p.lit).map((p) => p.point_id))
    for (const p of picked.points) expect(p.dim).toBe(!lit.has(p.id))
    expect(scene.points.every((p) => !p.dim)).toBe(true)
  })
  it('does not crash on a kind it does not know, and draws it as a generic place', () => {
    const odd: MapData = { ...data, work_points: [...data.work_points, { ...data.work_points[0], id: 'x-1', name: 'Ceva 1', display_name: 'Ceva 1', kind: 'planetarium' as never, x: 30, z: 30 }] }
    const s = toScene(odd)
    expect(s.points.find((p) => p.id === 'x-1')?.kind).toBe('generic')
    expect(sceneKind('bar')).toBe('bar')
    expect(sceneKind('nimic')).toBe('generic')
  })
  it('copes with an empty ground', () => {
    const empty: MapData = { ...data, work_points: [], people: [], departments: [], by_work_point: [] }
    const s = toScene(empty)
    expect(s.points).toEqual([])
    expect(s.paths).toEqual([])
    expect(s.garlands).toEqual([])
  })
})

describe('links', () => {
  it('open the same places as the flat map', () => {
    expect(pointHref('scena-1', null)).toBe('/consola?punct=scena-1')
    expect(pointHref('scena-1', 'dep-3')).toBe('/consola?punct=scena-1&dep=dep-3')
    expect(overviewHref(null)).toBe('/consola')
    expect(overviewHref('dep-3')).toBe('/consola?dep=dep-3')
    expect(postHref('p 1')).toBe('/consola/post/p%201')
  })
})

describe('toScene cu o zonă deschisă', () => {
  it('locurile și oamenii din afara zonei sunt estompați, cei dinăuntru rămân aprinși', async () => {
    const { controlStore } = await import('../control/helpers')
    const { mapData } = await import('../../src/domain/structura/map-data')
    const { placeIdsIn } = await import('../../src/domain/structura/zone-geometry')
    const { toScene } = await import('../../src/components/harta3d/adapter')
    const data = mapData(controlStore(), new Date('2026-07-09T22:00:00Z'))
    const zone = data.zones.find((z) => z.id === 'sector-1')!
    const places = new Set(placeIdsIn(zone, data.work_points))
    const model = toScene(data, places)
    expect(model.zone_active).toBe(true)
    expect(model.points.filter((p) => !p.dim).every((p) => places.has(p.id))).toBe(true)
    expect(model.points.find((p) => p.id === 'scena-1')?.dim).toBe(false)
    expect(model.points.find((p) => p.id === 'scena-2')?.dim).toBe(true)
    const lit = model.people.filter((p) => p.lit)
    expect(lit.length).toBeGreaterThan(0)
    expect(lit.every((p) => places.has(p.point_id))).toBe(true)
    expect(toScene(data).zone_active).toBe(false)
  })
})
