import { describe, expect, it } from 'vitest'
import { issueCountText } from '../../src/domain/control/issue-groups'
import { dayBounds, parseCursor, resolveCursor } from '../../src/domain/control/cursor'
import { dayFrames, dayView, issueReplay, issueSpans } from '../../src/domain/control/day'
import { acceptForecast } from '../../src/domain/control/forecast-take'
import { forecast, valueAt, crossing } from '../../src/domain/control/forecast'
import { alertFor, forecastFor } from '../../src/domain/control/predictive'
import { ALL_SCOPE, scopeOf } from '../../src/domain/control/scope'
import { settleControl, takeAction } from '../../src/domain/control/take'
import { telemetryAt, telemetryTrace } from '../../src/domain/control/telemetry'
import { controlView } from '../../src/domain/control/view'
import { writeIngest } from '../../src/domain/ingest/config'
import { at, controlStore, countedStore, setControl } from './helpers'

const NOW = at(19, 30)

describe('cursorul de timp', () => {
  const store = controlStore()
  it('citește un instant ISO sau minute cu semn, altceva e „acum”', () => {
    expect(parseCursor('-90', NOW)?.toISOString()).toBe(at(18, 0).toISOString())
    expect(parseCursor('+30', NOW)?.toISOString()).toBe(at(20, 0).toISOString())
    expect(parseCursor(at(21, 40).toISOString(), NOW)?.toISOString()).toBe(at(21, 40).toISOString())
    expect(parseCursor('mâine', NOW)).toBeNull()
    expect(parseCursor(null, NOW)).toBeNull()
  })

  it('în simulare orice instant al zilei de festival, de la 12:00 la 06:00; în afară se taie', () => {
    const b = dayBounds(store, NOW)
    expect(b.start.toISOString()).toBe(at(12, 0).toISOString())
    expect(b.end.toISOString()).toBe(at(30, 0).toISOString())
    expect(resolveCursor(store, NOW, at(16, 30).toISOString())).toMatchObject({ mode: 'past', clamped: false })
    expect(resolveCursor(store, NOW, at(23, 30).toISOString())).toMatchObject({ mode: 'future', clamped: false })
    const late = resolveCursor(store, NOW, at(40, 0).toISOString())
    expect(late.clamped).toBe(true)
    expect(late.at.getTime()).toBeLessThan(at(30, 0).getTime())
    expect(resolveCursor(store, NOW, at(8, 0).toISOString()).at.toISOString()).toBe(at(12, 0).toISOString())
  })

  it('lângă „acum” rămâne „acum”', () => {
    expect(resolveCursor(store, NOW, new Date(NOW.getTime() + 5_000)).mode).toBe('now')
    expect(resolveCursor(store, NOW, null).mode).toBe('now')
  })

  it('în Live cursorul nu trece de „acum”: viitorul nu există ca dată', () => {
    const live = controlStore()
    writeIngest(live, { source: 'live' })
    const r = resolveCursor(live, NOW, at(23, 0).toISOString())
    expect(r.mode).toBe('now')
    expect(r.clamped).toBe(true)
    expect(resolveCursor(live, NOW, at(16, 0).toISOString()).mode).toBe('past')
  })
})

describe('vederea la un instant', () => {
  const store = controlStore()
  it('numerele urmează cursorul: aceleași ca telemetria acelui instant', () => {
    for (const [h, m] of [[16, 30], [20, 30], [23, 30]] as const) {
      const cursor = resolveCursor(store, NOW, at(h, m))
      const v = controlView(store, NOW, ALL_SCOPE, null, null, cursor)
      const t = telemetryAt(store, at(h, m))
      expect(v.at).toBe(at(h, m).toISOString())
      expect(v.cursor.mode).toBe(h < 19 ? 'past' : 'future')
      expect(v.cursor.can_act).toBe(false)
      expect(v.totals).toEqual(t.totals)
      expect(v.sectors.map((s) => s.fill)).toEqual(t.sectors.map((s) => s.fill))
      expect(v.clock).toBe(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`)
    }
  })

  it('fără cursor vederea e cea de până acum, cu cursorul „acum” și acțiuni permise', () => {
    const v = controlView(store, NOW, ALL_SCOPE, null)
    expect(v.cursor.mode).toBe('now')
    expect(v.cursor.can_act).toBe(true)
    expect(v.at).toBe(NOW.toISOString())
  })

  it('mutarea cursorului nu scrie nimic în magazie', () => {
    const c = countedStore()
    c.reset()
    for (const h of [13, 16, 20, 23, 27]) controlView(c.store, NOW, ALL_SCOPE, null, null, resolveCursor(c.store, NOW, at(h, 15)))
    dayView(c.store, NOW, ALL_SCOPE)
    expect(c.changes()).toBe(0)
  })

  it('cronologia nu arată evenimente de după instantul privit', () => {
    const s = controlStore()
    setControl(s, { surges: [{ id: 's', sector_id: 'sector-1', started_at: at(23, 30).toISOString(), strength: 0.6 }] })
    const issue = controlView(s, at(23, 45), ALL_SCOPE, null).issues.find((i) => i.key === 'sector_aglomerat:sector-1')!
    takeAction(s, issue.key, 'anunt', issue.act_as as string, at(23, 45))
    const before = controlView(s, at(23, 45), ALL_SCOPE, null, null, resolveCursor(s, at(23, 45), at(23, 40)))
    expect(before.timeline.some((t) => /Acțiune/.test(t.title))).toBe(false)
    expect(before.issues.find((i) => i.key === issue.key)?.progress).toBeNull()
    const after = controlView(s, at(23, 45), ALL_SCOPE, null, null)
    expect(after.timeline.some((t) => /Acțiune/.test(t.title))).toBe(true)
  })
})

describe('prognoza', () => {
  const store = controlStore()
  const trace = telemetryTrace(store, NOW)

  it('nu citește viitorul simulării: aceeași intrare, același rezultat, oricum ar fi calculată simularea după', () => {
    const fc = forecastFor(store, trace)
    // the same history again, handed over as a copy: the forecast depends on it and on the programme only
    expect(forecastFor(store, JSON.parse(JSON.stringify(trace)))).toEqual(fc)
    // a simulation whose future is different (a surge that starts after the moment forecast from) gives the same forecast
    const other = controlStore()
    setControl(other, { surges: [{ id: 's', sector_id: 'sector-1', started_at: at(20, 0).toISOString(), strength: 0.5 }] })
    expect(forecastFor(other, telemetryTrace(other, NOW))).toEqual(fc)
  })

  it('are pentru fiecare sector, poartă și bar valori la 15, 30 și 60 de minute, cu bandă și bază', () => {
    const fc = forecastFor(store, trace)
    expect(fc.sectors.length).toBeGreaterThan(0)
    for (const p of [...fc.sectors, ...fc.gates, ...fc.bars]) {
      expect(p.points.map((x) => x.h)).toEqual([15, 30, 60])
      for (const x of p.points) {
        expect(x.low).toBeLessThanOrEqual(x.value)
        expect(x.high).toBeGreaterThanOrEqual(x.value)
      }
      expect(['programme', 'trend', 'mixed']).toContain(p.basis)
    }
    // the band widens with the horizon
    const s = fc.sectors[0]
    expect(s.points[2].high - s.points[2].low).toBeGreaterThan(s.points[0].high - s.points[0].low)
  })

  it('o scenă care urmează să înceapă ridică sectorul ei pe baza programului', () => {
    const early = forecastFor(store, telemetryTrace(store, at(17, 0)))
    expect(early.sectors.some((s) => s.basis !== 'trend')).toBe(true)
  })

  it('eroarea față de ce face apoi simularea, în două momente: sub 15 puncte la 30 de minute', () => {
    for (const when of [at(17, 0), at(19, 30)]) {
      const fc = forecastFor(store, telemetryTrace(store, when))
      const later = telemetryAt(store, new Date(when.getTime() + 30 * 60_000))
      const err = fc.sectors.reduce((n, s) => n + Math.abs((s.points[1].value) - (later.sectors.find((x) => x.id === s.id)?.fill ?? 0)), 0) / fc.sectors.length
      expect(err).toBeLessThan(0.15)
    }
  })

  it('pe toată ziua: mai bună decât „rămâne cum e” la fiecare orizont, iar banda cuprinde realitatea de cele mai multe ori', () => {
    for (const hz of [15, 30, 60] as const) {
      let n = 0
      let inside = 0
      let err = 0
      let persist = 0
      for (let m = 15 * 60; m <= 28 * 60; m += 20) {
        const now = at(Math.floor(m / 60), m % 60)
        const tr = telemetryTrace(store, now)
        const cur = tr[tr.length - 1]
        const fc = forecastFor(store, tr)
        const actual = telemetryAt(store, new Date(now.getTime() + hz * 60_000))
        for (const p of fc.sectors) {
          const pt = p.points.find((x) => x.h === hz)!
          const a = actual.sectors.find((x) => x.id === p.id)!.fill
          n++
          if (a >= pt.low && a <= pt.high) inside++
          err += Math.abs(pt.value - a)
          persist += Math.abs((cur.sectors.find((x) => x.id === p.id)?.fill ?? 0) - a)
        }
      }
      expect(err / n, `mae +${hz}`).toBeLessThan(persist / n)
      expect(inside / n, `coverage +${hz}`).toBeGreaterThan(0.75)
    }
  })

  it('valueAt și crossing: minutul în care pragul e trecut', () => {
    const p = { id: 'x', basis: 'trend' as const, now: 0.5, points: [{ h: 15 as const, value: 0.7, low: 0.6, high: 0.8 }, { h: 30 as const, value: 0.9, low: 0.8, high: 1 }, { h: 60 as const, value: 0.9, low: 0.8, high: 1 }] }
    expect(valueAt(p, 0)).toBe(0.5)
    expect(valueAt(p, 15)).toBeCloseTo(0.7)
    expect(crossing(p, 0.8, 'above')?.minutes).toBe(23)
    expect(crossing({ ...p, now: 0.95 }, 0.8, 'above')).toBeNull()
  })

  it('cu istoric prea scurt dă o linie plată, fără să cadă', () => {
    const one = [trace[trace.length - 1]]
    const fc = forecast({ history: one, acts: [], minute: 1170, ground: { sector_stage: {}, bar_sector: {} } })
    expect(fc.sectors[0].points[2].value).toBeCloseTo(one[0].sectors[0].fill, 1)
  })
})

describe('alertele „urmează”', () => {
  const store = controlStore()
  const view = controlView(store, NOW, ALL_SCOPE, null)

  it('sunt un fel separat: nu intră în probleme și nu se numără în „Probleme deschise”', () => {
    expect(view.predictive.length).toBeGreaterThan(0)
    expect(view.issues.every((i) => !i.key.startsWith('urmeaza:'))).toBe(true)
    expect(view.counters.issues.value).not.toMatch(/urmeaz/)
    expect(view.counters.issues.value).toBe(issueCountText(view.issues.filter((i) => i.progress?.stage !== 'rezolvat')))
  })

  it('au ce, când, banda, acțiunea recomandată și oamenii liberi cei mai apropiați', () => {
    const a = view.predictive[0]
    expect(a.eta_min).toBeGreaterThan(0)
    expect(a.eta_min).toBeLessThanOrEqual(60)
    expect(a.low).toBeLessThanOrEqual(a.expected)
    expect(a.high).toBeGreaterThanOrEqual(a.expected)
    expect(a.action?.label).toMatch(/Trimite/)
    expect(a.nearest.length).toBeGreaterThan(0)
    expect(a.nearest.every((p) => p.walk_seconds >= 0)).toBe(true)
    expect(a.headline).toMatch(/În aproximativ \d+ min/)
  })

  it('cu cursorul în afara lui „acum” nu se poate accepta nimic', () => {
    const v = controlView(store, NOW, ALL_SCOPE, null, null, resolveCursor(store, NOW, at(19, 0)))
    expect(v.predictive.every((a) => !a.can_accept)).toBe(true)
  })

  it('acceptarea trece prin codul acțiunilor, cu decizia „la recomandarea prognozei”, fără problemă scrisă', () => {
    const s = controlStore()
    const alert = controlView(s, NOW, ALL_SCOPE, null).predictive[0]
    const found = alertFor(s, NOW, ALL_SCOPE, null, telemetryTrace(s, NOW), alert.key)!
    const r = acceptForecast(s, alert.key, found.issue.chain.decides!.id, NOW, ALL_SCOPE, null)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    const decision = s.decisions.get(r.value.decision_id)!
    expect(JSON.stringify(decision)).toContain('la recomandarea prognozei')
    expect(r.value.task_ids.length).toBeGreaterThan(0)
    const later = controlView(s, new Date(NOW.getTime() + 5_000), ALL_SCOPE, null)
    expect(later.placements.some((p) => p.moving_from !== null)).toBe(true)
    expect(later.issues.some((i) => i.key === alert.key)).toBe(false)
    expect(s.journal.all().some((e) => e.type === 'control.issue_opened' && e.data.issue_key === alert.key)).toBe(false)
  })

  it('o cheie care nu e o alertă, sau o alertă din altă parte a organizației, nu se acceptă', () => {
    const s = controlStore()
    const alert = controlView(s, NOW, ALL_SCOPE, null).predictive.find((a) => a.kind === 'sector')!
    expect(acceptForecast(s, 'urmeaza:sector:nu-exista', 'F47', NOW, ALL_SCOPE, null).ok).toBe(false)
    const bars = scopeOf(s, 'F60')!
    expect(acceptForecast(s, alert.key, 'F60', NOW, bars, 'F60').ok).toBe(false)
  })

  it('un post vede doar alertele locurilor lui; fără sesiune nu există nimic (scop gol)', () => {
    const crowd = controlView(store, NOW, scopeOf(store, 'F47')!, 'F47')
    const bars = controlView(store, NOW, scopeOf(store, 'F60')!, 'F60')
    expect(bars.predictive.every((a) => a.kind === 'bar')).toBe(true)
    expect(bars.forecast.sectors).toHaveLength(0)
    expect(crowd.forecast.sectors.length).toBeGreaterThan(0)
    expect(crowd.forecast.sectors.length).toBeLessThanOrEqual(view.forecast.sectors.length)
    expect(JSON.stringify(bars.accuracy)).not.toMatch(/sector-/)
  })
})

describe('ziua întreagă pentru cronologie', () => {
  const store = controlStore()
  it('cadrele sunt telemetria însăși: același număr ca la citirea directă a instantului', () => {
    const f = dayFrames(store, NOW, ALL_SCOPE)
    for (const k of [10, 60, 120, 200]) {
      const t = telemetryAt(store, new Date(f.t[k]))
      expect(f.inside[k]).toBe(t.totals.inside)
      expect(f.fill[k]).toEqual(f.sector_ids.map((id) => Math.round((t.sectors.find((s) => s.id === id)?.fill ?? 0) * 1000) / 1000))
    }
    expect(JSON.stringify(f).length).toBeLessThan(120_000)
  })

  it('un post primește doar sectoarele și porțile lui', () => {
    const f = dayFrames(store, NOW, scopeOf(store, 'F60')!)
    expect(f.sector_ids).toEqual([])
    const all = dayFrames(store, NOW, ALL_SCOPE)
    expect(all.sector_ids.length).toBeGreaterThan(0)
  })

  it('în Live nu există viitor: fără cadre, cu ziua până la „acum”', () => {
    const live = controlStore()
    writeIngest(live, { source: 'live' })
    const d = dayView(live, NOW, ALL_SCOPE)
    expect(d.frames).toBeNull()
    expect(d.source).toBe('live')
    expect(Date.parse(d.end)).toBeLessThanOrEqual(NOW.getTime())
  })

  it('programul apare pe scene, în minute de la 12:00', () => {
    const d = dayView(store, NOW, ALL_SCOPE)
    expect(d.sets.length).toBeGreaterThan(5)
    expect(d.sets.every((s) => s.to > s.from)).toBe(true)
  })
})

describe('redarea unei probleme', () => {
  const s = controlStore()
  setControl(s, { surges: [{ id: 's', sector_id: 'sector-1', started_at: at(23, 30).toISOString(), strength: 0.3 }] })
  const T = at(23, 45)
  const issue = controlView(s, T, ALL_SCOPE, null).issues.find((i) => i.key === 'sector_aglomerat:sector-1')!
  for (const a of ['trimite_echipa', 'deschide_trecere', 'anunt', 'volum_redus']) takeAction(s, issue.key, a, issue.act_as as string, T)

  it('o problemă deschisă se redă de la început până acum, cu decizia ca semn', () => {
    const r = issueReplay(s, T, ALL_SCOPE, issue.key)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(Date.parse(r.value.from)).toBeLessThan(Date.parse(issue.since))
    expect(r.value.to).toBe(T.toISOString())
    expect(r.value.resolved).toBe(false)
    expect(r.value.markers.some((m) => m.kind === 'decision' && m.decision_id)).toBe(true)
  })

  it('o problemă rezolvată se redă până la rezolvare, cu sosirea oamenilor și rezolvarea ca semne', () => {
    const done = new Date(T.getTime() + 10 * 60_000)
    expect(settleControl(s, done)).toBeGreaterThan(0)
    const r = issueReplay(s, new Date(done.getTime() + 60_000), ALL_SCOPE, issue.key)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.value.resolved).toBe(true)
    expect(Date.parse(r.value.to)).toBeLessThanOrEqual(done.getTime() + 3 * 60_000)
    expect(r.value.markers.map((m) => m.kind)).toEqual(expect.arrayContaining(['decision', 'arrived', 'resolved']))
    expect(issueSpans(s, done, ALL_SCOPE).some((x) => x.key === issue.key && x.end !== null)).toBe(true)
  })

  it('doar ce poate vedea sesiunea; citirea nu scrie', () => {
    const bars = scopeOf(s, 'F60')!
    expect(issueReplay(s, T, bars, issue.key).ok).toBe(false)
    const c = countedStore()
    c.reset()
    issueReplay(c.store, T, ALL_SCOPE, issue.key)
    expect(c.changes()).toBe(0)
  })
})
