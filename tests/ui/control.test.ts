import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { GroundMap } from '../../src/components/harta/ground-map'
import { IssueCardView } from '../../src/components/control/issue-card'
import { OrgExplorer } from '../../src/components/control/org-explorer'
import { ALL_SCOPE } from '../../src/domain/control/scope'
import { controlView } from '../../src/domain/control/view'
import { mapData } from '../../src/domain/structura/map-data'
import { parseControl } from '../../src/lib/control-client'
import { at, controlStore, setControl } from '../control/helpers'

const store = controlStore()
setControl(store, { surges: [{ id: 's', sector_id: 'sector-1', started_at: at(23, 30).toISOString(), strength: 0.6 }] })
const NOW = at(23, 45)
const view = controlView(store, NOW, ALL_SCOPE, null)
const card = view.issues.find((i) => i.key === 'sector_aglomerat:sector-1')!
const noop = async () => null

describe('ecranul Event Control', () => {
  it('cardul: titlu, loc, de când, lanțul ca flux și acțiunile numai când e cazul', () => {
    const html = renderToStaticMarkup(createElement(IssueCardView, { card, at: view.at, selected: false, leaving: false, onSelect: () => undefined, onAct: noop }))
    expect(html).toContain(card.headline)
    expect(html).toContain('Zona Beach, Please! Stage')
    for (const w of ['A observat', 'Răspunde', 'Se coordonează cu', 'Hotărăște']) expect(html).toContain(w)
    expect(html).toContain('issue-card')
  })

  it('progresul: „Echipa e pe drum”, „Zona se degajează”, „Zona s-a degajat”', () => {
    const p = (stage: 'pe_drum' | 'se_degajeaza' | 'rezolvat') => renderToStaticMarkup(createElement(IssueCardView, { card: { ...card, progress: { stage, action: 'trimite_echipa', label: 'x', decision_id: 'decizie-0001', at: view.at, arrives_at: null } }, at: view.at, selected: false, leaving: false, onSelect: () => undefined, onAct: noop }))
    expect(p('pe_drum')).toContain('Echipa e pe drum')
    expect(p('se_degajeaza')).toContain('Zona se degajează')
    expect(p('rezolvat')).toContain('Zona s-a degajat')
  })

  it('harta plată primește aceleași date: tinte după umplere și inel pe problemă', () => {
    const data = mapData(store, NOW)
    const html = renderToStaticMarkup(createElement(GroundMap, { data, selected: null, hrefFor: (id) => `/x/${id}`, personHref: (id) => `/p/${id}`, heat: { 'sector-1': 0.97, 'sector-2': 0.2 }, alerts: { 'sector-1': 3 } }))
    expect(html).toContain('data-fill="0.97"')
    expect(html).toContain('data-alert="3"')
    expect(html).toContain('Gara Costinești')
    expect(html).toContain('Zona Beach, Please! Stage')
  })

  it('OrgExplorer pornește cu un cadru de încărcare, fără date inventate', () => {
    const html = renderToStaticMarkup(createElement(OrgExplorer, { start: { kind: 'root', id: '' } }))
    expect(html).toContain('org-explorer')
    expect(html).toContain('aria-busy')
  })

  it('răspunsul de control e acceptat doar cu forma așteptată', () => {
    expect(parseControl(JSON.parse(JSON.stringify(view)))?.issues.length).toBe(view.issues.length)
    expect(parseControl(null)).toBeNull()
    expect(parseControl({ at: 'x' })).toBeNull()
  })

  it('textele noi n-au linii lungi de pauză și nici tranziții în afara regulilor: doar transform, opacity și înălțimea deschiderii', () => {
    const walk = (dir: string): string[] => readdirSync(dir).flatMap((n) => {
      const p = join(dir, n)
      return statSync(p).isDirectory() ? walk(p) : /\.(tsx?|css)$/.test(n) ? [p] : []
    })
    const mine = [...walk(join(process.cwd(), 'src/components/control')), join(process.cwd(), 'src/app/control/page.tsx'), join(process.cwd(), 'src/domain/control/issues.ts'), join(process.cwd(), 'src/domain/control/suggest.ts'), join(process.cwd(), 'src/domain/structura/zones.ts')]
    for (const f of mine) expect(readFileSync(f, 'utf8'), f).not.toMatch(/[—–]/)
    const css = readFileSync(join(process.cwd(), 'src/components/control/control.css'), 'utf8')
    expect(css).toContain('prefers-reduced-motion: reduce')
    for (const m of css.matchAll(/transition:([^;]+);/g)) {
      const props = m[1].replace(/cubic-bezier\([^)]*\)/g, '').split(',').map((x) => x.trim().split(/\s+/)[0])
      for (const prop of props) expect(['opacity', 'transform', 'grid-template-rows', 'background-color', 'color', 'fill', 'none'], m[1]).toContain(prop)
    }
  })
})
