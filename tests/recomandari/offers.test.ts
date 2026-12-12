import { beforeEach, describe, expect, it } from 'vitest'
import { list } from '../../src/domain/journal'
import { blockedGaps, MAX_OFFERS, offerId, offersFor, offersForAsync } from '../../src/domain/recomandari/offers'
import { setPriorities } from '../../src/domain/recomandari/priorities'
import { seedRecomandari } from '../../src/domain/recomandari/seed'
import { addRule } from '../../src/domain/spine/rules'
import { upsertFan } from '../../src/domain/spine/fans'
import type { Store } from '../../src/domain/store'
import { buy, CAMPING, fan, GA, IOANA, MATEI, NOW, SARA, setup } from './helpers'

let store: Store
beforeEach(() => {
  store = setup()
  seedRecomandari(store)
  // the invented documents already disagree about the age limit (16 and 18); the tests start without that conflict
  for (const r of [...store.rules.values()]) if (r.key === 'age') store.rules.delete(r.id)
})

const gapsOf = (email: string) => offersFor(store, fan(store, email).id, NOW).map((o) => o.gap)
const rule = (value: string, over: Partial<Parameters<typeof addRule>[1]> = {}) =>
  addRule(store, { key: 'age', statement: 'Vârsta minimă.', value, valid_from: null, valid_to: null, document: 'Doc', source_sentence: 'Vârsta minimă este X.', confirmed_by: 'jurist:test', ...over })

describe('offersFor: ordinea și limita', () => {
  it('cel mult trei, după preț pentru grup când ponderile sunt egale', () => {
    const offers = offersFor(store, fan(store, MATEI).id, NOW)
    expect(offers).toHaveLength(MAX_OFFERS)
    // upgrade 4 x 70,85 RON, fast lane 4 x 90 RON, autocar 4 x 150 RON; cazarea (4 x 408,75 RON) iese
    expect(offers.map((o) => o.gap)).toEqual(['upgrade', 'fast_lane', 'transport'])
  })

  it('ponderea organizatorului vine înaintea prețului', () => {
    setPriorities(store, [{ gap: 'cazare', weight: 5, note: 'cazare', active: true }], NOW)
    expect(gapsOf(MATEI)[0]).toBe('cazare')
    expect(gapsOf(MATEI)).toHaveLength(3)
  })

  it('un gol oprit de organizator nu mai primește oferte', () => {
    setPriorities(store, [{ gap: 'upgrade', weight: 1, note: '', active: false }, { gap: 'fast_lane', weight: 1, note: '', active: false }], NOW)
    expect(gapsOf(MATEI)).toEqual(['transport', 'cazare'])
  })

  it('un fan necunoscut sau fără bilet nu primește nimic', () => {
    expect(offersFor(store, 'nu-exista', NOW)).toEqual([])
    expect(offersFor(store, 'fan:demo', NOW)).toEqual([])
  })

  it('cazarea cumpărată nu se mai oferă', () => {
    buy(store, IOANA, [{ sku: CAMPING, quantity: 1 }])
    expect(gapsOf(IOANA)).not.toContain('cazare')
  })
})

describe('offersFor: conflictul din datele de pornire', () => {
  it('cât timp documentele inventate se contrazic despre vârstă, cazarea nu se oferă', () => {
    const fresh = setup()
    seedRecomandari(fresh)
    setPriorities(fresh, [{ gap: 'cazare', weight: 9, note: '', active: true }], NOW)
    const gaps = offersFor(fresh, fan(fresh, MATEI).id, NOW).map((o) => o.gap)
    expect(gaps).not.toContain('cazare')
    expect(blockedGaps(fresh, NOW)).toEqual([{ gap: 'cazare', key: 'age', values: ['16', '18'] }])
  })
})

describe('offersFor: grupul', () => {
  it('cantitatea este numărul de bilete din cea mai mare comandă', () => {
    const offers = offersFor(store, fan(store, MATEI).id, NOW)
    expect(offers.find((o) => o.gap === 'transport')?.quantity).toBe(4)
    expect(offers.find((o) => o.gap === 'fast_lane')?.quantity).toBe(4)
    expect(offers.find((o) => o.gap === 'upgrade')?.quantity).toBe(4)
    expect(offersFor(store, fan(store, IOANA).id, NOW).find((o) => o.gap === 'transport')?.quantity).toBe(1)
  })

  it('o a doua comandă mai mică nu schimbă grupul', () => {
    buy(store, MATEI, [{ sku: GA, quantity: 2 }])
    expect(offersFor(store, fan(store, MATEI).id, NOW).find((o) => o.gap === 'fast_lane')?.quantity).toBe(4)
  })

  it('cazarea pe unități se numără pe capacitate: un glamping pentru patru acoperă patru', () => {
    const p = store.products.get(CAMPING)!
    store.products.set(CAMPING, { ...p, stock: 0 })
    store.products.set('BEACHPLEASE_2027_CMP_PREPITCHED', { ...store.products.get('BEACHPLEASE_2027_CMP_PREPITCHED')!, stock: 0 })
    store.products.set('BEACHPLEASE_2027_CMP_GLAMPING_2P', { ...store.products.get('BEACHPLEASE_2027_CMP_GLAMPING_2P')!, stock: 1 })
    setPriorities(store, [{ gap: 'cazare', weight: 9, note: '', active: true }], NOW)
    const stay = offersFor(store, fan(store, MATEI).id, NOW).find((o) => o.gap === 'cazare')!
    // 2p: 1 loc de 2 nu ajunge pentru 4 (ar trebui 2 unități), deci cade pe 4p
    expect(stay.sku).toBe('BEACHPLEASE_2027_CMP_GLAMPING_4P')
    expect(stay.quantity).toBe(1)
  })
})

describe('offersFor: stoc', () => {
  it('nimic din ce e epuizat', () => {
    const b = store.benefits.get('benefit:recomandari:autocar-iasi')!
    store.benefits.set(b.id, { ...b, stock: 0 })
    store.benefits.set('benefit:recomandari:fast-lane', { ...store.benefits.get('benefit:recomandari:fast-lane')!, stock: 0 })
    expect(gapsOf(MATEI)).not.toContain('transport')
    expect(gapsOf(MATEI)).not.toContain('fast_lane')
  })

  it('stocul de exemplu se oferă doar când ajunge pentru tot grupul', () => {
    const b = store.benefits.get('benefit:recomandari:autocar-iasi')!
    store.benefits.set(b.id, { ...b, stock: 3 })
    expect(gapsOf(MATEI)).not.toContain('transport') // 3 locuri, grup de 4
    store.benefits.set(b.id, { ...b, stock: 4 })
    expect(gapsOf(MATEI)).toContain('transport')
  })

  it('stocul sintetic din catalog se oferă doar când ajunge pentru grup și nu e numit ca locuri rămase', () => {
    const p = store.products.get(CAMPING)!
    store.products.set(CAMPING, { ...p, stock: 3, stock_synthetic: true })
    setPriorities(store, [{ gap: 'cazare', weight: 9, note: '', active: true }], NOW)
    expect(offersFor(store, fan(store, MATEI).id, NOW).find((o) => o.gap === 'cazare')?.sku).not.toBe(CAMPING)
    store.products.set(CAMPING, { ...p, stock: 500, stock_synthetic: true })
    const stay = offersFor(store, fan(store, MATEI).id, NOW).find((o) => o.sku === CAMPING)!
    expect(stay.reason).not.toContain('500')
    expect(stay.reason).not.toContain('locuri')
  })
})

describe('offersFor: refuzuri, risc, reguli', () => {
  it('nimic din ce a refuzat fanul: același gol și același articol', () => {
    const f = fan(store, MATEI)
    const [first] = offersFor(store, f.id, NOW)
    store.offers.set(first.id, { ...first, status: 'declined', decided_at: NOW.toISOString() })
    const after = offersFor(store, f.id, NOW)
    expect(after.map((o) => o.id)).not.toContain(first.id)
    expect(after.some((o) => o.gap === first.gap)).toBe(first.gap === 'cazare') // cazarea are alt articol de oferit
  })

  it('un refuz la un articol lasă alt articol din același gol', () => {
    const f = fan(store, MATEI)
    store.offers.set(offerId(f.id, 'cazare', CAMPING), { id: offerId(f.id, 'cazare', CAMPING), fan_id: f.id, gap: 'cazare', benefit_id: null, sku: CAMPING, title: 'x', quantity: 4, unit_price: 1, reason: '', status: 'declined', created_at: NOW.toISOString(), decided_at: NOW.toISOString() })
    setPriorities(store, [{ gap: 'cazare', weight: 9, note: '', active: true }], NOW)
    const stay = offersFor(store, f.id, NOW)[0]
    expect(stay.gap).toBe('cazare')
    expect(stay.sku).toBe('BEACHPLEASE_2027_CMP_PREPITCHED')
  })

  it('nimic pentru un fan cu scor de risc 60 sau mai mare', () => {
    const f = fan(store, MATEI)
    upsertFan(store, { email: MATEI, risk_score: 59 })
    expect(offersFor(store, f.id, NOW)).not.toHaveLength(0)
    upsertFan(store, { email: MATEI, risk_score: 60 })
    expect(offersFor(store, f.id, NOW)).toEqual([])
    upsertFan(store, { email: MATEI, risk_score: 95 })
    expect(offersFor(store, f.id, NOW)).toEqual([])
  })

  it('cazarea dispare cât timp regula de vârstă are două valori confirmate', () => {
    setPriorities(store, [{ gap: 'cazare', weight: 9, note: '', active: true }], NOW)
    expect(gapsOf(MATEI)).toContain('cazare')
    rule('16')
    expect(gapsOf(MATEI)).toContain('cazare') // o singură regulă nu intră în conflict
    rule('18')
    expect(gapsOf(MATEI)).not.toContain('cazare')
    expect(gapsOf(MATEI)).toContain('transport') // celelalte goluri nu au regulă
  })

  it('un conflict expirat sau neconfirmat nu oprește cazarea', () => {
    setPriorities(store, [{ gap: 'cazare', weight: 9, note: '', active: true }], NOW)
    rule('16', { valid_to: '2026-10-01' })
    rule('18', { valid_to: '2026-10-01' })
    rule('21', { confirmed_by: null })
    expect(gapsOf(MATEI)).toContain('cazare')
  })

  it('transport doar din orașul fanului, nimic când orașul nu se știe', () => {
    expect(offersFor(store, fan(store, SARA).id, NOW).map((o) => o.gap)).not.toContain('transport') // Brașov, fără autocar
    upsertFan(store, { email: IOANA, city: null })
    expect(gapsOf(IOANA)).not.toContain('transport')
    upsertFan(store, { email: IOANA, city: 'Timișoara' })
    expect(offersFor(store, fan(store, IOANA).id, NOW).find((o) => o.gap === 'transport')?.title).toBe('Autocar din Timișoara')
  })
})

describe('offersFor: motivul', () => {
  it('propoziția din exemplu, cu fapte reale', () => {
    upsertFan(store, { email: MATEI, city: 'Cluj' })
    const t = offersFor(store, fan(store, MATEI).id, NOW).find((o) => o.gap === 'transport')!
    expect(t.reason).toBe('Vii din Cluj cu încă trei prieteni: mai sunt 12 locuri în autocar.')
  })

  it('un singur bilet, fără oraș și fără locuri sintetice nu inventează nimic', () => {
    upsertFan(store, { email: SARA, city: null })
    const reasons = offersFor(store, fan(store, SARA).id, NOW).map((o) => o.reason)
    expect(reasons.length).toBeGreaterThan(0)
    for (const r of reasons) {
      expect(r).not.toMatch(/Brașov|prieten/)
    }
    expect(reasons.find((r) => r.startsWith('Ai un bilet: intri mai repede'))).toBeDefined()
  })

  it('upgrade-ul spune prețul real al diferenței', () => {
    const f = fan(store, IOANA)
    const ticket = [...store.tickets.values()].find((t) => t.customer_email === IOANA)!
    const cheapest = [...ticket.available_upgrades].sort((a, b) => a.upgrade_price - b.upgrade_price)[0]
    const up = offersFor(store, f.id, NOW).find((o) => o.gap === 'upgrade')!
    expect(up.unit_price).toBe(cheapest.upgrade_price)
    expect(up.title).toBe(`Upgrade la ${cheapest.to_product_name}`)
    expect(up.sku).toBeNull()
    expect(up.benefit_id).toBeNull()
  })

  it('writer: textul rescris se păstrează doar dacă nu adaugă numere', () => {
    upsertFan(store, { email: MATEI, city: 'Cluj' })
    const id = fan(store, MATEI).id
    const good = offersFor(store, id, NOW, { writer: { write: () => 'Pleci din Cluj cu încă trei prieteni, iar în autocar mai sunt 12 locuri.' } }).find((o) => o.gap === 'transport')!
    expect(good.reason).toBe('Pleci din Cluj cu încă trei prieteni, iar în autocar mai sunt 12 locuri.')
    const invented = offersFor(store, id, NOW, { writer: { write: () => 'Mai sunt doar 7 locuri în autocar!' } }).find((o) => o.gap === 'transport')!
    expect(invented.reason).toBe('Vii din Cluj cu încă trei prieteni: mai sunt 12 locuri în autocar.')
    const dash = offersFor(store, id, NOW, { writer: { write: () => 'Pleci din Cluj — 12 locuri.' } }).find((o) => o.gap === 'transport')!
    expect(dash.reason).toBe('Vii din Cluj cu încă trei prieteni: mai sunt 12 locuri în autocar.')
    const broken = offersFor(store, id, NOW, { writer: { write: () => { throw new Error('x') } } }).find((o) => o.gap === 'transport')!
    expect(broken.reason).toContain('Vii din Cluj')
  })

  it('writer asincron, același control', async () => {
    upsertFan(store, { email: MATEI, city: 'Cluj' })
    const id = fan(store, MATEI).id
    const ok = await offersForAsync(store, id, NOW, { writer: { write: async () => 'Din Cluj, cu încă trei prieteni: 12 locuri în autocar.' } })
    expect(ok.find((o) => o.gap === 'transport')?.reason).toBe('Din Cluj, cu încă trei prieteni: 12 locuri în autocar.')
    const bad = await offersForAsync(store, id, NOW, { writer: { write: async () => 'Doar 7 locuri!' } })
    expect(bad.find((o) => o.gap === 'transport')?.reason).toContain('mai sunt 12 locuri')
    const none = await offersForAsync(store, id, NOW)
    expect(none).toHaveLength(3)
  })
})

describe('offersFor: jurnalul', () => {
  it('offer.shown se scrie o singură dată pe ofertă, oricâte afișări', () => {
    const id = fan(store, MATEI).id
    offersFor(store, id, NOW)
    offersFor(store, id, NOW)
    offersFor(store, id, NOW)
    expect(list(store, { type: 'offer.shown' })).toHaveLength(3)
    expect(store.offers.size).toBe(3)
  })
})
