import { describe, expect, it } from 'vitest'
import { cameraTargetFor, withinLimits } from '../../src/components/harta3d/camera'
import { FACING_YAW } from '../../src/components/harta3d/coords'
import { toScene } from '../../src/components/harta3d/adapter'
import { issuesAt } from '../../src/domain/control/issues'
import { scopeOf, ALL_SCOPE } from '../../src/domain/control/scope'
import { zoneView } from '../../src/domain/control/zone'
import { mapData } from '../../src/domain/structura/map-data'
import { ENTRANCES, fencesOf, inPolygon, workPointsIn, zonesOf } from '../../src/domain/structura/zones'
import { at, controlStore, setControl } from '../control/helpers'
import { genericStore } from '../integration/helpers'

const store = controlStore()
const zones = zonesOf(store)

describe('zonele terenului', () => {
  it('fiecare zonă are nume, tip și contur, iar perimetrul, sectoarele și zonele din fișă sunt acolo', () => {
    for (const z of zones) {
      expect(z.name, z.id).not.toBe('')
      expect(z.type, z.id).not.toBe('')
      expect(z.polygon.length, z.id).toBeGreaterThanOrEqual(4)
    }
    const names = zones.map((z) => z.name)
    for (const n of ['Drop-off', 'Perimetrul festivalului', 'Zona VIP vest', 'Hype Play', 'Amusement Park', 'Spital de campanie', 'Camping', 'Parcare mare', 'Parcare mică', 'Stația de autocare', 'Heliport', 'Food Corner centru', 'Food Corner nord']) expect(names, n).toContain(n)
    expect(zones.filter((z) => z.type === 'Sector')).toHaveLength(4)
    expect(new Set(zones.map((z) => z.id)).size).toBe(zones.length)
    // roads, railway, station, streets, beach and sea are not zones
    for (const z of zones) expect(['road', 'railway', 'station', 'beach', 'sea'].some((k) => z.id.includes(k))).toBe(false)
  })

  it('campingul și parcările sunt în afara perimetrului, sectoarele înăuntru, iar o poartă e în zona perimetrului', () => {
    const by = (n: string) => zones.find((z) => z.name === n)!
    expect(by('Camping').inside).toBe(false)
    expect(by('Parcare mare').inside).toBe(false)
    expect(by('Zona Beach, Please! Stage').inside).toBe(true)
    expect(inPolygon(2, 1, by('Perimetrul festivalului').polygon)).toBe(true)
    expect(workPointsIn(store, by('Perimetrul festivalului'))).toHaveLength(48)
  })

  it('gardul: perimetrul cu deschidere la cele două intrări, garduri ușoare în jurul zonelor și în spatele celor patru scene', () => {
    const fences = fencesOf(store)
    expect(fences.length).toBeGreaterThan(80)
    const main = fences.filter((f) => f.tone === 'main')
    for (const [x, z] of ENTRANCES) expect(main.some((f) => Math.hypot((f.x0 + f.x1) / 2 - x, (f.z0 + f.z1) / 2 - z) < 3), `${x},${z}`).toBe(false)
    expect(main.some((f) => Math.hypot((f.x0 + f.x1) / 2 - 50, (f.z0 + f.z1) / 2 - 0) < 3)).toBe(true)
    expect(fences.filter((f) => f.tone === 'light').length).toBeGreaterThan(40)
    expect(fencesOf(genericStore())).toEqual([])
  })
})

describe('faptele publice ale zonelor', () => {
  it('campingul, perimetrul, autobuzele și parcările au doar ce au anunțat organizatorii, fiecare cu sursă, fără capacități inventate', () => {
    const by = (n: string) => zones.find((z) => z.name === n)!
    const facts = (n: string) => by(n).public_facts
    expect(facts('Camping').map((f) => f.label)).toEqual(expect.arrayContaining(['Operator', 'Parcelă pentru cort propriu', 'Loc pentru campervan', 'Tipuri de cazare']))
    expect(facts('Camping').find((f) => f.label === 'Operator')?.value).toBe('LUN.R CAMP')
    expect(facts('Camping').find((f) => f.label === 'Capacitate')?.value).toBe('nepublicată')
    expect(facts('Perimetrul festivalului').map((f) => f.value)).toEqual(['aprox. 21 hectare', 'aprox. 150.000 (anunțat de organizatori)'])
    expect(facts('Stația de autocare').find((f) => f.label === 'Autobuze shuttle')?.value).toBe('peste 100 de autobuze')
    for (const n of ['Parcare mare', 'Parcare mică', 'Drop-off']) expect(facts(n).map((f) => f.label)).toEqual(['Ce spune ghidul', 'Capacitate'])
    expect(facts('Heliport')).toEqual([{ label: 'Capacitate', value: 'nepublicată', source: 'organizatorii nu au anunțat-o' }])
    expect(by('Drop-off')).toMatchObject({ type: 'Drop-off', inside: false })
    expect(facts('Drop-off').find((f) => f.label === 'Capacitate')?.value).toBe('nepublicată')
    for (const z of zones) for (const f of z.public_facts) expect(f.source, `${z.id} ${f.label}`).not.toBe('')
    expect(zoneView(controlStore(), 'zona:camping', at(21), ALL_SCOPE)?.public_facts).toHaveLength(6)
  })
})

describe('panoul unei zone', () => {
  const hot = controlStore()
  setControl(hot, { surges: [{ id: 's', sector_id: 'sector-1', started_at: at(22, 0).toISOString(), strength: 0.2 }] })
  const NOW = at(22, 14)

  it('un sector arată cine e de tură, problemele și cifrele simulate', () => {
    const v = zoneView(hot, 'sector-1', NOW, ALL_SCOPE)!
    expect(v.zone.type).toBe('Sector')
    expect(v.people.length).toBeGreaterThan(0)
    expect(v.issues.some((i) => i.key === 'sector_aglomerat:sector-1')).toBe(true)
    expect(v.live).toMatchObject({ capacity: expect.any(Number) })
  })

  it('o parcare nu are personal și nu primește cifre inventate', () => {
    const v = zoneView(hot, 'zona:parcare-mare', NOW, ALL_SCOPE)!
    expect(v.people).toEqual([])
    expect(v.issues).toEqual([])
    expect(v.live).toBeNull()
    expect(v.no_posts).toBe(true)
  })

  it('o sesiune cu domeniu nu vede oamenii și problemele altor departamente prin panoul zonei', () => {
    const all = zoneView(hot, 'sector-1', NOW, ALL_SCOPE)!
    const bars = zoneView(hot, 'sector-1', NOW, scopeOf(hot, 'F60')!)!
    expect(bars.people.every((p) => hot.posts.get(p.post_id)?.department_id === 'dep-60')).toBe(true)
    expect(bars.issues.every((i) => i.key.startsWith('stoc_scazut:'))).toBe(true) // only the stock issues of its own, never the crowd's
    const crowd = zoneView(hot, 'sector-1', NOW, scopeOf(hot, 'F47')!)!
    expect(crowd.people.length).toBeGreaterThan(0)
    expect(crowd.people.every((p) => hot.posts.get(p.post_id)?.department_id === 'dep-47')).toBe(true)
    expect(crowd.people.length).toBeLessThanOrEqual(all.people.length)
    expect(crowd.issues.map((i) => i.key)).toContain('sector_aglomerat:sector-1')
    const cleaning = zoneView(hot, 'sector-1', NOW, scopeOf(hot, 'F63')!)!
    expect(cleaning.issues).toEqual([])
    expect(cleaning.muted).toEqual(['Există o problemă aici. Se ocupă: Crowd management'])
    expect(cleaning.people.every((p) => hot.posts.get(p.post_id)?.department_id === 'dep-63')).toBe(true)
    expect(zoneView(hot, 'nu-exista', NOW, ALL_SCOPE)).toBeNull()
    void issuesAt
  })
})

describe('scena 3D pe dispunerea nouă', () => {
  const data = mapData(store, at(21))
  const model = toScene(data)

  it('cele două scene mari sunt „principale”, mărimile și fețele vin din dispunere', () => {
    const stage = (id: string) => model.points.find((p) => p.id === id)!
    expect([stage('scena-1').main, stage('scena-3').main, stage('scena-2').main]).toEqual([true, true, false])
    expect(stage('scena-4').size).toBe('acoperita')
    expect(stage('scena-1').yaw).toBeCloseTo(FACING_YAW.n)
    expect(stage('scena-2').yaw).toBeCloseTo(FACING_YAW.sw)
    expect(model.quadrants).toHaveLength(4)
    expect(model.decor.length).toBeGreaterThan(40)
    expect(model.zones.length).toBe(zones.length)
  })

  it('vederea de aproape a unei scene e din partea publicului, în limite', () => {
    for (const id of ['scena-1', 'scena-2', 'scena-3', 'scena-4']) {
      const p = model.points.find((x) => x.id === id)!
      const v = cameraTargetFor('scena', p.world, p.main, p.yaw)
      expect(withinLimits(v), id).toBe(true)
      // the camera stands on the side the front looks at
      const toCamera = [v.position[0] - p.world.x, v.position[2] - p.world.z]
      const front = [Math.sin(p.yaw), Math.cos(p.yaw)]
      expect(toCamera[0] * front[0] + toCamera[1] * front[1], id).toBeGreaterThan(0)
    }
  })
})
