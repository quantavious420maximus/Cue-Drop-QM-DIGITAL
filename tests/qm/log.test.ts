import { describe, expect, it } from 'vitest'
import { appendLog, cleanText, LOG_MAX, logCsv, NO_ANSWER, readLog } from '../../src/domain/qm/log'
import { previewReset } from '../../src/domain/reset'
import { controlStore, NIGHT } from './helpers'

const entry = (n: number, extra = {}) => ({ who: 'Organizator', question: `q${n}`, answer: 'a', tools: ['open_issues'], outcomes: ['answered' as const], reason: null, lang: 'ro' as const, brain: 'local' as const, ...extra })

describe('jurnalul QM', () => {
  it('ține ultimele 500 și spune câte s-au șters', () => {
    const s = controlStore()
    for (let i = 0; i < LOG_MAX + 7; i++) appendLog(s, entry(i), NIGHT)
    const log = readLog(s)
    expect(log.entries).toHaveLength(LOG_MAX)
    expect(log.dropped).toBe(7)
    expect(log.entries[0].question).toBe('q7')
  })
  it('nu păstrează adrese de e-mail sau numere de telefon', () => {
    const s = controlStore()
    appendLog(s, entry(1, { question: 'scrie-i lui ion@example.com sau sună 0722 123 456', answer: 'ok' }), NIGHT)
    const e = readLog(s).entries[0]
    expect(e.question).not.toMatch(/@/)
    expect(e.question).toMatch(/\[e-mail\]/)
    expect(e.question).not.toMatch(/123 456/)
    expect(cleanText('x'.repeat(2000)).length).toBeLessThanOrEqual(600)
  })
  it('„fără răspuns” prinde refuzurile și lipsa datelor; CSV-ul protejează formulele', () => {
    const s = controlStore()
    appendLog(s, entry(1, { outcomes: ['no_data'] }), NIGHT)
    appendLog(s, entry(2, { question: '=1+1' }), NIGHT)
    const all = readLog(s).entries
    expect(all.filter(NO_ANSWER)).toHaveLength(1)
    expect(logCsv(all)).toContain("'=1+1")
  })
  it('intră în resetare: după „Pornește de la zero” jurnalul e gol', () => {
    const s = controlStore()
    appendLog(s, entry(1), NIGHT)
    const p = previewReset(s, NIGHT)
    expect(p.rows.some((r) => r.group === 'control' && r.erased > 0)).toBe(true)
  })
})
