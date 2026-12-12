import { describe, expect, it } from 'vitest'
import { DAY, telemetryAt, telemetryTrace } from '../../src/domain/control/telemetry'
import { EFFECTS } from '../../src/domain/control/effects'
import type { Telemetry } from '../../src/domain/control/types'
import { at, controlStore, countedStore, setControl } from './helpers'

const store = controlStore()
const sector = (t: Telemetry, id: string) => t.sectors.find((s) => s.id === id)?.fill as number
const iso = (d: Date) => d.toISOString()

describe('telemetria ca funcție de timp', () => {
  it('aceleași intrări dau aceeași ieșire, și pe o stocare nouă', () => {
    const a = telemetryAt(store, at(21, 7))
    const b = telemetryAt(store, at(21, 7))
    expect(b).toEqual(a)
    expect(telemetryAt(controlStore(), at(21, 7))).toEqual(a)
  })

  it('umplerea, stocul și coada nu ies niciodată din limite, pe toată ziua', () => {
    for (let m = 0; m < 24 * 60; m += 17) {
      const t = telemetryAt(store, at(0, m + 7))
      for (const s of t.sectors) {
        expect(s.fill).toBeGreaterThanOrEqual(0)
        expect(s.fill).toBeLessThanOrEqual(1)
        expect(s.people).toBeGreaterThanOrEqual(0)
        expect(s.people).toBeLessThanOrEqual(s.capacity)
      }
      for (const b of [...t.bars, ...t.stands]) {
        expect(b.stock).toBeGreaterThanOrEqual(0)
        expect(b.stock).toBeLessThanOrEqual(1)
        expect(b.queue).toBeGreaterThanOrEqual(0)
      }
      for (const g of t.gates) expect(g.queue).toBeGreaterThanOrEqual(0)
      expect(t.totals.inside).toBeGreaterThanOrEqual(0)
      expect(Math.abs(t.totals.entered - t.totals.left - t.totals.inside)).toBeLessThanOrEqual(1)
    }
  })

  it('înainte de deschidere nu e nimeni, iar la 06:00 ziua festivalului se încheie și terenul e gol', () => {
    expect(telemetryAt(store, at(9)).totals.inside).toBe(0)
    expect(telemetryAt(store, at(9)).open).toBe(false)
    // porțile de demo: 14:00 până la 06:00
    expect(telemetryAt(store, at(13, 59)).open).toBe(false)
    expect(telemetryAt(store, at(14, 30)).open).toBe(true)
    expect(telemetryAt(store, at(29, 30)).open).toBe(true)
    const empty = telemetryAt(store, at(30, 5))
    expect(empty.open).toBe(false)
    expect(empty.totals.inside).toBe(0)
    expect(empty.sectors.every((s) => s.fill === 0)).toBe(true)
  })

  it('forma zilei: sosirile cresc după-amiaza, apoi se aglomerează și coada de la poartă se golește', () => {
    const entered = [15, 16, 17, 18, 19, 20, 23].map((h) => telemetryAt(store, at(h)).totals.entered)
    for (let i = 1; i < entered.length; i++) expect(entered[i]).toBeGreaterThanOrEqual(entered[i - 1])
    expect(entered[1]).toBeLessThan(entered[4] / 2)
    expect(entered[6]).toBeGreaterThan(DAY.attendance * 0.9)
    const rush = Math.max(...[17, 18, 19].map((h) => Math.max(...telemetryAt(store, at(h, 30)).gates.map((g) => g.queue))))
    expect(rush).toBeGreaterThan(300)
    expect(Math.max(...telemetryAt(store, at(23, 30)).gates.map((g) => g.queue))).toBe(0)
  })

  it('sectorul se umple înainte de actul de pe scena lui și se golește după ultimul', () => {
    // joi 9 iulie: pe Scena 1 primul act e Vanilla la 18:00, pe Scena 2 ultimul e OG Eastbull la 03:45 (sfârșit estimat 04:45)
    const before = telemetryAt(store, at(17, 0))
    const during = telemetryAt(store, at(18, 20))
    expect(before.stages.find((s) => s.id === 'scena-1')?.audience).toBe(0)
    expect(during.stages.find((s) => s.id === 'scena-1')?.audience).toBeGreaterThan(1_000)
    expect(sector(during, 'sector-1')).toBeGreaterThan(sector(before, 'sector-1') + 0.1)
    const late = telemetryAt(store, at(28, 30))
    const after = telemetryAt(store, at(29, 20))
    expect(late.stages.find((s) => s.id === 'scena-2')?.audience).toBeGreaterThan(1_000)
    expect(after.stages.find((s) => s.id === 'scena-2')?.audience).toBeLessThan(100)
    expect(sector(after, 'sector-4')).toBeLessThan(sector(late, 'sector-4'))
    expect(during.sectors.find((s) => s.id === 'sector-1')?.trend).toBeDefined()
  })

  it('numerele sectoarelor și ale scenelor sunt pe aceeași scară: publicul scenelor e luat din sectoare, iar sectoarele nu depășesc cei dinăuntru', () => {
    for (const h of [15, 17, 18, 19, 20, 21, 22, 23]) {
      const t = telemetryAt(store, at(h, 58))
      const inSectors = t.sectors.reduce((n, s) => n + s.people, 0)
      const inFront = t.stages.reduce((n, s) => n + s.audience, 0)
      // the people standing in sectors are most of those inside (the rest are on the alleys and at services), never more
      expect(inSectors).toBeLessThanOrEqual(t.totals.inside + t.sectors.length)
      expect(inSectors).toBeGreaterThan(t.totals.inside * 0.75)
      // every person in front of a stage stands in a sector: the stages share the sectors' people, they do not add to them (the rest stroll about)
      expect(inFront).toBeLessThanOrEqual(inSectors + t.stages.length)
      for (const st of t.stages) expect(st.audience).toBeLessThanOrEqual(inSectors)
    }
    const t = telemetryAt(store, at(21, 58))
    expect(t.totals.inside).toBeGreaterThan(60_000)
    expect(Math.max(...t.stages.map((s) => s.audience))).toBeGreaterThan(t.totals.inside * 0.05)
  })

  it('tendința urmează schimbarea: creștere înainte de acte, scădere după', () => {
    const trends = new Map<string, string[]>()
    for (let m = 17 * 60; m <= 24 * 60; m += 10) for (const s of telemetryAt(store, at(0, m)).sectors) trends.set(s.id, [...(trends.get(s.id) ?? []), s.trend])
    const all = [...trends.values()].flat()
    expect(all).toContain('creste')
    expect(all).toContain('scade')
    expect(all).toContain('stabil')
  })

  it('stocul scade cu mulțimea de lângă bar și coada apare', () => {
    const stocks = [14, 17, 19, 21, 22, 23].map((h) => telemetryAt(store, at(h)).bars.map((b) => b.stock))
    for (let i = 1; i < stocks.length; i++) stocks[i].forEach((v, j) => expect(v).toBeLessThanOrEqual(stocks[i - 1][j] + 1e-9))
    expect(stocks[5].some((v, j) => v < stocks[1][j] - 0.3)).toBe(true)
    const late = telemetryAt(store, at(22))
    expect(late.bars.some((b) => b.minutes_left !== null && b.minutes_left < 400)).toBe(true)
  })

  it('un bloc sanitar e indisponibil o vreme, apoi iar în funcțiune', () => {
    expect(telemetryAt(store, at(21, 30)).sanitary.find((b) => b.id === 'bloc-sanitar-5')?.status).toBe('indisponibil')
    expect(telemetryAt(store, at(22, 10)).sanitary.find((b) => b.id === 'bloc-sanitar-5')?.status).not.toBe('indisponibil')
  })

  it('urma are cel mult două ore, ultimul pas e exact momentul cerut', () => {
    const trace = telemetryTrace(store, at(22, 7))
    expect(trace.length).toBeGreaterThan(30)
    expect(trace.length).toBeLessThanOrEqual(65)
    expect(trace[trace.length - 1].at).toBe(iso(at(22, 7)))
    expect(trace[trace.length - 1]).toEqual(telemetryAt(store, at(22, 7)))
  })

  it('ceasul demo mută ora zilei, nu ora reală', () => {
    const s = controlStore()
    expect(telemetryAt(s, at(9)).totals.inside).toBe(0)
    setControl(s, { clock_offset_min: 12 * 60 + 15 })
    const shifted = telemetryAt(s, at(9))
    expect(shifted.totals.inside).toBeGreaterThan(50_000)
    expect(shifted.at).toBe(iso(at(9)))
  })
})

describe('modificatorii', () => {
  const T = at(22, 0)
  const base = telemetryAt(store, at(22, 12))
  const withState = (patch: Parameters<typeof setControl>[1]) => {
    const s = controlStore()
    setControl(s, patch)
    return s
  }
  const SEC = 'sector-1'

  it('un șuvoi ridică umplerea sectorului, o ia de la celelalte și se stinge', () => {
    const s = withState({ surges: [{ id: 's', sector_id: SEC, started_at: iso(T), strength: 0.15 }] })
    const mid = telemetryAt(s, at(22, 12))
    expect(sector(mid, SEC)).toBeGreaterThan(sector(base, SEC) + 0.1)
    expect(mid.sectors.filter((x) => x.id !== SEC).some((x, i) => x.fill < base.sectors.filter((y) => y.id !== SEC)[i].fill)).toBe(true)
    expect(Math.abs(mid.totals.inside - base.totals.inside)).toBeLessThanOrEqual(1)
    const gone = telemetryAt(s, at(22, EFFECTS.surge.hold + EFFECTS.surge.fade + 30))
    const gonebase = telemetryAt(store, at(22, EFFECTS.surge.hold + EFFECTS.surge.fade + 30))
    expect(sector(gone, SEC)).toBeCloseTo(sector(gonebase, SEC), 2)
  })

  it('fără scădere sub zero sau peste unu, oricât de mare e șuvoiul', () => {
    const s = withState({ surges: [{ id: 's', sector_id: SEC, started_at: iso(T), strength: 5 }] })
    for (const s2 of telemetryAt(s, at(22, 20)).sectors) {
      expect(s2.fill).toBeLessThanOrEqual(1)
      expect(s2.fill).toBeGreaterThanOrEqual(0)
    }
  })

  it('o echipă trimisă scade umplerea în minutele următoare și efectul se stinge după ce pleacă', () => {
    const surge = { id: 's', sector_id: SEC, started_at: iso(T), strength: 0.15 }
    const hot = withState({ surges: [surge] })
    const sent = withState({ surges: [surge], deployments: [{ id: 'd', from_work_point_id: 'sector-2', to_work_point_id: SEC, post_ids: ['a', 'b', 'c', 'd'], started_at: iso(at(22, 8)), until: iso(at(22, 38)) }] })
    const before = sector(telemetryAt(sent, at(22, 8)), SEC)
    const after = sector(telemetryAt(sent, at(22, 16)), SEC)
    expect(before).toBeCloseTo(sector(telemetryAt(hot, at(22, 8)), SEC), 5)
    expect(sector(telemetryAt(hot, at(22, 16)), SEC) - after).toBeGreaterThan(0.08)
    const late = at(22, 38 + EFFECTS.deployment.fade + 1)
    expect(sector(telemetryAt(sent, late), SEC)).toBeCloseTo(sector(telemetryAt(hot, late), SEC), 2)
  })

  it('anunțul, volumul redus pe scena cea mai apropiată și trecerea deschisă scad fiecare umplerea cu cât spune tabelul', () => {
    for (const [kind, where, points] of [
      ['anunt', SEC, EFFECTS.anunt.points],
      ['volum_redus', 'scena-1', EFFECTS.volum_redus.points],
      ['deschide_trecere', SEC, EFFECTS.deschide_trecere.points],
    ] as const) {
      const s = withState({ levers: [{ id: 'l', kind, work_point_id: where, started_at: iso(at(22, 0)), until: iso(at(22, 30)) }] })
      const drop = sector(telemetryAt(store, at(22, 14)), SEC) - sector(telemetryAt(s, at(22, 14)), SEC)
      expect(drop, kind).toBeGreaterThan(points * 0.6)
      expect(drop, kind).toBeLessThan(points * 1.4)
      const over = at(22, 30 + 12)
      expect(sector(telemetryAt(s, over), SEC), kind).toBeCloseTo(sector(telemetryAt(store, over), SEC), 2)
    }
  })

  it('un culoar deschis scurtează coada de la poartă', () => {
    const rush = at(18, 40)
    const without = telemetryAt(store, rush).gates[0].queue
    const s = withState({ levers: [{ id: 'l', kind: 'deschide_culoar', work_point_id: 'poarta-1', started_at: iso(at(18, 0)), until: iso(at(19, 30)) }] })
    expect(telemetryAt(s, rush).gates[0].queue).toBeLessThan(without)
  })

  it('o reaprovizionare ridică stocul de la ora ei', () => {
    const s = withState({ stock_refills: [{ id: 'r', work_point_id: 'bar-1', at: iso(at(22, 0)), amount: 0.5 }] })
    const bar = (t: Telemetry) => t.bars.find((b) => b.id === 'bar-1')?.stock as number
    expect(bar(telemetryAt(s, at(21, 55)))).toBeCloseTo(bar(telemetryAt(store, at(21, 55))), 5)
    expect(bar(telemetryAt(s, at(22, 10)))).toBeGreaterThan(bar(telemetryAt(store, at(22, 10))) + 0.35)
  })

  it('un apel la service încheie mai devreme indisponibilitatea blocului', () => {
    const s = withState({ levers: [{ id: 'l', kind: 'service', work_point_id: 'bloc-sanitar-5', started_at: iso(at(21, 16)), until: iso(at(21, 40)) }] })
    expect(telemetryAt(s, at(21, 18)).sanitary.find((b) => b.id === 'bloc-sanitar-5')?.status).toBe('indisponibil')
    expect(telemetryAt(s, at(21, 30)).sanitary.find((b) => b.id === 'bloc-sanitar-5')?.status).not.toBe('indisponibil')
  })
})

describe('citirea nu scrie', () => {
  it('telemetria nu atinge stocarea', () => {
    const c = countedStore()
    c.reset()
    telemetryAt(c.store, at(21))
    telemetryTrace(c.store, at(22))
    expect(c.changes()).toBe(0)
  })
})
