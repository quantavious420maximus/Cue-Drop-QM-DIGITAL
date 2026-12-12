import { describe, expect, it } from 'vitest'
import { confirmRule, rejectRule } from '../../src/domain/juridic/ingest'
import { patternExtractor } from '../../src/domain/juridic/pattern-extractor'
import { loadLaunchExample } from '../../src/domain/lansare/example'
import { prepareLaunch } from '../../src/domain/lansare/prepare'
import { publishLaunch } from '../../src/domain/lansare/publish'
import { launchReadiness, rulesOfDraft } from '../../src/domain/lansare/readiness'
import { listProducts } from '../../src/domain/catalog'
import { newStore, NOW } from './helpers'

describe('exemplul Festivalul Dealul Verde 2027', () => {
  it('se încarcă și dă exact o contradicție și o linie greșită', async () => {
    const store = newStore()
    const r = await prepareLaunch(store, loadLaunchExample(), patternExtractor, NOW)
    if (!r.ok) throw new Error(r.errors[0].message)
    const d = r.value
    expect(d.conflicts).toHaveLength(1)
    expect(d.conflicts[0].key).toBe('refund.deadline')
    expect(d.conflicts[0].rules.map((c) => c.value).sort()).toEqual(['14 zile', '30 zile'])
    expect(d.ticket_errors).toHaveLength(1)
    expect(d.ticket_errors[0]).toMatchObject({ line: 4 })
    expect(d.ticket_errors[0].message).toContain('Prețul')
    expect(d.product_errors).toEqual([])
    expect(d.products).toHaveLength(3)
    expect(d.benefits).toHaveLength(5)
    expect(d.ticket_limit).toBe(5)
  })

  it('numele sunt vădit inventate', () => {
    const e = loadLaunchExample()
    expect(e.organizer).toContain('inventată')
    expect(e.regulament).toContain('Document inventat pentru demo')
  })

  it('după ce omul rezolvă contradicția, confirmă regulile și corectează linia, se poate publica', async () => {
    const store = newStore()
    const input = loadLaunchExample()
    const first = await prepareLaunch(store, input, patternExtractor, NOW)
    if (!first.ok) throw new Error('prepare')
    expect(publishLaunch(store, first.value.id, 'organizator:test', NOW).ok).toBe(false)

    // linia 4 se corectează și lista se pregătește din nou; regulamentul rămâne același
    const fixed = await prepareLaunch(store, { ...input, bilete: input.bilete.replace('foarte scump', '499') }, patternExtractor, NOW)
    if (!fixed.ok) throw new Error('prepare again')
    const live = launchReadiness(store, fixed.value.id)
    if (!live.ok) throw new Error('readiness')
    rejectRule(store, live.value.conflicts[0].rules[0].id, 'test', NOW)
    for (const rule of rulesOfDraft(store, fixed.value)) confirmRule(store, rule.id, 'test', NOW)
    const done = publishLaunch(store, fixed.value.id, 'organizator:test', NOW)
    if (!done.ok) throw new Error(done.errors.map((x) => x.message).join(' '))
    expect(listProducts(store, 'dealul-verde')).toHaveLength(4)
    expect(listProducts(store, 'dealul-verde').every((p) => p.stock_synthetic)).toBe(true)
  })
})
