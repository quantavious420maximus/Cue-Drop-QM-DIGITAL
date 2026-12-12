import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { GroundMap } from '../../src/components/harta/ground-map'
import { ParticipantMap } from '../../src/components/locatie/participant-map'
import { aggregate } from '../../src/domain/locatie/cells'
import { insidePerimeter, perimeterZones } from '../../src/domain/locatie/perimeter'
import { participantGround } from '../../src/domain/locatie/participant'
import { CELL, MIN_CELL, populationAt } from '../../src/domain/locatie/population'
import { mapData } from '../../src/domain/structura/map-data'
import { heatRgb } from '../../src/lib/heat-color'
import { at, controlStore } from '../control/helpers'

const store = controlStore()
const when = at(22, 0)
const data = mapData(store, when)
const cells = aggregate(populationAt(store, when)).cells

describe('heatmap pe harta plată', () => {
  const draw = (locationHeat: object | null) => renderToStaticMarkup(createElement(GroundMap, { data, selected: null, hrefFor: (id: string) => id, personHref: (id: string) => id, locationHeat } as never))

  it('desenează câte un pătrat pe celulă, doar pentru celulele afișabile, și nimic când stratul e oprit', () => {
    expect(cells.length).toBeGreaterThan(20)
    const on = draw({ cells, cell: CELL })
    expect(on).toContain('data-testid="location-heat"')
    expect((on.match(/data-cell=/g) ?? []).length).toBe(cells.length)
    for (const m of on.matchAll(/data-cell="(\d+)"/g)) expect(Number(m[1])).toBeGreaterThanOrEqual(MIN_CELL)
    expect(draw(null)).not.toContain('location-heat')
    expect(draw({ cells: [], cell: CELL })).not.toContain('location-heat')
  })

  it('niciun pătrat nu are centrul dincolo de gard', () => {
    const zones = perimeterZones(store)
    for (const c of cells) expect(insidePerimeter(zones, c.x, c.z)).toBe(true)
  })
})

describe('harta participantului', () => {
  it('desenează perimetrul, poziția mea și prietenii, fără nimic despre personal', () => {
    const ground = participantGround(store)
    const html = renderToStaticMarkup(createElement(ParticipantMap, { ground, me: { x: 50, z: 50 }, friends: [{ label: 'Ana (simulat)', simulated: true, x: 40, z: 40 }], heat: cells, cell: CELL, label: 'Harta mea' }))
    expect(html).toContain('data-testid="me-dot"')
    expect(html).toContain('Ana (simulat)')
    expect(html).toContain('Beach, Please! Stage')
    expect(html).not.toMatch(/post|holder|departament/i)
    expect(ground.zones.map((z) => z.id)).toEqual(expect.arrayContaining(['zona:perimetru', 'zona:camping', 'zona:parcare-mare', 'zona:parcare-mica', 'zona:autobuze', 'zona:drop-off']))
  })

  it('culoarea merge de la violet la galben', () => {
    expect(heatRgb(0)).toEqual([64, 92, 255])
    expect(heatRgb(1)).toEqual([255, 214, 0])
    expect(heatRgb(2)).toEqual([255, 214, 0])
  })
})
