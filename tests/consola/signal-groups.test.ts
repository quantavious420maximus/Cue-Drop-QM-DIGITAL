import { describe, expect, it } from 'vitest'
import { alertItems } from '../../src/components/incident/desk-data'
import { groupSignals, rowCounts, rowSignals } from '../../src/domain/consola/signal-groups'
import { daySummaryOf } from '../../src/domain/consola/summary'
import { signalsToday } from '../../src/domain/consola/signals'
import { controlState, writeControl } from '../../src/domain/control/state'
import type { Decision } from '../../src/domain/structura/types'
import { createMemoryStore } from '../../src/domain/store'
import { translate, translator } from '../../src/lib/i18n'
import { trSignal } from '../../src/lib/i18n/glossary-signals'

const NOW = new Date('2026-07-09T18:00:00.000Z')
const TITLE = 'Mergi la Zona Beach, Please! Stage și ajută la degajarea fluxului'

/** One decision of Event Control that sent `n` people (a task each, `late` of them past the deadline), and one task nobody's decision claims. */
function store(n: number, late: number) {
  const s = createMemoryStore()
  const ids: string[] = []
  for (let i = 0; i < n; i++) {
    const id = `task:control-sarcina-${i + 1}`
    s.tasks.set(id, { id, title: TITLE, owner: `Agent securitate, Persoana ${i + 1}`, due_at: i < late ? '2026-07-09T17:00' : '2026-07-09T19:00', source: {}, status: 'de_facut', work_point_id: 'sector-1' })
    ids.push(id)
  }
  s.tasks.set('task:alone', { id: 'task:alone', title: 'Verifică gardurile', owner: 'Producție', due_at: '2026-07-10T09:00', source: {}, status: 'de_facut' })
  s.decisions.set('decision:7', { id: 'decision:7', what: 'Zona Beach, Please! Stage: incident raportat din teren', where_work_point_id: 'sector-1' } as Decision)
  writeControl(s, { ...controlState(s), handled: [{ key: 'raport_incident:sector-1', kind: 'raport_incident', work_point_id: 'sector-1', action: 'trimite_echipa', decision_id: 'decision:7', by_post_id: 'post:x', at: NOW.toISOString(), resolved_at: null, task_ids: ids }] } as never)
  return s
}

describe('„Ce arde azi”: sarcinile unei hotărâri stau într-un rând (UX-007)', () => {
  it('cinci agenți trimiși de o hotărâre sunt un rând cu cinci oameni sub el; sarcina fără hotărâre rămâne rând separat', () => {
    const s = store(5, 2)
    const signals = signalsToday(s, NOW)
    const rows = groupSignals(s, signals)
    const groups = rows.filter((r) => r.kind === 'group')
    expect(groups).toHaveLength(1)
    const g = groups[0]
    if (g.kind !== 'group') throw new Error('group expected')
    expect(g.children).toHaveLength(5)
    expect(g).toMatchObject({ decision_id: 'decision:7', title: TITLE, severity: 3, late: 2, href: '/consola/decizii?punct=sector-1', what: 'Zona Beach, Please! Stage: incident raportat din teren' })
    // every person keeps their own state and deadline
    expect(g.children.map((c) => c.severity).sort()).toEqual([2, 2, 2, 3, 3])
    expect(rows.some((r) => r.kind === 'single' && r.signal.id === 'logistica:sarcina:task:alone')).toBe(true)
    // the figures count the rows a person reads and the tasks of people apart: 2 issues, 6 tasks
    expect(rowCounts(rows)).toMatchObject({ issues: 2, tasks: 6, grouped: 1 })
    expect(rowCounts(rows).bySeverity).toEqual({ 1: 0, 2: 1, 3: 1 })
  })

  it('rezumatul zilei numără rândurile listei, nu sarcinile fiecărui om', async () => {
    const s = store(5, 2)
    expect(rowSignals(s, signalsToday(s, NOW))).toHaveLength(2)
    expect((await daySummaryOf(s, NOW)).text).toMatch(/^Azi sunt 2 semnale/)
  })

  it('o hotărâre cu o singură sarcină deschisă rămâne un rând obișnuit, iar ordinea listei se păstrează', () => {
    const s = store(1, 0)
    const signals = signalsToday(s, NOW)
    const rows = groupSignals(s, signals)
    expect(rows.every((r) => r.kind === 'single')).toBe(true)
    expect(rows.map((r) => (r.kind === 'single' ? r.signal.id : ''))).toEqual(signals.map((x) => x.id))
  })

  it('titlul sarcinii are engleză, iar pagina nu mai scrie termenul de două ori și numește regula, nu cheia ei', () => {
    expect(trSignal('en', TITLE)).toBe('Go to Zona Beach, Please! Stage and help clear the flow')
    expect(trSignal('en', `Sarcină întârziată: ${TITLE}`)).toBe('Overdue task: Go to Zona Beach, Please! Stage and help clear the flow')
    const s = store(5, 2)
    const t = translator('ro')
    const rows = alertItems(s, signalsToday(s, NOW), 'ro', t)
    expect(rows[0].tasks).toHaveLength(5)
    expect(rows[0].tasks?.every(task => task.deadline.match(/Termen:/g)?.length === 1)).toBe(true)
    expect(rows[1].detail.match(/Termen:/g)).toHaveLength(1)
    const [rule] = alertItems(s, [{ id: 'juridic:conflict:example', source: 'juridic', severity: 3, title: 'Cheie', detail: '', rule_key: 'checkin.fee', href: '/consola/juridic', due_at: null }], 'ro', t)
    expect(rule.title).toBe('Taxă: check-in')
    expect(translate('ro', 'sem.conflict', { name: 'Taxă: check-in' })).toBe('Contradicție · Taxă: check-in')
    expect(translate('en', 'sem.group.from', { what: 'x' })).toBe('Decision from Event Control: x')
  })
})
