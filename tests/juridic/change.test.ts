import { beforeEach, describe, expect, it } from 'vitest'
import { changeRule, previewRuleChange } from '../../src/domain/juridic/change'
import { list } from '../../src/domain/journal'
import { addRule } from '../../src/domain/spine/rules'
import { createMemoryStore, type Store } from '../../src/domain/store'
import type { Ticket } from '../../src/domain/types'

const now = new Date('2026-12-01T10:00:00Z')
const ticket = (n: number, sku: string, order: string): Ticket => ({
  entity_id: n, barcode: `B${n}`, order_increment_id: order, customer_email: 'a@example.test', name: sku, mapping_name: sku,
  status: 'valid', checkin_done: false, checkin_deadline: null, checkin_fee_amount: 7500, allow_personalization: true,
  personalize_deadline: null, allow_checkin: true, can_download: true, available_upgrades: [], synthetic: true,
})
const base = { key: 'checkin.fee', statement: 's', value: '75 RON', valid_from: null, valid_to: null, document: 'D', source_sentence: 'f', confirmed_by: 'u' }

let s: Store
beforeEach(() => {
  s = createMemoryStore()
  for (const t of [ticket(1, 'GA', 'O1'), ticket(2, 'GA', 'O1'), ticket(3, 'VIP', 'O2'), ticket(4, 'GA', 'O3')]) s.tickets.set(t.barcode, t)
})

describe('previewRuleChange', () => {
  it('fără applies_to_skus atinge toate biletele', () => {
    const r = addRule(s, base)
    if (!r.ok) throw new Error()
    expect(previewRuleChange(s, r.value.id, '80 RON')).toEqual({ tickets_affected: 4, orders_affected: 3 })
  })
  it('cu applies_to_skus numără doar acele SKU-uri', () => {
    const r = addRule(s, { ...base, applies_to_skus: ['GA'] })
    if (!r.ok) throw new Error()
    expect(previewRuleChange(s, r.value.id, '80 RON')).toEqual({ tickets_affected: 3, orders_affected: 2 })
    const empty = addRule(s, { ...base, applies_to_skus: [] })
    if (!empty.ok) throw new Error()
    expect(previewRuleChange(s, empty.value.id, 'x').tickets_affected).toBe(4)
  })
  it('regulă necunoscută: zero', () => {
    expect(previewRuleChange(s, 'nope', 'x')).toEqual({ tickets_affected: 0, orders_affected: 0 })
  })
})

describe('changeRule', () => {
  it('schimbă valoarea și scrie rule.changed', () => {
    const r = addRule(s, base)
    if (!r.ok) throw new Error()
    const c = changeRule(s, r.value.id, '80 RON', 'jurist:demo', now)
    expect(c.ok && c.value.value).toBe('80 RON')
    expect(s.rules.get(r.value.id)?.value).toBe('80 RON')
    expect(list(s, { type: 'rule.changed' })[0].data).toMatchObject({ from: '75 RON', to: '80 RON' })
  })
  it('id necunoscut sau valoare goală dau eroare', () => {
    expect(changeRule(s, 'nope', '1', 'u', now)).toMatchObject({ ok: false, errors: [{ code: 'RULE_NOT_FOUND' }] })
    const r = addRule(s, base)
    if (!r.ok) throw new Error()
    expect(changeRule(s, r.value.id, '  ', 'u', now)).toMatchObject({ ok: false, errors: [{ code: 'VALUE_REQUIRED' }] })
  })
})
