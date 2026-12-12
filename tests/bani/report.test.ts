import { describe, expect, it } from 'vitest'
import { reportFacts, templateReport } from '../../src/domain/bani/report'
import { composeReport, REPORT_MAX_TOKENS, REPORT_PER_HOUR, REPORT_TIMEOUT_MS } from '../../src/domain/bani/report-text'
import { BRIEF_MAX_TOKENS, BRIEF_PER_HOUR, BRIEF_TIMEOUT_MS } from '../../src/domain/control/brief-text'
import type { ClaudeLike } from '../../src/domain/qm/claude'
import { ungroundedNumbers } from '../../src/domain/qm/grounding'
import { at, controlStore } from '../control/helpers'

const NOW = at(22, 14)
const store = controlStore()
const facts = reportFacts(store, NOW)

const fake = (text: string, onCall?: (body: unknown, opts: unknown) => void): ClaudeLike => ({
  messages: { create: async (body, opts) => { onCall?.(body, opts); return { stop_reason: 'end_turn', content: [{ type: 'text', text }] } as never } },
})

describe('faptele raportului', () => {
  it('au prezența pe cele cinci zile, problemele, trimiterile, banii și lecțiile', () => {
    expect(facts.source).toBe('simulator')
    expect(facts.attendance.days).toHaveLength(5)
    expect(facts.attendance.total_entered).toBeGreaterThan(0)
    expect(facts.attendance.days.find((d) => d.state === 'in_curs')?.peak_inside).toBeGreaterThan(0)
    expect(facts.revenue.spend_lei).toBeGreaterThan(0)
    expect(facts.revenue.spend_lei_text).toMatch(/\d/)
    expect(facts.lessons.length).toBeGreaterThan(0)
    expect(facts.lessons.every((l) => /\d/.test(l))).toBe(true)
  })
  it('șablonul local folosește doar cifre din fapte, nu are linii lungi de pauză și spune că e simulat', () => {
    for (const when of [at(15, 0), NOW, at(25, 0)]) {
      const f = reportFacts(store, when)
      const text = templateReport(f)
      expect(text.length).toBeGreaterThan(120)
      expect(ungroundedNumbers(text, [f]), text).toEqual([])
      expect(text).not.toMatch(/[—–]/)
      expect(text).toMatch(/simulate/)
    }
  })
})

describe('rezumatul scris de Claude, cu cifrele verificate', () => {
  it('limitele sunt aceleași ca la brief', () => {
    expect(REPORT_MAX_TOKENS).toBe(BRIEF_MAX_TOKENS)
    expect(REPORT_PER_HOUR).toBe(BRIEF_PER_HOUR)
    expect(REPORT_TIMEOUT_MS).toBe(BRIEF_TIMEOUT_MS)
  })
  it('un text cu cifrele din fapte trece; cererea poartă modelul și limitele', async () => {
    const calls: { body: { model: string; max_tokens: number }; opts: { signal?: unknown } }[] = []
    const ok = `Au intrat ${facts.attendance.total_entered} de oameni și s-au încasat ${facts.revenue.spend_lei_text} de lei. Cifrele sunt simulate.`
    const r = await composeReport(facts, fake(ok, (body, opts) => calls.push({ body: body as never, opts: opts as never })))
    expect(r).toMatchObject({ source: 'claude', model_calls: 1, fallback_reason: null })
    expect(calls).toHaveLength(1)
    expect(calls[0].body.model).toBe('claude-sonnet-5-5')
    expect(calls[0].body.max_tokens).toBe(REPORT_MAX_TOKENS)
    expect(calls[0].opts.signal).toBeDefined()
  })
  it('o cifră inventată, un text gol, o eroare sau lipsa cheii duc la șablonul local', async () => {
    expect((await composeReport(facts, fake('Au intrat 7777777 de oameni.'))).fallback_reason).toBe('ungrounded_numbers')
    expect((await composeReport(facts, fake(''))).fallback_reason).toBe('empty')
    const boom: ClaudeLike = { messages: { create: async () => Promise.reject(new Error('rețea')) } }
    const failed = await composeReport(facts, boom)
    expect(failed).toMatchObject({ source: 'local', fallback_reason: 'model_error', label: 'rezumat local' })
    const none = await composeReport(facts, null)
    expect(none).toMatchObject({ source: 'local', fallback_reason: 'no_key', model_calls: 0 })
    expect(none.text).toBe(templateReport(facts))
  })
  it('liniile lungi de pauză din text devin virgule', async () => {
    const r = await composeReport(facts, fake(`Au intrat ${facts.attendance.total_entered} de oameni — a fost aglomerat.`))
    expect(r.source).toBe('claude')
    expect(r.text).not.toMatch(/[—–]/)
  })
})
