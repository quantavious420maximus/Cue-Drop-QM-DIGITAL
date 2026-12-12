import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { canView, OWNER, type Access } from '../../src/domain/acces/access'
import { decideOperation } from '../../src/domain/acces/operations'
import { patternExtractor } from '../../src/domain/juridic/pattern-extractor'
import { currentRun } from '../../src/domain/scenarii/engine'
import { DICT } from '../../src/lib/i18n'
import { createTwinYoga } from '../../src/twin/yoga'
import { fullStore, NOW } from '../integration/helpers'

const store = fullStore()
const as = (role: 'client' | 'artist' | 'organizator' | 'echipa', sub = '-'): Access => ({ kind: 'role', claim: { role, sub } })
const ROLES: [string, Access][] = [
  ['client', as('client', 'x')],
  ['artist', as('artist', 'trupa-nisipul-canta')],
  ['echipa', as('echipa')],
  ['organizator', as('organizator')],
]

const WALL = '{ scena_wall(scenario: "artistul-nu-mai-poate-ajunge") { done step_index panes { id href } } }'

describe('peretele regiei e doar al proprietarului', () => {
  it('canView: niciun rol nu-l deschide, proprietarul da, fără sesiune nu', () => {
    for (const [name, access] of ROLES) expect(canView(store, access, { page: 'wall' }, new Date()), name).toBe(false)
    expect(canView(store, null, { page: 'wall' }, new Date())).toBe(false)
    expect(canView(store, OWNER, { page: 'wall' }, new Date())).toBe(true)
  })

  it('GraphQL pe operație: scena_wall e refuzată fiecărui rol, inclusiv organizatorului', () => {
    for (const [name, access] of ROLES) {
      expect(decideOperation(access, { query: WALL }, () => true), name).toMatchObject({ ok: false, status: 403 })
      // și ascunsă în fragment sau în operație cu nume
      expect(decideOperation(access, { query: 'query Q { ...F } fragment F on Query { scena_wall { done } }' }, () => true), name).toMatchObject({ ok: false, status: 403 })
    }
    expect(decideOperation(null, { query: WALL }, () => true)).toMatchObject({ ok: false, status: 401 })
    expect(decideOperation(OWNER, { query: WALL }, () => true)).toEqual({ ok: true })
  })

  it('rezolvatorul nu răspunde nimănui în afară de proprietar, chiar dacă cererea ar ajunge la el', async () => {
    const s = fullStore()
    const yoga = createTwinYoga(s, () => NOW, patternExtractor, undefined, undefined, null, null)
    const run = async (access: Access | null) => {
      const res = await yoga.fetch('http://twin.test/api/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: WALL }) }, { access })
      return (await res.json()) as { data: { scena_wall: { done: boolean; step_index: number; panes: { id: string; href: string }[] } | null }; errors?: unknown }
    }
    for (const [name, access] of [...ROLES, ['fără sesiune', null]] as [string, Access | null][]) {
      const out = await run(access)
      expect(out.errors, name).toBeUndefined()
      expect(out.data.scena_wall, name).toBeNull()
    }
    const owner = await run(OWNER)
    expect(owner.data.scena_wall).toMatchObject({ done: false, step_index: 0 })
    expect(owner.data.scena_wall?.panes.map((p) => p.id)).toEqual(['artist', 'organizator', 'echipa', 'client'])
  })

  it('interogarea peretelui mută un scenariu automat, ca scena_live', async () => {
    const s = fullStore()
    const yoga = createTwinYoga(s, () => NOW, patternExtractor, undefined, undefined, null, null)
    const post = async (query: string) => {
      const res = await yoga.fetch('http://twin.test/api/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query }) }, { access: OWNER })
      return (await res.json()) as { data: Record<string, unknown> }
    }
    await post('mutation { scena_startScenario(id: "lansare-cu-boti", mode: "automat") { run { status } } }')
    const out = (await post('{ scena_wall { step_index current { caption watch } next { caption } scenario { title steps } layout } }')) as { data: { scena_wall: { step_index: number; current: { caption: string } | null; scenario: { steps: number } } } }
    expect(currentRun(s)?.done_steps).toBeGreaterThanOrEqual(1)
    expect(out.data.scena_wall.step_index).toBeGreaterThanOrEqual(1)
    expect(out.data.scena_wall.current?.caption.length).toBeGreaterThan(10)
    expect(out.data.scena_wall.scenario.steps).toBe(5)
  })

  it('scenariu necunoscut sau dispunere ciudată: nu aruncă', async () => {
    const yoga = createTwinYoga(fullStore(), () => NOW, patternExtractor, undefined, undefined, null, null)
    const res = await yoga.fetch('http://twin.test/api/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: '{ scena_wall(scenario: "nu-exista", layout: "x") { scenario { id } panes { id } done } }' }) }, { access: OWNER })
    const body = (await res.json()) as { data: { scena_wall: { scenario: unknown; panes: unknown[] } }; errors?: unknown }
    expect(body.errors).toBeUndefined()
    expect(body.data.scena_wall).toMatchObject({ scenario: null, panes: [] })
  })
})

describe('pagina peretelui', () => {
  const page = readFileSync('src/app/regie/perete/page.tsx', 'utf8')

  it('organizatorul primește un mesaj clar că peretele cere sesiunea cu parola, înainte de orice încadrare', () => {
    expect(page).toContain("access.claim.role === 'organizator'")
    // the text moved into the dictionary: the page carries its key, the dictionary the Romanian words
    expect(page).toContain("t('pg.wall.needsPassword')")
    expect(DICT.ro['pg.wall.needsPassword']).toBe('Peretele cere sesiunea cu parola')
    expect(page.indexOf("t('pg.wall.needsPassword')")).toBeLessThan(page.indexOf('<Wall'))
    expect(page.indexOf("access.claim.role === 'organizator'")).toBeLessThan(page.indexOf("requireView(store, { page: 'wall' })"))
  })

  it('niciun rol nu se alege dintr-un parametru de adresă: pagina citește doar scenariul și dispunerea', () => {
    expect(page).toMatch(/params\.scenariu/)
    expect(page).toMatch(/params\.dispunere/)
    expect(page).not.toMatch(/params\.(rol|role|sesiune|acces)/)
  })

  it('comenzile din perete sunt aceleași acțiuni de server ca la Regie, cu verificarea lor', () => {
    const wall = readFileSync('src/app/regie/perete/wall.tsx', 'utf8')
    expect(wall).toContain("from '../actions'")
    expect(readFileSync('src/app/regie/actions.ts', 'utf8')).toMatch(/refuseUnless\('organizator'\)/)
  })
})
