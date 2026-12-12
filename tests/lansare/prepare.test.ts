import { beforeEach, describe, expect, it } from 'vitest'
import * as ticketLimitScore from '../../src/domain/antifrauda/score'
import { detectConflicts } from '../../src/domain/juridic/conflicts'
import { confirmRule, rejectRule } from '../../src/domain/juridic/ingest'
import { patternExtractor } from '../../src/domain/juridic/pattern-extractor'
import { prepareLaunch } from '../../src/domain/lansare/prepare'
import { launchReadiness, rulesOfDraft } from '../../src/domain/lansare/readiness'
import type { Store } from '../../src/domain/store'
import { BILETE, input, newStore, NOW, prepare, REGULAMENT_FARA_CONFLICT } from './helpers'

let store: Store
beforeEach(() => {
  store = newStore()
})

describe('prepareLaunch', () => {
  it('preia regulamentul prin Juridic, neconfirmat, și nu publică nimic', async () => {
    const productsBefore = store.products.size
    const d = await prepare(store)
    expect(d.status).toBe('pregatit')
    expect(d.document_name).toBe('Regulament · Festivalul de Test 2027 · festival-test')
    const doc = store.documents.get(d.document_id)!
    expect(doc.dataset).toBe('lansare')
    expect(d.rule_ids.length).toBeGreaterThan(3)
    expect(rulesOfDraft(store, d).every((r) => r.confirmed_by === null)).toBe(true)
    expect(store.products.size).toBe(productsBefore)
    expect(d.products.map((p) => p.sku)).toEqual(['FESTIVAL_TEST_ACCES_GENERAL_3_ZILE', 'FESTIVAL_TEST_BILET_DE_O_ZI'])
    expect(d.benefits).toHaveLength(2)
  })

  it('limita vine din regulă când există, altfel e 6', async () => {
    const a = await prepare(store)
    expect(a).toMatchObject({ ticket_limit: 4, ticket_limit_source: 'regulament' })
    const b = await prepare(store, { store_code: 'alt-festival', regulament: 'Cererea de rambursare se depune în termen de 14 zile.' })
    expect(b).toMatchObject({ ticket_limit: 6, ticket_limit_source: 'implicit' })
  })

  it('găsește contradicția din regulamentul propriu și nimic din altele', async () => {
    const d = await prepare(store)
    expect(d.conflicts.map((c) => c.key)).toEqual(['refund.deadline'])
    expect(detectConflicts(store, { dataset: 'inventat' })).toHaveLength(4) // setul inventat din Juridic rămâne neatins
    expect(detectConflicts(store, { dataset: 'lansare' }).map((c) => c.key)).toEqual(['refund.deadline'])
  })

  it('lista de verificare are cele patru puncte și le arată deschise', async () => {
    const d = await prepare(store, { bilete: `${BILETE}\nrău; mult; 0; 1; 1; 2027-08-13` })
    expect(d.checklist.map((c) => c.key)).toEqual(['rules', 'conflicts', 'lines', 'products'])
    expect(d.checklist.filter((c) => !c.done).map((c) => c.key)).toEqual(['rules', 'conflicts', 'lines'])
    expect(d.ticket_errors).toHaveLength(1)
    expect(d.ticket_errors[0].line).toBe(3)
  })

  it('regulile unei lansări nu ating limita și regulile Beach, Please!', async () => {
    const d = await prepare(store)
    for (const r of rulesOfDraft(store, d)) confirmRule(store, r.id, 'test', NOW)
    expect(rulesOfDraft(store, d).every((r) => r.applies_to_skus?.length)).toBe(true)
    expect(ticketLimitScore.ticketLimit(store, NOW)).toBe(6)
  })

  it('refuză câmpuri lipsă, cod rezervat sau greșit', async () => {
    const code = async (over: Parameters<typeof input>[0]) => {
      const r = await prepareLaunch(store, input(over), patternExtractor, NOW)
      return r.ok ? 'ok' : r.errors.map((e) => e.code)
    }
    expect(await code({ organizer: ' ', event: '', regulament: '', bilete: '' })).toEqual(['ORGANIZER_REQUIRED', 'EVENT_REQUIRED', 'REGULATION_REQUIRED', 'TICKETS_REQUIRED'])
    expect(await code({ store_code: 'bp' })).toEqual(['STORE_CODE_TAKEN'])
    expect(await code({ store_code: 'program-test' })).toEqual(['STORE_CODE_TAKEN'])
    expect(await code({ store_code: 'Cod Cu Spații' })).toEqual(['STORE_CODE_INVALID'])
    expect(store.documents.size).toBe(2) // doar cele două din Juridic
  })

  it('a doua pregătire pentru același magazin o înlocuiește pe prima', async () => {
    await prepare(store)
    const rulesAfterFirst = store.rules.size
    const again = await prepare(store, { regulament: REGULAMENT_FARA_CONFLICT })
    expect(store.drafts.size).toBe(1)
    expect(store.rules.size).toBeLessThan(rulesAfterFirst)
    expect([...store.documents.values()].filter((d) => d.dataset === 'lansare')).toHaveLength(1)
    expect(again.conflicts).toEqual([])
  })
})

describe('launchReadiness', () => {
  it('se recalculează pe loc: confirmarea și respingerea schimbă răspunsul', async () => {
    const d = await prepare(store, { bilete: BILETE })
    const read = () => {
      const r = launchReadiness(store, d.id)
      if (!r.ok) throw new Error('draft')
      return r.value
    }
    expect(read().ready).toBe(false)
    expect(read().open.map((c) => c.key)).toEqual(['rules', 'conflicts'])
    const [c] = read().conflicts
    // se respinge una dintre regulile care se contrazic, apoi se confirmă restul
    rejectRule(store, c.rules[0].id, 'test', NOW)
    expect(read().conflicts).toHaveLength(0)
    expect(read().open.map((x) => x.key)).toEqual(['rules'])
    for (const r of read().pending_rules) confirmRule(store, r.id, 'test', NOW)
    expect(read()).toMatchObject({ ready: true, open: [], ticket_limit: 4, ticket_limit_source: 'regulament' })
  })

  it('o regulă tickets.limit respinsă readuce limita la 6', async () => {
    const d = await prepare(store)
    const limitRule = rulesOfDraft(store, d).find((r) => r.key === 'tickets.limit')!
    rejectRule(store, limitRule.id, 'test', NOW)
    const r = launchReadiness(store, d.id)
    expect(r.ok && r.value.ticket_limit).toBe(6)
  })

  it('o pregătire necunoscută dă eroare, nu excepție', () => {
    const r = launchReadiness(store, 'launch:nu-exista')
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.errors[0].code).toBe('DRAFT_NOT_FOUND')
  })
})
