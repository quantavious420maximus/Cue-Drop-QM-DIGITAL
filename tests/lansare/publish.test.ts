import { beforeEach, describe, expect, it } from 'vitest'
import { candidateItems } from '../../src/domain/recomandari/items'
import { confirmRule, rejectRule } from '../../src/domain/juridic/ingest'
import { listProducts } from '../../src/domain/catalog'
import { ticketLimit } from '../../src/domain/antifrauda/score'
import { list } from '../../src/domain/journal'
import { publishLaunch } from '../../src/domain/lansare/publish'
import { launchReadiness, rulesOfDraft } from '../../src/domain/lansare/readiness'
import { listBenefits } from '../../src/domain/spine/benefits'
import type { Store } from '../../src/domain/store'
import { buy } from '../recomandari/helpers'
import { BILETE, newStore, NOW, prepare, REGULAMENT_FARA_CONFLICT } from './helpers'

let store: Store
beforeEach(() => {
  store = newStore()
})

const confirmAll = (draft: Parameters<typeof rulesOfDraft>[1]) => {
  for (const r of rulesOfDraft(store, draft)) confirmRule(store, r.id, 'test', NOW)
}
const refusal = (id: string) => {
  const r = publishLaunch(store, id, 'organizator:test', NOW)
  if (r.ok) throw new Error('ar fi trebuit refuzat')
  return r.errors
}

describe('publishLaunch refuzat', () => {
  it('cât timp o regulă e neconfirmată', async () => {
    const d = await prepare(store, { regulament: REGULAMENT_FARA_CONFLICT })
    const e = refusal(d.id)
    expect(e.every((x) => x.code === 'NOT_READY')).toBe(true)
    expect(e.map((x) => x.message).join(' ')).toContain('Reguli de confirmat')
    expect(store.products.size).toBe(listProducts(store).length) // nimic adăugat
  })

  it('cât timp o contradicție stă în picioare, chiar dacă toate regulile sunt confirmate', async () => {
    const d = await prepare(store)
    confirmAll(d)
    const e = refusal(d.id)
    expect(e.map((x) => x.message).join(' ')).toContain('Contradicții de rezolvat')
    expect(e.map((x) => x.message).join(' ')).not.toContain('Reguli de confirmat')
  })

  it('cât timp o linie are eroare', async () => {
    const d = await prepare(store, { regulament: REGULAMENT_FARA_CONFLICT, bilete: `${BILETE}\nbilet stricat; zece; 0; 5; 1; 2027-08-13` })
    confirmAll(d)
    const e = refusal(d.id)
    expect(e).toHaveLength(1)
    expect(e[0].message).toContain('Linii de bilete cu erori')
    expect(e[0].message).toContain('1 linie are')
  })

  it('o linie greșită în lista de produse oprește publicarea', async () => {
    const d = await prepare(store, { regulament: REGULAMENT_FARA_CONFLICT, produse: 'Ceva; magie; 10; 5' })
    confirmAll(d)
    expect(refusal(d.id)[0].message).toContain('Produse verificate')
  })

  it('o pregătire necunoscută dă eroare, nu excepție', () => {
    expect(refusal('launch:nu-exista')[0].code).toBe('DRAFT_NOT_FOUND')
  })
})

describe('publishLaunch reușit', () => {
  async function published() {
    const d = await prepare(store)
    const ready = launchReadiness(store, d.id)
    if (!ready.ok) throw new Error('draft')
    rejectRule(store, ready.value.conflicts[0].rules[0].id, 'test', NOW) // one of the two clashing rules goes
    confirmAll(d)
    const r = publishLaunch(store, d.id, 'organizator:test', NOW)
    if (!r.ok) throw new Error(r.errors.map((e) => e.message).join(' '))
    return r.value
  }

  it('produsele apar doar sub noul cod de magazin, iar magazinul implicit rămâne la fel', async () => {
    const before = listProducts(store).map((p) => p.sku)
    const benefitsBefore = listBenefits(store).map((b) => b.id)
    const r = await published()
    expect(listProducts(store).map((p) => p.sku)).toEqual(before)
    expect(listBenefits(store).map((b) => b.id)).toEqual(benefitsBefore)
    const mine = listProducts(store, 'festival-test')
    expect(mine.map((p) => p.name)).toEqual(['Acces general · 3 zile', 'Bilet de o zi'])
    expect(mine.every((p) => p.store_code === 'festival-test' && p.stock_synthetic)).toBe(true)
    expect(mine[0]).toMatchObject({ price: 34950, fee_type: 'fixed', fee_amount: 12.5, nr_of_days: 3, installments_max_count: 4, access_right_date_start: '2027-08-12', access_right_date_end: '2027-08-14' })
    expect(listBenefits(store, { storeCode: 'festival-test' }).map((b) => [b.kind, b.example])).toEqual([['transport', true], ['fast_lane', true]])
    expect(r.draft.status).toBe('publicat')
    expect(listProducts(store, 'nu-exista')).toEqual([])
  })

  it('limita rămâne ca regulă confirmată, fără să atingă limita magazinului implicit', async () => {
    const r = await published()
    expect(r.limit_rule).toMatchObject({ key: 'tickets.limit', value: '4' })
    expect(r.limit_rule.confirmed_by).not.toBeNull()
    expect(ticketLimit(store, NOW)).toBe(6)
  })

  it('fără limită în regulament se păstrează cea standard, ca regulă confirmată', async () => {
    const d = await prepare(store, { regulament: 'Cererea de rambursare se depune în termen de 14 zile.' })
    confirmAll(d)
    const r = publishLaunch(store, d.id, 'organizator:test', NOW)
    if (!r.ok) throw new Error('publicare')
    expect(r.value.limit_rule).toMatchObject({ key: 'tickets.limit', value: '6', confirmed_by: 'organizator:test' })
    expect(r.value.limit_rule.applies_to_skus?.length).toBeGreaterThan(0)
  })

  it('scrie launch.published și nu se poate publica de două ori', async () => {
    const r = await published()
    expect(list(store, { type: 'launch.published' })).toHaveLength(1)
    expect(refusal(r.draft.id)[0].code).toBe('ALREADY_PUBLISHED')
    expect(listProducts(store, 'festival-test')).toHaveLength(2)
  })

  it('produsele noi nu intră în ofertele magazinului implicit și se pot cumpăra', async () => {
    await published()
    expect(candidateItems(store).some((i) => i.title === 'Autocar din Cluj')).toBe(false)
    const order = buy(store, 'cineva@example.test', [{ sku: 'FESTIVAL_TEST_BILET_DE_O_ZI', quantity: 2 }])
    expect(order.totals.grand_total).toBe(30000)
    expect([...store.tickets.values()].filter((t) => t.mapping_name === 'FESTIVAL_TEST_BILET_DE_O_ZI')).toHaveLength(2)
  })

  it('un cod de magazin publicat nu mai poate fi luat din nou', async () => {
    await published()
    const again = await prepare(store, { store_code: 'alt-cod' })
    expect(again.store_code).toBe('alt-cod')
    await expect(prepare(store)).rejects.toThrow('există deja')
  })
})
