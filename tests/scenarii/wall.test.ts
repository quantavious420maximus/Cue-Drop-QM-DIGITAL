import { describe, expect, it } from 'vitest'
import { listReports } from '../../src/domain/incident/report'
import { SCENARIOS } from '../../src/domain/scenarii/catalog'
import { nextStep, startScenario, stopScenario } from '../../src/domain/scenarii/engine'
import { parseLayout, wallHref, wallState } from '../../src/domain/scenarii/wall'
import { fullStore } from '../integration/helpers'
import { at, T0 } from './helpers'

const A = SCENARIOS[0]
const manual = async (s: ReturnType<typeof fullStore>, steps: number) => {
  startScenario(s, A.id, 'manual', T0)
  for (let i = 1; i <= steps; i++) await nextStep(s, at(i))
}

describe('peretele: wallState', () => {
  it('fără scenariu ales și fără rulare nu e nimic de arătat', () => {
    const w = wallState(fullStore(), T0)
    expect(w).toMatchObject({ run: null, scenario: null, step_index: 0, current: null, next: null, panes: [], done: false, layout: 'scenariu' })
  })

  it('înainte de pornire: scenariul ales își arată panourile și primul pas ca „următor”', () => {
    const s = fullStore()
    const w = wallState(s, T0, { scenario: A.id })
    expect(w.run).toBeNull()
    expect(w.scenario).toMatchObject({ id: A.id, title: A.title, steps: A.steps.length })
    expect(w.panes.map((p) => p.id)).toEqual(A.cast.map((p) => p.id))
    expect(w.panes.find((p) => p.id === 'artist')?.href).toBe('/artist/trupa-nisipul-canta')
    expect(w.panes.find((p) => p.id === 'echipa')?.href).toBe('/echipa')
    expect(w.panes.find((p) => p.id === 'client')?.href).toMatch(/^\/bilet\/.+/)
    expect(w.current).toBeNull()
    expect(w.next).toMatchObject({ label: A.steps[0].label, actor: 'artist', caption: A.steps[0].caption })
    expect(w.done).toBe(false)
    expect(wallState(s, T0, { scenario: 'nu-exista' }).scenario).toBeNull()
  })

  it('la mijloc: pasul care a aterizat și cel care urmează, cu cine acționează și ce se schimbă', async () => {
    const s = fullStore()
    await manual(s, 1)
    const w = wallState(s, at(2))
    expect(w.step_index).toBe(1)
    expect(w.run).toMatchObject({ mode: 'manual', status: 'in_curs', done_steps: 1 })
    expect(w.current).toEqual({ label: A.steps[0].label, actor: 'artist', caption: A.steps[0].caption, decision: null, watch: ['artist', 'organizator'] })
    expect(w.next).toMatchObject({ actor: 'client', caption: A.steps[1].caption })
    expect(w.done).toBe(false)
  })

  it('la un pas în care hotărăște un om, decizia și variantele sunt în text', async () => {
    const s = fullStore()
    await manual(s, 3)
    const w = wallState(s, at(4))
    expect(w.current?.actor).toBe('organizator')
    expect(w.current?.decision).toContain('anulează')
    expect(w.current?.decision).toContain('rambursare')
    expect(w.current?.watch).toEqual(['organizator', 'artist', 'echipa', 'client'])
    expect(w.next?.actor).toBe('echipa')
  })

  it('la final: terminat, niciun pas următor, ultimul pas rămâne arătat', async () => {
    const s = fullStore()
    await manual(s, A.steps.length)
    const w = wallState(s, at(99))
    expect(w).toMatchObject({ done: true, next: null, step_index: A.steps.length, run: { status: 'terminat' } })
    expect(w.current?.caption).toBe(A.steps[A.steps.length - 1].caption)
    // fără alegere explicită, peretele rămâne pe scenariul care s-a terminat
    expect(wallState(s, at(99), { scenario: 'lansare-cu-boti' }).run).toBeNull()
  })

  it('un scenariu oprit nu mai are pas următor', async () => {
    const s = fullStore()
    await manual(s, 2)
    stopScenario(s, at(5))
    const w = wallState(s, at(6))
    expect(w).toMatchObject({ done: true, next: null, run: { status: 'oprit' }, step_index: 2 })
  })

  it('adresa panoului organizatorului se schimbă când apare incidentul, celelalte rămân', async () => {
    const s = fullStore()
    startScenario(s, A.id, 'manual', T0)
    const before = wallState(s, T0)
    expect(before.panes.find((p) => p.id === 'organizator')?.href).toBe('/control?punct=scena-1') // harta, deschisă pe scena actului
    await nextStep(s, at(1))
    const after = wallState(s, at(2))
    const [report] = listReports(s)
    expect(after.panes.find((p) => p.id === 'organizator')?.href).toBe(`/consola/incident/${report.id}`)
    for (const id of ['artist', 'echipa', 'client']) expect(after.panes.find((p) => p.id === id)?.href).toBe(before.panes.find((p) => p.id === id)?.href)
    // cei doisprezece cumpărători noi nu mută biletul arătat
    await nextStep(s, at(3))
    expect(wallState(s, at(4)).panes.find((p) => p.id === 'client')?.href).toBe(before.panes.find((p) => p.id === 'client')?.href)
  })

  it('a doua dispunere: exact două panouri, programul public lângă consola organizatorului, pașii legați de ele', async () => {
    const s = fullStore()
    expect(parseLayout('eveniment')).toBe('eveniment')
    expect(parseLayout('altceva')).toBe('scenariu')
    expect(parseLayout(undefined)).toBe('scenariu')
    const idle = wallState(s, T0, { layout: 'eveniment' })
    expect(idle.panes).toEqual([
      { id: 'public', role: 'public', title: 'Pagina publică a evenimentului', href: '/program' },
      { id: 'organizator', role: 'organizator', title: 'Event Control', href: '/control' },
    ])
    expect(idle.scenario).toBeNull()
    await manual(s, 3)
    const w = wallState(s, at(4), { layout: 'eveniment' })
    expect(w.panes).toHaveLength(2)
    expect(w.scenario?.id).toBe(A.id)
    expect(w.current).toMatchObject({ actor: 'organizator', watch: ['organizator', 'public'] })
    expect(w.next?.actor).toBe('organizator') // echipa lucrează în consolă
  })

  it('fiecare scenariu, în fiecare dispunere, dă panouri și pași fără să arunce, la orice pas', async () => {
    for (const sc of SCENARIOS) {
      const s = fullStore()
      startScenario(s, sc.id, 'manual', T0)
      for (let i = 0; i <= sc.steps.length; i++) {
        for (const layout of ['scenariu', 'eveniment']) {
          const w = wallState(s, at(i), { layout })
          expect(w.panes.length).toBeGreaterThanOrEqual(2)
          expect(w.panes.every((p) => p.href.startsWith('/'))).toBe(true)
          const ids = new Set(w.panes.map((p) => p.id))
          for (const id of w.current?.watch ?? []) expect(ids.has(id), `${sc.id} ${layout} ${id}`).toBe(true)
          if (w.current) expect(w.current.actor.length).toBeGreaterThan(0)
        }
        await nextStep(s, at(i + 1))
      }
    }
  })

  it('adresa peretelui poartă doar scenariul și dispunerea', () => {
    expect(wallHref()).toBe('/regie/perete')
    expect(wallHref({ scenario: 'lansare-cu-boti' })).toBe('/regie/perete?scenariu=lansare-cu-boti')
    expect(wallHref({ layout: 'eveniment' })).toBe('/regie/perete?dispunere=eveniment')
    expect(wallHref({ scenario: A.id, layout: 'scenariu' })).toBe(`/regie/perete?scenariu=${A.id}&dispunere=scenariu`)
  })
})
