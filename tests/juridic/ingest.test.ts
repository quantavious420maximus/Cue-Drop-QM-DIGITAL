import { beforeEach, describe, expect, it } from 'vitest'
import { confirmRule, ingestDocument, pendingRules, rejectRule } from '../../src/domain/juridic/ingest'
import { patternExtractor } from '../../src/domain/juridic/pattern-extractor'
import type { Extractor } from '../../src/domain/juridic/types'
import { list } from '../../src/domain/journal'
import { activeRulesAt, listRules } from '../../src/domain/spine/rules'
import { createMemoryStore, type Store } from '../../src/domain/store'

const now = new Date('2026-12-01T10:00:00Z')
const text = 'Taxa de check-in este de 75 RON pe bilet.\nCerere de rambursare în termen de 14 zile.'

let s: Store
beforeEach(() => {
  s = createMemoryStore()
})

describe('ingestDocument', () => {
  it('respinge propoziția-sursă inexistentă', async () => {
    const lying: Extractor = {
      extract: async () => [
        { key: 'checkin.fee', statement: 'x', value: '1', valid_from: null, valid_to: null, source_sentence: 'Propoziție inventată.' },
        { key: 'checkin.fee', statement: 'x', value: '75 RON', valid_from: null, valid_to: null, source_sentence: 'Taxa de   check-in este de 75 RON\npe bilet.' },
      ],
    }
    const r = await ingestDocument(s, { name: 'Doc', text, dataset: 'inventat' }, lying, now)
    if (!r.ok) throw new Error('expected ok')
    expect(r.value.rejected).toHaveLength(1)
    expect(r.value.rejected[0].reason).toBe('SOURCE_NOT_FOUND')
    expect(r.value.accepted).toHaveLength(1)
    expect(s.documents.size).toBe(1)
    expect(list(s, { type: 'document.uploaded' })).toHaveLength(1)
    expect(list(s, { type: 'rule.extracted' })).toHaveLength(1)
  })

  it('regulile neconfirmate nu sunt active', async () => {
    const r = await ingestDocument(s, { name: 'Doc', text, dataset: 'inventat' }, patternExtractor, now)
    expect(r.ok && r.value.accepted.length).toBe(2)
    expect(listRules(s).every((x) => x.confirmed_by === null)).toBe(true)
    expect(activeRulesAt(s, 'checkin.fee', now)).toHaveLength(0)
    expect(pendingRules(s)).toHaveLength(2)
  })

  it('confirmarea activează regula', async () => {
    await ingestDocument(s, { name: 'Doc', text, dataset: 'inventat' }, patternExtractor, now)
    const rule = pendingRules(s).find((x) => x.key === 'checkin.fee')!
    const c = confirmRule(s, rule.id, 'jurist:demo', now)
    expect(c.ok && c.value.confirmed_by).toBe('jurist:demo')
    expect(activeRulesAt(s, 'checkin.fee', now)).toHaveLength(1)
    expect(pendingRules(s)).toHaveLength(1)
    expect(list(s, { type: 'rule.confirmed' })).toHaveLength(1)
  })

  it('respingerea șterge regula și scrie în jurnal', async () => {
    await ingestDocument(s, { name: 'Doc', text, dataset: 'inventat' }, patternExtractor, now)
    const rule = pendingRules(s)[0]
    expect(rejectRule(s, rule.id, 'jurist:demo', now).ok).toBe(true)
    expect(s.rules.has(rule.id)).toBe(false)
    expect(list(s, { type: 'rule.rejected' })).toHaveLength(1)
  })

  it('ID necunoscut întoarce eroare, nu aruncă', () => {
    expect(confirmRule(s, 'nope', 'x', now)).toMatchObject({ ok: false, errors: [{ code: 'RULE_NOT_FOUND' }] })
    expect(rejectRule(s, 'nope', 'x', now)).toMatchObject({ ok: false, errors: [{ code: 'RULE_NOT_FOUND' }] })
  })

  it('text sau nume gol dă eroare', async () => {
    const r = await ingestDocument(s, { name: ' ', text: '', dataset: 'real' }, patternExtractor, now)
    expect(r).toMatchObject({ ok: false })
  })
})
