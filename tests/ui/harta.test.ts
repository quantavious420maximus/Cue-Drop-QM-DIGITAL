import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { GroundMap, ringPositions, shortLabel } from '../../src/components/harta/ground-map'
import { MapControls } from '../../src/components/harta/map-controls'
import { WorkPointPanel } from '../../src/components/harta/point-panel'
import { reportFromArtist } from '../../src/domain/incident/report'
import { departmentHue, departmentLine, inPlace } from '../../src/domain/structura/labels'
import { mapData } from '../../src/domain/structura/map-data'
import { workPointView } from '../../src/domain/structura/workpoint-view'
import { genericStore as fullStore, NOW } from '../integration/helpers'

const NOON = new Date('2026-11-26T12:30:00Z')
const hrefFor = (id: string) => `/consola?punct=${id}`
const personHref = (id: string) => `/consola/post/${id}`

const draw = (s: ReturnType<typeof fullStore>, department?: string, selected: string | null = null) =>
  renderToStaticMarkup(createElement(GroundMap, { data: mapData(s, NOON, { department_id: department }), selected, hrefFor, personHref }))

describe('harta de sus a terenului', () => {
  it('desenează cele 48 de puncte de lucru ca forme cu numele lor, fără nicio imagine', () => {
    const html = draw(fullStore())
    expect(html.match(/data-work-point="/g)).toHaveLength(48)
    expect(html).not.toMatch(/<image|<img|\.webp|\.png|\.jpg/)
    for (const name of ['Scenă 1', 'Scenă 6', 'Sector 4', 'Poartă 4', 'Comandă']) expect(html).toContain(`>${name}<`)
    for (const id of ['scena-1', 'sector-3', 'poarta-2', 'bar-8', 'stand-10', 'bloc-sanitar-8', 'magazin-3', 'punct-info-4', 'central']) expect(html).toContain(`href="/consola?punct=${id}"`)
    expect(html).toContain('aria-label="Harta de sus a terenului festivalului"')
  })

  it('sectoarele sunt patru cadrane moi, fiecare în sfertul din jurul punctului lui', () => {
    const html = draw(fullStore())
    expect(html.match(/data-quadrant="/g)).toHaveLength(4)
    expect(html).toMatch(/data-quadrant="sector-1" x="0" y="0" width="50" height="50"/)
    expect(html).toMatch(/data-quadrant="sector-4" x="50" y="50" width="50" height="50"/)
  })

  it('oamenii de tură sunt puncte colorate care duc la post; nimeni de la Central', () => {
    const s = fullStore()
    const data = mapData(s, NOON)
    const html = draw(s)
    expect(html.match(/data-person="/g)).toHaveLength(data.people.length)
    expect(html).toContain(`href="/consola/post/${data.people[0].post_id}"`)
    expect(data.people.length).toBeGreaterThan(100)
    // no post of the command building is drawn as a person
    const central = [...s.posts.values()].filter((p) => p.work_point_id === 'central')
    expect(central.some((p) => html.includes(`data-person="${p.id}"`))).toBe(false)
  })

  it('cu un departament ales, doar oamenii lui sunt aprinși, ceilalți sunt estompați', () => {
    const s = fullStore()
    const html = draw(s, 'dep-63')
    const lit = html.match(/data-lit="1"/g)?.length ?? 0
    const dim = html.match(/data-lit="0"/g)?.length ?? 0
    expect(lit).toBeGreaterThan(0)
    expect(dim).toBeGreaterThan(lit)
    expect(lit).toBe(mapData(s, NOON, { department_id: 'dep-63' }).people.filter((p) => p.lit).length)
    expect(html).toContain(`hsl(${departmentHue('63')} 75% 62%)`)
  })

  it('o insignă apare când un punct are ceva de rezolvat și punctul ales are inel', () => {
    const s = fullStore()
    const before = mapData(s, NOW).work_points.find((w) => w.id === 'scena-1')!.total
    expect(draw(s)).toContain(`data-badge="${before}"`) // the open tasks of the programme are already a badge
    expect(draw(s)).not.toContain('stroke-dasharray')
    reportFromArtist(s, { act: 'trupa-nisipul-canta', kind: 'anulare', reason: 'tehnic' }, NOW)
    const html = renderToStaticMarkup(createElement(GroundMap, { data: mapData(s, NOW), selected: 'scena-1', hrefFor, personHref }))
    expect(html).toContain(`data-badge="${before + 1}"`)
    expect(html).toContain('stroke-dasharray')
  })

  it('numele afișat nou apare pe hartă', () => {
    const s = fullStore()
    s.workPoints.set('scena-1', { ...s.workPoints.get('scena-1')!, display_name: 'Scena Mare' })
    expect(draw(s)).toContain('>Scena Mare<')
  })

  it('componenta se hrănește numai din datele hărții, nu din stocare', () => {
    const src = readFileSync('src/components/harta/ground-map.tsx', 'utf8')
    expect(src).not.toMatch(/from '[./]+\/(twin|store|domain\/store)'/)
    expect(src).not.toContain('Store')
    expect(src).toContain("import type { MapData")
    for (const file of ['src/components/harta/map-controls.tsx']) expect(readFileSync(file, 'utf8')).not.toContain('Store')
  })

  it('etichetele scurte și locurile în cerc sunt stabile', () => {
    expect(shortLabel({ kind: 'bar', name: 'Bar 3', display_name: 'Bar 3' })).toBe('B3')
    expect(shortLabel({ kind: 'bloc_sanitar', name: 'Bloc sanitar 8', display_name: 'Bloc sanitar 8' })).toBe('WC8')
    expect(shortLabel({ kind: 'scena', name: 'Scenă 2', display_name: 'Scena de lângă lac' })).toBe('Scena de lângă lac')
    const a = ringPositions(20, 50, 50, 5)
    expect(a).toEqual(ringPositions(20, 50, 50, 5))
    expect(new Set(a.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`)).size).toBe(20)
    expect(ringPositions(0, 1, 1, 1)).toEqual([])
  })
})

describe('selectorul de departament și rândul din lateral', () => {
  it('„Curățenie: X în Sectorul 1, Y în Sectorul 3”, cu articol', () => {
    const s = fullStore()
    const line = departmentLine(mapData(s, NOON, { department_id: 'dep-63' }))
    expect(line).toMatch(/^Curățenie: \d+ în Sectorul 1, \d+ în Sectorul 2, \d+ în Sectorul 3, \d+ în Sectorul 4\.$/)
    expect(departmentLine(mapData(s, NOON))).toBeNull()
    expect(departmentLine(mapData(s, NOON, { department_id: 'dep-01' }))).toBe('Direcție generală: nimeni pe teren acum.')
  })

  it('articolul hotărât după fel, iar un nume ales de organizator rămâne cum e', () => {
    expect(inPlace('Sector 1', 'sector')).toBe('Sectorul 1')
    expect(inPlace('Scenă 2', 'scena')).toBe('Scena 2')
    expect(inPlace('Poartă 4', 'poarta')).toBe('Poarta 4')
    expect(inPlace('Bloc sanitar 3', 'bloc_sanitar')).toBe('Blocul sanitar 3')
    expect(inPlace('Punct info 1', 'punct_info')).toBe('Punctul info 1')
    expect(inPlace('Scena de lângă lac', 'scena')).toBe('Scena de lângă lac')
    expect(inPlace('Central', 'central')).toBe('Central')
  })

  it('selectorul listează departamentele cu oameni pe teren, alege-l pe cel curent și arată rândul', () => {
    const s = fullStore()
    const data = mapData(s, NOON, { department_id: 'dep-63' })
    const html = renderToStaticMarkup(createElement(MapControls, { data, selected: 'sector-1' }))
    expect(html).toContain('<option value="dep-63" selected="">63 · Curățenie')
    expect(html).toContain('name="punct" value="sector-1"')
    expect(html).toContain('Curățenie: ')
    expect(html).toContain('Date de test')
    expect(html).not.toContain('value="dep-49"') // medical: nobody on the ground
  })
})

const panelOf = (s: ReturnType<typeof fullStore>, id: string, now = NOON) => {
  const view = workPointView(s, id, now)
  if (!view) throw new Error(id)
  return renderToStaticMarkup(createElement(WorkPointPanel, { view, closeHref: '/consola', pageHref: `/consola/punct/${id}` }))
}

describe('panoul unui punct de lucru', () => {
  it('are secțiunile în ordinea cerută', () => {
    const html = panelOf(fullStore(), 'scena-1')
    const titles = ['Ce se întâmplă acum', 'De tură acum', 'Posturile punctului (39)', 'Decizii luate aici', 'Sarcini deschise', 'Transport', 'Contracte', 'Ultimele evenimente']
    // every section is named: as a heading when it has something to show, in the one quiet line when it has nothing
    expect(titles.every((t) => html.includes(t)), JSON.stringify(titles.filter((t) => !html.includes(t)))).toBe(true)
    // the headings that are drawn keep the order asked for, after the name of the place
    const order = [html.indexOf('Scenă 1'), ...titles.map((t) => html.indexOf(`>${t}</h3>`)).filter((i) => i >= 0)]
    expect(order.length).toBeGreaterThanOrEqual(4)
    expect([...order].sort((a, b) => a - b)).toEqual(order)
    // a section with nothing in it has no heading and no „nimic” line of its own
    expect(html).not.toContain('Nicio sarcină deschisă.')
    expect(html).toContain('Date de test')
    expect(html).toContain('href="/consola/punct/scena-1"')
    expect(html).toContain('Deschide pagina punctului')
  })

  it('o scenă arată actul următor, iar numele postului duce la post', () => {
    const s = fullStore()
    expect(panelOf(s, 'scena-1', new Date('2027-07-07T10:00:00Z'))).toContain('Formația Ceasul Verde')
    const html = panelOf(s, 'scena-1')
    expect(html).toMatch(/href="\/consola\/post\/[^"]+"/)
    expect(html).toContain('href="/consola/departament/dep-29"')
  })

  it('clădirea de comandă își listează posturile și nu are „De tură acum”', () => {
    const html = panelOf(fullStore(), 'central')
    expect(html).toContain('Posturile clădirii de comandă (530)')
    expect(html).not.toContain('De tură acum')
    expect(html).toContain('href="/consola/post/DG"')
    expect(html).toContain('Director general')
  })

  it('un semnal al punctului apare în „Ce se întâmplă acum”', () => {
    const s = fullStore()
    reportFromArtist(s, { act: 'trupa-nisipul-canta', kind: 'anulare', reason: 'tehnic' }, NOW)
    const html = panelOf(s, 'scena-1', NOW)
    expect(html).toContain('nu mai poate ajunge')
    expect(html).toContain('Urgent')
  })
})
