import { describe, expect, it } from 'vitest'
import { issuesAt } from '../../src/domain/control/issues'
import { programmeReadings } from '../../src/domain/control/programme-issues'
import { instantOf } from '../../src/domain/control/programme'
import { controlView } from '../../src/domain/control/view'
import { ALL_SCOPE, scopeOf } from '../../src/domain/control/scope'
import { telemetryAt } from '../../src/domain/control/telemetry'
import { controlStore, countedStore } from './helpers'

const store = controlStore()
const when = (d: number, h: number, m = 0): Date => instantOf(`2026-07-${String(d).padStart(2, '0')}`, h * 60 + m)
const find = (kind: string, d: Date) => issuesAt(store, d).find((i) => i.kind === kind)

describe('problemele care vin din program', () => {
  it('coadă la intrarea de nord în ora dinaintea primului set de pe scena mare, și numai atunci', () => {
    const inside = find('coada_inainte_de_scena', when(9, 17, 30))
    expect(inside).toBeDefined()
    expect(inside?.work_point_id).toBe('poarta-1')
    expect(inside?.headline).toContain('18:00')
    expect(inside?.chain.noticed_by).not.toBeNull()
    expect(inside?.chain.decides).not.toBeNull()
    expect(inside?.chain.coordinates_with.length).toBeGreaterThan(0)
    expect(inside?.suggested_actions.map((a) => a.kind)).toContain('deschide_culoar')
    expect(find('coada_inainte_de_scena', when(9, 16, 30))).toBeUndefined()
    expect(find('coada_inainte_de_scena', when(9, 18, 5))).toBeUndefined()
    // pe 8 iulie scena mare nu are program: nimic de așteptat
    expect(find('coada_inainte_de_scena', when(8, 17, 30))).toBeUndefined()
  })

  it('sectorul scenei mari, urmărit mai strâns în ultimele două seturi ale nopții', () => {
    // joi: Yny Sebi 03:40 și IDK 04:20 sunt ultimele două de pe scena mare
    const late = find('sector_final_noapte', when(9, 28, 30))
    expect(late?.work_point_id).toBe('sector-1')
    expect(late?.headline).toContain('ultimele două seturi')
    expect(late?.headline).toContain('03:40')
    // înainte de ele, nu
    expect(find('sector_final_noapte', when(9, 26, 0))).toBeUndefined()
    // locul problemei obișnuite de sector e luat de cea din program, nu apar două
    expect(issuesAt(store, when(9, 28, 30)).filter((i) => i.work_point_id === 'sector-1' && (i.kind === 'sector_aglomerat' || i.kind === 'sector_final_noapte'))).toHaveLength(1)
  })

  it('fluxuri care se încrucișează când două scene se termină la mai puțin de 10 minute una de alta', () => {
    const t = (d: Date) => telemetryAt(store, d)
    let hit: Date | null = null
    for (let m = 14 * 60; m < 30 * 60 && !hit; m += 5) {
      const d = instantOf('2026-07-09', m)
      if (programmeReadings(store, d, t(d)).some((r) => r.kind === 'fluxuri_incrucisate')) hit = d
    }
    expect(hit).not.toBeNull()
    const issue = find('fluxuri_incrucisate', hit as Date)!
    expect(issue.headline).toContain('se termină aproape deodată')
    expect(issue.headline).toContain('estimat')
    expect(issue.severity).toBeGreaterThanOrEqual(1)
    expect(issue.chain.noticed_by).not.toBeNull()
    expect(issue.chain.first_responder).not.toBeNull()
    expect(issue.chain.decides).not.toBeNull()
    expect(issue.suggested_actions.length).toBeGreaterThan(0)
  })

  it('trec prin aceleași reguli de domeniu: crowd management le vede, barurile nu', () => {
    const d = when(9, 17, 30)
    const crowd = controlView(store, d, scopeOf(store, 'F47')!, 'F47')
    const bars = controlView(store, d, scopeOf(store, 'F60')!, 'F60')
    const all = controlView(store, d, ALL_SCOPE, null)
    expect(all.issues.some((i) => i.kind === 'coada_inainte_de_scena')).toBe(true)
    expect(bars.issues.some((i) => i.kind === 'coada_inainte_de_scena')).toBe(false)
    expect(crowd.issues.length).toBeLessThanOrEqual(all.issues.length)
  })

  it('o problemă din program poate fi tratată ca oricare alta și cititorul nu scrie nimic', () => {
    const c = countedStore()
    const d = when(9, 17, 30)
    c.reset()
    issuesAt(c.store, d)
    controlView(c.store, d, ALL_SCOPE, null)
    expect(c.changes()).toBe(0)
  })
})
