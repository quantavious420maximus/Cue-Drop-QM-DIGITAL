import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { DecideForm } from '../../src/app/consola/incident/[id]/forms'
import { decideAction } from '../../src/app/consola/incident/[id]/actions'
import { alertItems, journalItem } from '../../src/components/incident/desk-data'
import { elapsed, filterItems, logHref } from '../../src/components/incident/desk-model'
import { IncidentLink } from '../../src/components/incident/incident-link'
import { IncidentDesk } from '../../src/components/incident/incident-desk'
import { ALL_SCOPE } from '../../src/domain/control/scope'
import { controlState, writeControl } from '../../src/domain/control/state'
import type { HandledIssue } from '../../src/domain/control/types'
import { incidentLog, incidentRows } from '../../src/domain/siguranta/incident-log'
import { translator } from '../../src/lib/i18n'
import { fullStore, NOW, signals } from '../integration/helpers'

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams('t=2026-07-09T15:00:00Z&viteza=10&start=only-this-log'),
  usePathname: () => '/consola/semnale',
  useRouter: () => ({}),
}))
vi.mock('../../src/app/consola/incident/[id]/actions', () => ({ decideAction: vi.fn() }))

const t = translator('ro')

describe('Incidente și alerte', () => {
  it('afișează comparațiile pe carduri și păstrează documentele și rezumatul pentru deschiderea detaliilor', () => {
    const store = fullStore()
    const items = alertItems(store, signals(store), 'ro', t)
    const html = renderToStaticMarkup(createElement(IncidentDesk, { mode: 'alerts', items }, 'Rezumat de probă'))
    expect(html.match(/class="id-illustration"/g)).toHaveLength(items.length)
    expect(html).toContain('data-art="badge"')
    expect(html).toContain('data-art="payment"')
    expect(html).toContain('75 RON')
    expect(html).toContain('50 RON')
    expect(html).not.toContain('Rezumat de probă')
    for (const row of items) {
      for (const rule of row.rules ?? []) expect(html).not.toContain(rule.document)
    }
  })

  it('deschide cronologia din cardul de istoric și diferențiază departamentele cu același punct de lucru', () => {
    const store = fullStore()
    const dept = [...store.departments.values()][0]
    const entry = journalItem(store, {
      key: 'factura_restanta:' + dept.id, place: 'Comandă', title: 'Comandă: factură restantă', severity: 2,
      opened_at: NOW.toISOString(), closed_at: null, exercise: false,
    }, 'ro')
    const html = renderToStaticMarkup(createElement(IncidentDesk, { mode: 'log', items: [entry] }))
    expect(entry.metric).toBe(dept.name)
    expect(html).toContain('data-art="report"')
    expect(html).toContain('Factură restantă')
    expect(html).toContain('href="' + entry.href + '?t=')
  })

  it('caută fără diacritice în titlu și valori și combină sursa cu urgența', () => {
    const store = fullStore()
    const rows = alertItems(store, signals(store), 'ro', t)
    const result = filterItems(rows, 3, 'Juridic', '  TaXA  75 ')
    expect(result).toHaveLength(1)
    expect(result[0].title).toBe('Taxă: check-in')
    expect(result[0].href).toMatch(/^\/consola\/juridic#conflict-/)
    expect(filterItems(rows, 1, 'Juridic', 'taxa')).toHaveLength(0)
    expect(filterItems(rows, 'all', 'Clipuri', 'taxa')).toHaveLength(0)
    const english = alertItems(store, signals(store), 'en', translator('en'))
    expect(filterItems(english, 3, '', 'fee check-in')).toHaveLength(1)
    expect(filterItems(english, 3, '', '14 days')).toHaveLength(1)
  })

  it('încarcă episodul închis selectat, inclusiv pentru exportul CSV', () => {
    const store = fullStore()
    const h: HandledIssue = {
      key: 'raport_incident:sector-1', kind: 'raport_incident', work_point_id: 'sector-1',
      action: 'trimite_echipa', decision_id: 'decision:1', by_post_id: 'post:x', task_ids: [],
      at: '2026-11-26T08:00:00.000Z', resolved_at: '2026-11-26T08:20:00.000Z',
    }
    const again = { ...h, decision_id: 'decision:2', at: '2026-11-26T09:00:00.000Z', resolved_at: '2026-11-26T09:05:00.000Z' }
    writeControl(store, { ...controlState(store), handled: [h, again] })
    const rows = incidentRows(store, NOW, ALL_SCOPE).filter(row => row.key === h.key && row.closed_at)
    expect(rows).toHaveLength(2)
    const older = rows[1]
    const entry = journalItem(store, older, 'ro')
    expect(entry.href).toBe(logHref(older))
    expect(logHref(older, true)).toBe(entry.href.replace('?start=', '/csv?start='))
    const start = new URL(entry.href, 'http://localhost').searchParams.get('start')
    expect(start).toBe(older.opened_at)
    const log = incidentLog(store, NOW, ALL_SCOPE, h.key, start!)
    expect(log.ok && log.value.closed_at).toBe(h.resolved_at)
    expect(incidentLog(store, NOW, ALL_SCOPE, h.key, 'inexistent').ok).toBe(false)
    expect(filterItems([entry], 'open', '', '')).toEqual([])
    expect(filterItems([entry], 'closed', '', '')).toEqual([entry])
  })

  it('arată și secundele duratei la trecerea dintre zile', () => {
    expect(elapsed('2026-11-26T23:59:40Z', '2026-11-27T00:15:20Z', t)).toBe('15 min 40 s')
  })

  it('păstrează ceasul hărții între file și exclude parametrii incidentului din alte destinații', () => {
    const link = (href: string) => renderToStaticMarkup(createElement(IncidentLink, { href }, 'link'))
    expect(link('/consola/jurnal')).toContain('jurnal?t=2026-07-09T15%3A00%3A00Z&amp;viteza=10')
    expect(link('/control?loc=bar')).toContain('loc=bar&amp;t=')
    expect(link('/consola/semnale')).not.toContain('start=')
    expect(link('/consola/juridic#conflict-test')).toContain('href="/consola/juridic#conflict-test"')
  })

  it('afișează decizia și alegerile fanilor fără a trimite nimic la deschidere', () => {
    const option = { id: 'later', label: 'Amână concertul', sentence: 'Anunțăm noua oră.' }
    const html = renderToStaticMarkup(createElement(DecideForm, { reportId: 'r', options: [option], mustChoose: true }))
    expect(html).toContain('data-testid="only-option"')
    expect(html).toContain('data-testid="decide-summary"')
    expect(html.match(/type="checkbox"/g)).toHaveLength(3)
    expect(html.match(/checked=""/g)).toHaveLength(1)
    const empty = renderToStaticMarkup(createElement(DecideForm, { reportId: 'r', options: [], mustChoose: false }))
    expect(empty).toMatch(/<button[^>]*disabled/)
    expect(decideAction).not.toHaveBeenCalled()
  })
})
