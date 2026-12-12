import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { GroundMap, wholeViewBox, zoneViewBox } from '../../src/components/harta/ground-map'
import { stageLine } from '../../src/domain/control/programme-shared'
import { mapData } from '../../src/domain/structura/map-data'
import { placeIdsIn } from '../../src/domain/structura/zone-geometry'
import { controlStore } from '../control/helpers'

const store = controlStore()
const data = mapData(store, new Date('2026-07-09T22:00:00Z'))
const hrefFor = (id: string) => `/control?loc=${id}`
const personHref = (id: string) => `/control?post=${id}`

describe('harta plată, aceleași trei niveluri', () => {
  const zone = data.zones.find((z) => z.id === 'sector-4')!
  const places = new Set(placeIdsIn(zone, data.work_points))
  const draw = (extra: object) => renderToStaticMarkup(createElement(GroundMap, { data, selected: null, hrefFor, personHref, ...extra }))

  it('în zonă: viewBox-ul încadrează zona la 85% și tot ce e în afara ei e estompat', () => {
    const [x, y, w, h] = zoneViewBox(zone.polygon, data.layout).split(' ').map(Number)
    // zona Essence: 24 pe 50 de unități; la 85% din înălțime foaia are cam 59 de unități
    expect(h).toBeGreaterThan(50 / 0.9)
    expect(h).toBeLessThan(50 / 0.8)
    expect(x + w / 2).toBeCloseTo(84, 0)
    expect(y + h / 2).toBeCloseTo(33, 0)
    const whole = wholeViewBox(data.layout).split(' ').map(Number)
    expect(w / h).toBeCloseTo(whole[2] / whole[3], 1)

    const html = draw({ zone: { id: zone.id, places }, viewBox: zoneViewBox(zone.polygon, data.layout) })
    expect(html).toContain(`data-zone="${zone.id}"`)
    // locurile din zonă sunt luminate, celelalte estompate; oamenii de afară sunt stinși
    expect(html).toMatch(/data-work-point="scena-2" data-in-zone="1"/)
    expect(html).toMatch(/data-work-point="scena-1" data-in-zone="0"/)
    expect(html).toContain('url(#zone-dim)')
  })

  it('un clic pe o zonă sau pe un loc nu urmează legătura: pagina decide', () => {
    const html = draw({ onOpenZone: () => undefined, onOpenPlace: () => undefined })
    expect(html).toContain('data-zone-shape="zona:camping"')
    expect(html).not.toContain('data-zone-shape="zona:perimetru"')
  })

  it('numele scenei poartă actul de acum sau cel care urmează', () => {
    const html = draw({ stageLines: { 'scena-1': 'acum: Alex Velea', 'scena-4': 'program nepublicat' } })
    expect(html).toContain('acum: Alex Velea')
    expect(html).toContain('program nepublicat')
  })

  it('textul de sub nume: ce cântă, ce urmează, de ce nu cântă nimeni', () => {
    const act = { id: 'a', artist: 'Future', start: '01:20', end: '02:50', start_min: 1520, end_min: 1610, endEstimated: true as const }
    expect(stageLine({ published: true, now: act, next: null, sets_today: 5 })).toBe('acum: Future')
    expect(stageLine({ published: true, now: null, next: act, sets_today: 5 })).toBe('urmează 01:20 · Future')
    expect(stageLine({ published: false, now: null, next: null, sets_today: 0 })).toBe('program nepublicat')
    expect(stageLine({ published: true, now: null, next: null, sets_today: 0 })).toBe('fără program azi')
    expect(stageLine({ published: true, now: null, next: null, sets_today: 9 })).toBe('program încheiat azi')
  })
})

describe('harta plată cu panouri pe ambele laturi', () => {
  const zone = data.zones.find((z) => z.id === 'sector-4')!
  const xs = zone.polygon.map((p) => p[0])
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2
  const place = (box: string) => {
    const [x, , w] = box.split(' ').map(Number)
    return (cx - x) / w
  }
  it('zona stă în mijlocul părții libere dintre panoul din stânga și cel din dreapta', () => {
    // fără panouri: la mijlocul foii
    expect(place(zoneViewBox(zone.polygon, data.layout))).toBeCloseTo(0.5, 2)
    // stânga acoperă 30%: partea liberă e 30%..100%, mijlocul ei la 65%
    expect(place(zoneViewBox(zone.polygon, data.layout, 0.85, 0.7))).toBeCloseTo(0.65, 2)
    // și dreapta 25%: partea liberă e 30%..75%, mijlocul ei la 52,5%
    expect(place(zoneViewBox(zone.polygon, data.layout, 0.85, 0.7, 0.25))).toBeCloseTo(0.525, 2)
    // doar dreapta: mijlocul liber e la 37,5%
    expect(place(zoneViewBox(zone.polygon, data.layout, 0.85, 1, 0.25))).toBeCloseTo(0.375, 2)
  })
  it('zona încape în partea liberă: foaia crește când un panou acoperă dreapta', () => {
    const widthOf = (box: string) => Number(box.split(' ')[2])
    expect(widthOf(zoneViewBox(zone.polygon, data.layout, 0.85, 1, 0.3))).toBeGreaterThanOrEqual(widthOf(zoneViewBox(zone.polygon, data.layout)))
  })
})
