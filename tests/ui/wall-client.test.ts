import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { DICT } from '../../src/lib/i18n'
import type { WallPane, WallState } from '../../src/domain/scenarii/wall'
import { frameSrc, gridPlan, highlightOf, keepUnchanged, paneRoleLabel, parseWall, pulses, stepLine, WALL_QUERY, wallRequest } from '../../src/lib/wall-client'

const pane = (id: string, href: string, role: WallPane['role'] = 'organizator'): WallPane => ({ id, role, title: id, href })

const state = (over: Partial<WallState> = {}): WallState => ({
  layout: 'scenariu',
  run: { scenario_id: 'x', started_at: '2026-11-26T12:00:00Z', done_steps: 2, mode: 'manual', status: 'in_curs' },
  scenario: { id: 'x', title: 'Scenariu', summary: 'Rezumat', steps: 10 },
  step_index: 2,
  current: { label: 'l', actor: 'artist', caption: 'Artistul anunță.', decision: null, watch: ['organizator', 'client'] },
  next: { label: 'n', actor: 'echipa', caption: 'Echipa preia.' },
  panes: [pane('artist', '/artist/x', 'artist'), pane('organizator', '/consola'), pane('echipa', '/echipa', 'echipa'), pane('client', '/bilet/1', 'client')],
  done: false,
  evacuation: null,
  ...over,
})

describe('peretele: ajutoarele clientului', () => {
  it('cererea cere scena_wall cu scenariul și dispunerea, sau null', () => {
    expect(WALL_QUERY).toContain('scena_wall(scenario: $scenario, layout: $layout)')
    expect(wallRequest('a', 'eveniment')).toEqual({ query: WALL_QUERY, variables: { scenario: 'a', layout: 'eveniment' } })
    expect(wallRequest(null, 'scenariu').variables).toEqual({ scenario: null, layout: 'scenariu' })
  })

  it('răspunsul bun se citește, orice altceva (eroare, null pentru un rol, corp gol) e „nu am primit”', () => {
    const w = state()
    expect(parseWall({ data: { scena_wall: w } })).toEqual(w)
    expect(parseWall({ data: { scena_wall: null } })).toBeNull()
    expect(parseWall({ errors: [{ message: 'x' }] })).toBeNull()
    expect(parseWall(null)).toBeNull()
    expect(parseWall({ data: { scena_wall: { panes: 'nu' } } })).toBeNull()
  })

  it('un panou își păstrează obiectul (și deci cadrul) când adresa nu s-a schimbat', () => {
    const before = [pane('artist', '/artist/x', 'artist'), pane('organizator', '/consola')]
    const after = [pane('artist', '/artist/x', 'artist'), pane('organizator', '/consola/incident/7')]
    const merged = keepUnchanged(before, after)
    expect(merged[0]).toBe(before[0])
    expect(merged[1]).toBe(after[1])
    expect(merged[1].href).toBe('/consola/incident/7')
    // lista identică întoarce aceeași listă, ca să nu se redeseneze nimic
    expect(keepUnchanged(before, [pane('artist', '/artist/x', 'artist'), pane('organizator', '/consola')])).toBe(before)
    // alt scenariu, alte panouri
    expect(keepUnchanged(before, [pane('public', '/program', 'public')])).toHaveLength(1)
  })

  it('cadrul primește semnul ?in=perete', () => {
    expect(frameSrc('/consola/incident/7')).toBe('/consola/incident/7?in=perete')
  })

  it('actorul pasului curent e încadrat, cel următor e marcat, ceilalți nu', () => {
    const w = state()
    expect(highlightOf(w, 'artist')).toBe('actor')
    expect(highlightOf(w, 'echipa')).toBe('next')
    expect(highlightOf(w, 'client')).toBeNull()
    expect(highlightOf(state({ current: null }), 'artist')).toBeNull()
    expect(highlightOf(state({ done: true, next: null }), 'artist')).toBe('actor')
  })

  it('panourile din „watch” pulsează, și doar după ce a aterizat un pas', () => {
    const w = state()
    expect(pulses(w, 'organizator')).toBe(true)
    expect(pulses(w, 'client')).toBe(true)
    expect(pulses(w, 'echipa')).toBe(false)
    expect(pulses(state({ current: null, step_index: 0 }), 'organizator')).toBe(false)
  })

  it('„Pasul N din M”, înainte de pornire și la final', () => {
    expect(stepLine(state())).toBe('Pasul 2 din 10')
    expect(stepLine(state({ step_index: 0, current: null, run: null }))).toBe('Gata de pornire, 10 pași')
    expect(stepLine(state({ step_index: 10, done: true }))).toBe('Pasul 10 din 10, scenariul s-a terminat')
    expect(stepLine(state({ step_index: 3, done: true, run: { scenario_id: 'x', started_at: '', done_steps: 3, mode: 'manual', status: 'oprit' } }))).toBe('Pasul 3 din 10, scenariul s-a oprit')
    expect(stepLine(state({ scenario: null, current: null, next: null, panes: [] }))).toBe('Alege un scenariu')
  })

  it('două, trei sau patru panouri: telefon pentru client, fereastră pentru restul', () => {
    expect(gridPlan(state({ panes: [pane('public', '/program', 'public'), pane('organizator', '/consola')] }).panes).map((c) => c.kind)).toEqual(['window', 'window'])
    const four = gridPlan(state().panes)
    expect(four.map((c) => c.kind)).toEqual(['window', 'window', 'window', 'phone'])
    expect(four.find((c) => c.kind === 'phone')?.width).toBe(390)
    expect(four.filter((c) => c.kind === 'window').every((c) => c.width === null)).toBe(true)
    expect(gridPlan([pane('a', '/a', 'artist'), pane('b', '/b'), pane('c', '/c', 'client')])).toHaveLength(3)
    expect(gridPlan([])).toEqual([])
  })

  it('etichetele de rol sunt în română', () => {
    expect(paneRoleLabel('client')).toBe('Client')
    expect(paneRoleLabel('echipa')).toBe('Echipă')
    expect(paneRoleLabel('public')).toBe('Public')
  })
})

describe('legăturile spre perete', () => {
  it('/regie le dă pentru fiecare scenariu și pentru dispunerea cu două panouri, doar sesiunii cu parola', () => {
    const src = readFileSync('src/app/regie/page.tsx', 'utf8')
    expect(src).toContain("t('regie.openWall')")
    expect(DICT.ro['regie.openWall']).toBe('Deschide peretele')
    expect(src).toContain("wallHref({ scenario: s.id })")
    expect(src).toContain("wallHref({ layout: 'eveniment' })")
    expect(src).toContain("mayView(store, { page: 'wall' })")
    expect(src).toContain("t('regie.wallLayoutLink')")
    expect(DICT.ro['regie.wallLayoutLink']).toBe('Eveniment și organizator')
  })

  it('ghidul are legătura generală, dispunerea cu două panouri și câte una pentru fiecare scenariu', () => {
    const src = readFileSync('src/app/ghid/page.tsx', 'utf8')
    expect(src).toContain("t('gd.pitch.wall')")
    expect(DICT.ro['gd.pitch.wall']).toBe('Deschide peretele')
    expect(src).toContain("wallHref({ layout: 'eveniment' })")
    expect(src).toContain('href={p.wall}')
  })

  it('textele din perete nu au liniuțe lungi sau scurte', () => {
    for (const f of ['src/app/regie/perete/wall.tsx', 'src/app/regie/perete/page.tsx', 'src/app/regie/page.tsx', 'src/app/ghid/page.tsx', 'src/domain/scenarii/wall.ts', 'src/domain/scenarii/wall-types.ts', 'src/domain/scenarii/panes.ts']) {
      const code = readFileSync(f, 'utf8').split('\n').filter((l) => !l.trim().startsWith('//') && !l.trim().startsWith('*') && !l.trim().startsWith('/**'))
      expect(code.join('\n'), f).not.toMatch(/[–—]/)
    }
  })
})
