import { describe, expect, it } from 'vitest'
import { boundsOf, inPolygon, placeIdsIn, zoneOfParam, zoneOfPlace, zoneParamOf } from '../../src/domain/structura/zone-geometry'
import { workPointsIn, zonesOf } from '../../src/domain/structura/zones'
import { mapData } from '../../src/domain/structura/map-data'
import { controlStore } from '../control/helpers'

const store = controlStore()
const data = mapData(store, new Date('2026-07-09T22:00:00Z'))

describe('geometria unei zone, în browser și pe server', () => {
  it('locurile dintr-o zonă sunt aceleași după harta din browser și după structura de pe server', () => {
    for (const zone of zonesOf(store)) {
      if (zone.id === 'zona:perimetru') continue
      const server = workPointsIn(store, zone).map((w) => w.id).sort()
      const browser = placeIdsIn(zone, data.work_points).sort()
      expect(browser).toEqual(server)
    }
  })

  it('un punct în afara conturului nu e în el, unul înăuntru da; marginile dau chenarul', () => {
    const square: [number, number][] = [[0, 0], [10, 0], [10, 10], [0, 10]]
    expect(inPolygon(5, 5, square)).toBe(true)
    expect(inPolygon(15, 5, square)).toBe(false)
    expect(boundsOf(square)).toEqual([0, 0, 10, 10])
  })

  it('parametrul din adresă și zona se potrivesc în ambele sensuri, iar perimetrul nu e zonă', () => {
    const zones = data.zones
    expect(zoneParamOf(zones.find((z) => z.id === 'zona:camping')!)).toBe('camping')
    expect(zoneOfParam(zones, 'camping')?.id).toBe('zona:camping')
    expect(zoneOfParam(zones, 'zona:camping')?.id).toBe('zona:camping')
    expect(zoneOfParam(zones, 'sector-2')?.name).toBe('Zona Nibiru Arena')
    expect(zoneOfParam(zones, 'perimetru')).toBeNull()
    expect(zoneOfParam(zones, null)).toBeNull()
  })

  it('un loc se deschide în cea mai mică zonă care îl conține, o poartă în niciuna', () => {
    expect(zoneOfPlace(data.zones, data.work_points, 'bar-7')?.id).toBe('sector-4')
    expect(zoneOfPlace(data.zones, data.work_points, 'scena-1')?.id).toBe('sector-1')
    expect(zoneOfPlace(data.zones, data.work_points, 'poarta-1')).toBeNull()
  })
})
