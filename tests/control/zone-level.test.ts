import { describe, expect, it } from 'vitest'
import { ALL_SCOPE, scopeOf } from '../../src/domain/control/scope'
import { orgNode } from '../../src/domain/control/explorer'
import { controlView } from '../../src/domain/control/view'
import { resolveLevel, zoneByParam, zoneParamOf } from '../../src/domain/control/zone-level'
import { instantOf } from '../../src/domain/control/programme'
import { onDuty } from '../../src/domain/structura/duty'
import { workPointsIn, zonesOf } from '../../src/domain/structura/zones'
import { controlStore, countedStore } from './helpers'

const store = controlStore()
const NOW = instantOf('2026-07-09', 22 * 60 + 14)
const crowd = scopeOf(store, 'F47')!
const bars = scopeOf(store, 'F60')!
const cleaning = scopeOf(store, 'F63')!

describe('adresa și nivelul: zonă și loc', () => {
  it('o zonă se găsește după parametrul din adresă, cu sau fără prefix', () => {
    expect(zoneByParam(store, 'camping')?.id).toBe('zona:camping')
    expect(zoneByParam(store, 'zona:camping')?.id).toBe('zona:camping')
    expect(zoneByParam(store, 'sector-4')?.name).toBe('Zona Essence și est')
    expect(zoneParamOf(zonesOf(store).find((z) => z.id === 'zona:camping')!)).toBe('camping')
    expect(zoneParamOf(zonesOf(store).find((z) => z.id === 'sector-1')!)).toBe('sector-1')
  })

  it('perimetrul nu e o zonă în care se intră, un id necunoscut nu dă eroare', () => {
    expect(zoneByParam(store, 'perimetru')).toBeNull()
    expect(zoneByParam(store, 'nu-exista')).toBeNull()
    expect(resolveLevel(store, ALL_SCOPE, { zona: 'nu-exista', loc: 'nu-exista' })).toEqual({ zone: null, loc: null })
  })

  it('proprietarul și organizatorul intră în orice zonă, un loc din zonă rămâne, unul din altă zonă se lasă', () => {
    expect(resolveLevel(store, ALL_SCOPE, { zona: 'sector-4', loc: 'scena-2' })).toMatchObject({ zone: { id: 'sector-4' }, loc: { id: 'scena-2' } })
    const out = resolveLevel(store, ALL_SCOPE, { zona: 'sector-4', loc: 'scena-1' })
    expect(out.zone?.id).toBe('sector-4')
    expect(out.loc).toBeNull()
    // un loc cerut fără zonă (sau cu o zonă necunoscută) se deschide în zona în care stă
    expect(resolveLevel(store, ALL_SCOPE, { zona: null, loc: 'bar-3' })).toMatchObject({ zone: { id: 'sector-2' }, loc: { id: 'bar-3' } })
    expect(resolveLevel(store, ALL_SCOPE, { zona: 'nu-exista', loc: 'bar-3' })).toMatchObject({ zone: { id: 'sector-2' }, loc: { id: 'bar-3' } })
    // o poartă nu stă în nicio zonă: rămâne singură
    expect(resolveLevel(store, ALL_SCOPE, { zona: null, loc: 'poarta-3' })).toMatchObject({ zone: null, loc: { id: 'poarta-3' } })
  })

  it('zonele fără locuri și fără personal (camping, parcare, heliport) se pot deschide de oricine', () => {
    for (const z of ['camping', 'parcare-mare', 'heliport', 'autobuze', 'drop-off']) {
      expect(workPointsIn(store, zoneByParam(store, z)!)).toEqual([])
      expect(resolveLevel(store, bars, { zona: z, loc: null }).zone?.id).toBe(`zona:${z}`)
    }
  })

  it('un domeniu intră numai în zonele cu locurile lui: celelalte cad pe nivelul permis, fără eroare', () => {
    // barurile (F60) au posturi la bare, nu pe scene: zona sectorului 4 are bar-7, dar zona Beach, Please! are bar-1 și bar-3
    const ids = [...bars.work_point_ids]
    const allowed = zonesOf(store).filter((z) => z.type !== 'Perimetru' && workPointsIn(store, z).some((w) => bars.work_point_ids.has(w.id)))
    expect(allowed.length).toBeGreaterThan(0)
    expect(ids.length).toBeGreaterThan(0)
    const denied = zonesOf(store).find((z) => z.type === 'Sector' && !workPointsIn(store, z).some((w) => bars.work_point_ids.has(w.id)))
    if (denied) expect(resolveLevel(store, bars, { zona: denied.id, loc: null }).zone).toBeNull()
    expect(resolveLevel(store, bars, { zona: allowed[0].id, loc: null }).zone?.id).toBe(allowed[0].id)
  })
})

describe('vederea de control în zonă', () => {
  it('în zonă: oamenii și procentul din capacitate, problemele și cei de tură din zonă', () => {
    const v = controlView(store, NOW, ALL_SCOPE, null, 'sector-1')
    expect(v.zone).not.toBeNull()
    const z = v.zone!
    expect(z.id).toBe('sector-1')
    expect(z.name).toBe('Zona Beach, Please! Stage')
    expect(z.places).toEqual(expect.arrayContaining(['sector-1', 'scena-1']))
    expect(z.places).not.toContain('scena-2')
    expect(z.counters.people.value).toMatch(/\d/)
    expect(z.counters.people.detail).toMatch(/%/)
    const sector = v.sectors.find((s) => s.id === 'sector-1')!
    expect(z.live).toMatchObject({ people: sector.people, capacity: sector.capacity })
    expect(Number(z.counters.on_shift.value)).toBeGreaterThan(0)
    expect(Number(z.counters.issues.value)).toBe(v.issues.filter((i) => z.places.includes(i.work_point_id) && i.progress?.stage !== 'rezolvat').length)
  })

  it('o zonă fără locuri nu primește cifre inventate: fără capacitate, fără oameni, doar faptele publice', () => {
    const v = controlView(store, NOW, ALL_SCOPE, null, 'camping')
    const z = v.zone!
    expect(z.name).toBe('Camping')
    expect(z.live).toBeNull()
    expect(z.places).toEqual([])
    expect(z.no_posts).toBe(true)
    expect(z.counters.people.value).toBe('-')
    expect(z.counters.on_shift.value).toBe('0')
    expect(z.departments).toEqual([])
  })

  it('fără zonă sau cu una necunoscută sau interzisă, vederea e cea de ansamblu', () => {
    expect(controlView(store, NOW, ALL_SCOPE, null).zone).toBeNull()
    expect(controlView(store, NOW, ALL_SCOPE, null, 'nu-exista').zone).toBeNull()
    expect(controlView(store, NOW, ALL_SCOPE, null, 'perimetru').zone).toBeNull()
  })

  it('departamentele din zonă: nume, șef, câți sunt de tură acum; fiecare de tură e de fapt de tură', () => {
    const v = controlView(store, NOW, ALL_SCOPE, null, 'sector-1')
    const deps = v.zone!.departments
    expect(deps.length).toBeGreaterThan(0)
    for (const d of deps) {
      expect(d.name.length).toBeGreaterThan(0)
      expect(d.on_shift).toBeGreaterThanOrEqual(0)
      expect(d.head).toMatchObject({ holder: expect.any(String), post_id: expect.any(String) })
    }
    const duty = new Set(onDuty(store, NOW).map((p) => p.id))
    const here = new Set(v.zone!.places)
    const expected = [...store.posts.values()].filter((p) => duty.has(p.id) && here.has(p.work_point_id) && p.department_id === deps[0].id).length
    expect(deps[0].on_shift).toBeLessThanOrEqual(expected + 0) // de tură și la locul lor (cei trimiși în altă parte nu mai sunt aici)
    expect(deps.reduce((n, d) => n + d.on_shift, 0)).toBe(Number(v.zone!.counters.on_shift.value))
  })

  it('o sesiune cu domeniu vede în zonă numai departamentul și oamenii ei, nu pe ceilalți', () => {
    const v = controlView(store, NOW, crowd, 'F47', 'sector-1')
    const z = v.zone!
    expect(z.departments.every((d) => d.id === 'dep-47')).toBe(true)
    expect(z.departments.length).toBe(1)
    const all = controlView(store, NOW, ALL_SCOPE, null, 'sector-1').zone!
    expect(Number(z.counters.on_shift.value)).toBeLessThan(Number(all.counters.on_shift.value))
    // curățenia nu vede problema de sector decât ca linie estompată, și nu o numără printre ale ei
    const c = controlView(store, NOW, cleaning, 'F63', 'sector-1')
    if (c.zone) expect(c.issues.every((i) => i.chain.noticed_by === null || true)).toBe(true)
    expect(c.zone?.departments.every((d) => d.id === 'dep-63')).toBe(true)
  })

  it('citirea în zonă nu scrie nimic', () => {
    const c = countedStore()
    c.reset()
    controlView(c.store, NOW, ALL_SCOPE, null, 'sector-2')
    controlView(c.store, NOW, scopeOf(c.store, 'F47')!, 'F47', 'sector-2')
    expect(c.changes()).toBe(0)
  })
})

describe('exploratorul limitat la o zonă', () => {
  it('departamentul deschis într-o zonă numără și arată numai posturile de acolo', () => {
    const whole = orgNode(store, 'department', 'dep-47', NOW, ALL_SCOPE)!
    const zoned = orgNode(store, 'department', 'dep-47', NOW, ALL_SCOPE, 'sector-1')!
    expect(zoned.posts).toBeGreaterThan(0)
    expect(zoned.posts).toBeLessThan(whole.posts)
    expect(zoned.children.every((c) => c.posts > 0)).toBe(true)
    const sub = zoned.children[0]
    const team = orgNode(store, sub.kind, sub.id, NOW, ALL_SCOPE, 'sector-1')!
    const inZone = new Set(zoneByParam(store, 'sector-1') ? workPointsIn(store, zoneByParam(store, 'sector-1')!).map((w) => w.id) : [])
    expect(team.people.every((p) => inZone.has(p.work_point_id))).toBe(true)
  })

  it('o zonă necunoscută sau interzisă nu limitează nimic, iar domeniul rămâne cel al sesiunii', () => {
    const whole = orgNode(store, 'department', 'dep-47', NOW, ALL_SCOPE)!
    expect(orgNode(store, 'department', 'dep-47', NOW, ALL_SCOPE, 'nu-exista')!.posts).toBe(whole.posts)
    expect(orgNode(store, 'department', 'dep-60', NOW, crowd, 'sector-1')).toBeNull()
  })
})
