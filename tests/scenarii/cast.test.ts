import { readdirSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { describe, expect, it } from 'vitest'
import { listCampaigns } from '../../src/domain/clipuri/campaign'
import { listReports } from '../../src/domain/incident/report'
import { actsOf } from '../../src/domain/logistica/acts'
import { SCENARIOS } from '../../src/domain/scenarii/catalog'
import { advanceScenarios, startScenario } from '../../src/domain/scenarii/engine'
import { fullStore } from '../integration/helpers'
import { at, T0 } from './helpers'

/** Every page of the app, as a pattern: `/bilet/[barcode]` becomes `^/bilet/[^/]+$`. */
function routes(): RegExp[] {
  const root = join(process.cwd(), 'src', 'app')
  const out: RegExp[] = []
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name)
      if (statSync(full).isDirectory()) walk(full)
      else if (name === 'page.tsx') {
        const parts = relative(root, dir).split(sep).filter((p) => p !== '' && !(p.startsWith('(') && p.endsWith(')')))
        out.push(new RegExp(`^/${parts.map((p) => (p.startsWith('[') ? '[^/]+' : p)).join('/')}$`.replace('^//$', '^/$')))
      }
    }
  }
  walk(root)
  return out
}

const PAGES = routes()

/** The data a path points at must exist in the store. */
function pointsAtRealData(store: ReturnType<typeof fullStore>, path: string): boolean {
  const seg = path.split('?')[0].split('/').filter(Boolean)
  if (seg[0] === 'bilet') return store.tickets.has(seg[1])
  if (seg[0] === 'artist') return actsOf(store).some((a) => a.slug === seg[1])
  if (seg[0] === 'consola' && seg[1] === 'incident') return listReports(store).some((r) => r.id === seg[2])
  if (seg[0] === 'campanii') {
    if (!listCampaigns(store).some((c) => c.id === decodeURIComponent(seg[1]))) return false
    return seg[2] === 'participant' ? store.fans.has(decodeURIComponent(seg[3])) : true
  }
  return true
}

describe('distribuția fiecărui scenariu', () => {
  it('are două până la patru panouri cu id unic, rol, titlu și o cale care duce la o pagină reală', () => {
    const store = fullStore()
    for (const s of SCENARIOS) {
      expect(s.cast.length, s.id).toBeGreaterThanOrEqual(2)
      expect(s.cast.length, s.id).toBeLessThanOrEqual(4)
      expect(new Set(s.cast.map((p) => p.id)).size, s.id).toBe(s.cast.length)
      for (const p of s.cast) {
        expect(['client', 'artist', 'organizator', 'echipa', 'public'], p.id).toContain(p.role)
        expect(p.title.length).toBeGreaterThan(2)
        const path = p.path(store, T0)
        expect(path.startsWith('/'), path).toBe(true)
        expect(PAGES.some((r) => r.test(path.split('?')[0])), `${s.id}: ${path} nu e o pagină`).toBe(true)
        expect(pointsAtRealData(store, path), `${s.id}: ${path} nu are date`).toBe(true)
      }
    }
  })

  it('fiecare pas are actor din distribuție, o propoziție și panouri de urmărit tot din distribuție', () => {
    for (const s of SCENARIOS) {
      const ids = new Set(s.cast.map((p) => p.id))
      for (const step of s.steps) {
        expect(ids.has(step.actor), `${s.id}: ${step.label}`).toBe(true)
        expect(step.caption.trim().length, step.label).toBeGreaterThan(15)
        expect(step.caption).not.toMatch(/[–—]/)
        for (const w of step.watch) expect(ids.has(w), `${s.id}: watch ${w}`).toBe(true)
        if (step.decision !== undefined) expect(step.decision.trim().length).toBeGreaterThan(15)
      }
    }
  })

  it('căile rămân reale pe tot parcursul scenariului, inclusiv după ce apar raportul și cumpărătorii', async () => {
    for (const s of SCENARIOS) {
      const store = fullStore()
      expect(startScenario(store, s.id, 'automat', T0).ok).toBe(true)
      for (let t = 0; t <= 120; t += 4) {
        await advanceScenarios(store, at(t))
        for (const p of s.cast) {
          const path = p.path(store, at(t))
          expect(PAGES.some((r) => r.test(path.split('?')[0])), `${s.id}@${t}: ${path}`).toBe(true)
          expect(pointsAtRealData(store, path), `${s.id}@${t}: ${path}`).toBe(true)
        }
      }
    }
  })

  it('scenariile cu artistul au pagina incidentului în distribuție abia după ce există raportul', async () => {
    const store = fullStore()
    const a = SCENARIOS[0]
    const organizer = a.cast.find((p) => p.role === 'organizator')
    expect(organizer?.path(store, T0)).toBe('/control?punct=scena-1')
    startScenario(store, a.id, 'automat', T0)
    await advanceScenarios(store, at(0))
    const [report] = listReports(store)
    expect(organizer?.path(store, at(1))).toBe(`/consola/incident/${report.id}`)
  })
})
