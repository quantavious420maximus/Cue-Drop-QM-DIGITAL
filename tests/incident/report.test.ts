import { describe, expect, it } from 'vitest'
import { signalsToday } from '../../src/domain/consola/signals'
import { artistView } from '../../src/domain/incident/artist-view'
import { getReport, listReports, openReportOf, reportFromArtist } from '../../src/domain/incident/report'
import { minutesText } from '../../src/domain/incident/types'
import { actSlug } from '../../src/domain/logistica/acts'
import { MOVABLE_SLOT } from '../../src/domain/logistica/seed'
import { list } from '../../src/domain/journal'
import { fullStore, NOW } from '../integration/helpers'

const ACT = 'trupa-nisipul-canta'

describe('raportul artistului', () => {
  it('actul din legătură se găsește după numele din program', () => {
    expect(actSlug('Trupa Nisipul Cântă')).toBe(ACT)
    expect(actSlug('  Fanfara Lunii Plate!! ')).toBe('fanfara-lunii-plate')
  })

  it('o întârziere se păstrează cu minutele, intervalul actului și jurnal artist.reported', () => {
    const s = fullStore()
    const r = reportFromArtist(s, { act: ACT, kind: 'intarziere', minutes: 120, note: ' Ne prinde ploaia. ' }, NOW)
    if (!r.ok) throw new Error(r.errors[0].message)
    expect(r.value).toMatchObject({ act: ACT, act_name: 'Trupa Nisipul Cântă', slot_id: MOVABLE_SLOT, kind: 'intarziere', minutes: 120, reason: null, note: 'Ne prinde ploaia.', status: 'nou', decision: null, created_at: NOW.toISOString() })
    expect(getReport(s, r.value.id)).toEqual(r.value)
    const events = list(s, { type: 'artist.reported' })
    expect(events).toHaveLength(1)
    expect(events[0].data).toMatchObject({ report_id: r.value.id, act: ACT, kind: 'intarziere', minutes: 120 })
  })

  it('o anulare cere un motiv din listă; o întârziere cere minute reale; actul trebuie să existe', () => {
    const s = fullStore()
    const bad = [
      { act: ACT, kind: 'anulare' },
      { act: ACT, kind: 'anulare', reason: 'vreme' },
      { act: ACT, kind: 'intarziere' },
      { act: ACT, kind: 'intarziere', minutes: 2 },
      { act: ACT, kind: 'intarziere', minutes: 1000 },
      { act: ACT, kind: 'intarziere', minutes: 12.5 },
      { act: ACT, kind: 'plecat', minutes: 10 },
      { act: 'nu-exista', kind: 'intarziere', minutes: 30 },
      { act: ACT, kind: 'intarziere', minutes: 30, note: 'x'.repeat(301) },
    ]
    for (const input of bad) expect(reportFromArtist(s, input, NOW).ok, JSON.stringify(input)).toBe(false)
    expect(listReports(s)).toEqual([])
    expect(reportFromArtist(s, { act: ACT, kind: 'anulare', reason: 'sanatate' }, NOW).ok).toBe(true)
  })

  it('un mesaj nou îl înlocuiește pe cel la care organizatorul n-a răspuns, dar nu pe unul cu hotărâre', () => {
    const s = fullStore()
    const first = reportFromArtist(s, { act: ACT, kind: 'intarziere', minutes: 30 }, NOW)
    const second = reportFromArtist(s, { act: ACT, kind: 'anulare', reason: 'transport' }, new Date(NOW.getTime() + 1000))
    if (!first.ok || !second.ok) throw new Error('report')
    expect(listReports(s).map((r) => r.id)).toEqual([second.value.id])
    expect(openReportOf(s, ACT)?.kind).toBe('anulare')
    s.reports.set(second.value.id, { ...second.value, status: 'in_lucru' })
    expect(reportFromArtist(s, { act: ACT, kind: 'intarziere', minutes: 30 }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'ALREADY_DECIDED' }] })
    s.reports.set(second.value.id, { ...second.value, status: 'rezolvat' })
    expect(reportFromArtist(s, { act: ACT, kind: 'intarziere', minutes: 30 }, NOW).ok).toBe(true)
  })

  it('un raport nou e semnalul cu gravitatea 3 din vârful listei „Ce arde azi”, cu legătură la pagina incidentului', () => {
    const s = fullStore()
    const before = signalsToday(s, NOW)
    expect(before.some((x) => x.severity === 3)).toBe(true) // contradicția de vârstă, deja acolo
    const r = reportFromArtist(s, { act: ACT, kind: 'anulare', reason: 'transport' }, NOW)
    if (!r.ok) throw new Error('report')
    const top = signalsToday(s, NOW)[0]
    expect(top).toMatchObject({ id: `incident:${r.value.id}`, severity: 3, source: 'logistica', href: `/consola/incident/${r.value.id}` })
    expect(top.title).toBe('Trupa Nisipul Cântă nu mai poate ajunge')
    const late = reportFromArtist(fullStore(), { act: ACT, kind: 'intarziere', minutes: 120 }, NOW)
    expect(late.ok).toBe(true)
  })

  it('minutele se scriu cum le numără românii', () => {
    expect([1, 5, 19, 20, 30, 100, 120].map(minutesText)).toEqual(['1 minut', '5 minute', '19 minute', '20 de minute', '30 de minute', '100 de minute', '120 de minute'])
  })
})

describe('pagina artistului: datele', () => {
  it('programul, drumul, sarcinile, materialele și fanii vin din celelalte funcții', () => {
    const s = fullStore()
    const v = artistView(s, ACT, NOW)
    if (!v) throw new Error('view')
    expect(v.name).toBe('Trupa Nisipul Cântă')
    expect(v.slots.map((x) => x.id)).toEqual([MOVABLE_SLOT])
    expect(v.transports.map((t) => t.id).sort()).toEqual(['transport:08-retur', 'transport:08-tur'])
    expect(v.transports[0].supplier).toBe('Autocare Fictive SRL')
    expect(v.tasks).toHaveLength(3)
    expect(v.tasks.every((t) => t.due_at.startsWith('2027-07-08'))).toBe(true)
    expect(v.fans.materials.map((m) => m.title)).toEqual(['Interviu cu Trupa Nisipul Cântă (exemplu)'])
    expect(v.fans.clips).toBeGreaterThan(0)
    expect(v.fans.total_views).toBeGreaterThan(0)
    expect(v.fans.top.length).toBeLessThanOrEqual(5)
    expect(v.fans.top.map((t) => t.views)).toEqual([...v.fans.top.map((t) => t.views)].sort((a, b) => b - a))
    expect(v.fans.top.reduce((n, t) => n + t.views, 0)).toBeLessThanOrEqual(v.fans.total_views)
    expect(typeof v.fans.prize_holder).toBe('string') // locul 1 din clasament are „timp cu artistul preferat”
  })

  it('un act care nu e în program nu are pagină; un act fără material are zero vizualizări, nu cifre inventate', () => {
    const s = fullStore()
    expect(artistView(s, 'nu-exista', NOW)).toBeNull()
    const other = artistView(s, 'fanfara-lunii-plate', NOW)
    expect(other?.fans).toMatchObject({ materials: [], total_views: 0, clips: 0, top: [] })
  })
})
