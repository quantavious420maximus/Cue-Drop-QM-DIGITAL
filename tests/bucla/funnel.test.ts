import { describe, expect, it } from 'vitest'
import { attributeCart } from '../../src/domain/bucla/attribution'
import { buclaView, SEED_ID_PREFIX } from '../../src/domain/bucla/funnel'
import { seededBlock } from '../../src/domain/bucla/seed'
import { recordOpen } from '../../src/domain/bucla/track'
import { addProducts, createCart } from '../../src/domain/cart'
import { listCampaigns, participantsOf } from '../../src/domain/clipuri/campaign'
import { newStore } from '../studio/helpers'
import { buyThrough, clipOf, codeOf, GA, modelOf, at } from './helpers'

const sid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`

/** Two artists, three clips: two songs of artist 1 (one tied to the first campaign), one song of artist 2 with the same title as the first. */
function world() {
  const s = newStore()
  const m0 = modelOf(s, 0)
  const m1 = modelOf(s, 1, 10)
  const campaign = listCampaigns(s)[0]
  const c1 = clipOf(s, m0, 'Piesa 1', { campaign: campaign.id })
  const c2 = clipOf(s, m0, 'Piesa 2', { start: 200 })
  const c3 = clipOf(s, m1, 'Piesa 1', { start: 300 })
  const pending = clipOf(s, m1, 'Piesa 3', { approve: false, start: 400 })
  return { s, campaign, c1, c2, c3, pending, codes: { c1: codeOf(s, c1), c2: codeOf(s, c2), c3: codeOf(s, c3) } }
}

describe('cifrele urmărite', () => {
  it('numără deschiderile, coșurile și comenzile care au venit prin link, pe clip, și valoarea comenzilor', () => {
    const { s, c1, c2, codes } = world()
    for (let i = 1; i <= 3; i++) recordOpen(s, { code: codes.c1, session: sid(i) }, at(1000 + i))
    recordOpen(s, { code: codes.c1, session: sid(1) }, at(1010)) // a repeat: not counted
    recordOpen(s, { code: codes.c2, session: sid(1) }, at(1011))
    const a = buyThrough(s, codes.c1, 'a@example.test', at(600), sid(1))
    const cart = createCart(s, at(700))
    addProducts(s, cart.id, [{ sku: GA, quantity: 1 }], at(700))
    attributeCart(s, cart.id, codes.c1, at(700), sid(2)) // a cart that was never paid
    const v = buclaView(s, at(2000), { seed: false })
    const one = v.tracked.by_clip.find((r) => r.clip_id === c1)!
    expect(one).toMatchObject({ opens: 3, carts: 2, orders: 1, value: s.orders.get(a.order)!.totals.grand_total })
    expect(v.tracked.by_clip.find((r) => r.clip_id === c2)).toMatchObject({ opens: 1, carts: 0, orders: 0, value: 0 })
    expect(v.tracked.totals).toMatchObject({ opens: 4, carts: 2, orders: 1 })
  })

  it('o comandă fără link, sau un coș fără link, nu intră în nicio cifră de clip', () => {
    const { s } = world()
    buyThrough(s, null, 'oarecare@example.test')
    const v = buclaView(s, at(2000), { seed: false })
    expect(v.tracked.totals).toMatchObject({ opens: 0, carts: 0, orders: 0, value: 0 })
  })

  it('o comandă dintr-un clip se numără o singură dată chiar dacă plata se apasă a doua oară', () => {
    const { s, codes } = world()
    const { cart } = buyThrough(s, codes.c1, 'dublu@example.test')
    expect(s.carts.get(cart)!.locked).toBe(true)
    expect(buclaView(s, at(2000), { seed: false }).tracked.totals.orders).toBe(1)
  })

  it('pe piesă, pe artist și pe campanie: aceeași piesă a doi artiști nu se amestecă, un clip fără campanie are grupa lui', () => {
    const { s, campaign, codes } = world()
    recordOpen(s, { code: codes.c1, session: sid(1) }, at(1000))
    recordOpen(s, { code: codes.c3, session: sid(1) }, at(1001))
    recordOpen(s, { code: codes.c3, session: sid(2) }, at(1002))
    buyThrough(s, codes.c3, 'b@example.test', at(600), sid(2))
    const v = buclaView(s, at(2000), { seed: false }).tracked
    expect(v.by_song.filter((r) => r.label === 'Piesa 1')).toHaveLength(2)
    expect(v.by_song.map((r) => r.opens).sort()).toEqual([0, 1, 2])
    expect(v.by_artist).toHaveLength(2)
    expect(v.by_artist.reduce((n, r) => n + r.opens, 0)).toBe(3)
    const c = v.by_campaign.find((r) => r.key === campaign.id)!
    expect(c).toMatchObject({ label: campaign.title, opens: 1, clips: 1, participants: participantsOf(s, campaign.id).length })
    expect(v.by_campaign.find((r) => r.key === '')).toMatchObject({ label: null, opens: 2 })
    // every grouping adds up to the same totals as the clips do
    for (const g of [v.by_song, v.by_artist, v.by_campaign]) {
      expect(g.reduce((n, r) => n + r.opens, 0)).toBe(v.totals.opens)
      expect(g.reduce((n, r) => n + r.orders, 0)).toBe(v.totals.orders)
      expect(g.reduce((n, r) => n + r.value, 0)).toBe(v.totals.value)
    }
  })

  it('treptele de sus: posesori de bilet, înscriși în campanie, clipuri făcute și aprobate', () => {
    const { s } = world()
    const v = buclaView(s, at(2000), { seed: false }).tracked
    const holders = new Set([...s.tickets.values()].map((t) => t.customer_email.toLowerCase()))
    expect(v.top.holders).toBeGreaterThan(0)
    expect(v.top.holders).toBeLessThanOrEqual(holders.size)
    expect(v.top.joined).toBeLessThanOrEqual(v.top.holders)
    expect(v.top.clips_made).toBe(4)
    expect(v.top.clips_approved).toBe(3)
    expect(v.top.clips_live).toBe(3)
    expect(v.top.clips_opened).toBe(0)
  })

  it('conversia la fiecare pas e raportul a două numere vizibile, nul când nu există împărțitor', () => {
    const { s, codes } = world()
    const empty = buclaView(s, at(2000), { seed: false }).tracked.conversions
    expect(empty.find((c) => c.key === 'open_cart')).toMatchObject({ from: 0, to: 0, rate: null })
    recordOpen(s, { code: codes.c1, session: sid(1) }, at(1000))
    recordOpen(s, { code: codes.c1, session: sid(2) }, at(1001))
    recordOpen(s, { code: codes.c1, session: sid(3) }, at(1002))
    recordOpen(s, { code: codes.c1, session: sid(4) }, at(1003))
    buyThrough(s, codes.c1, 'c@example.test', at(600), sid(1))
    const cv = Object.fromEntries(buclaView(s, at(2000), { seed: false }).tracked.conversions.map((c) => [c.key, c]))
    expect(cv.open_cart).toMatchObject({ from: 4, to: 1, rate: 0.25 })
    expect(cv.cart_order).toMatchObject({ from: 1, to: 1, rate: 1 })
    expect(cv.open_order).toMatchObject({ from: 4, to: 1, rate: 0.25 })
    expect(cv.made_approved).toMatchObject({ from: 4, to: 3 })
    expect(cv.approved_opened).toMatchObject({ from: 3, to: 1 })
  })
})

describe('treptele nu depășesc treapta dinainte', () => {
  it('o sesiune care deschide linkul din nou după o oră și face două coșuri e tot o sesiune: deschideri 1, coșuri 1, comenzi 1, valoarea adună ambele comenzi', () => {
    const { s, codes } = world()
    recordOpen(s, { code: codes.c1, session: sid(1) }, at(1000))
    expect(recordOpen(s, { code: codes.c1, session: sid(1) }, at(1000 + 3700)).kind).toBe('counted')
    expect(s.buclaOpens.size).toBe(2)
    const a = buyThrough(s, codes.c1, 'x1@example.test', at(5000), sid(1))
    const b = buyThrough(s, codes.c1, 'x2@example.test', at(5001), sid(1))
    const t = buclaView(s, at(9000), { seed: false }).tracked
    expect(t.totals).toMatchObject({ opens: 1, carts: 1, orders: 1, value: s.orders.get(a.order)!.totals.grand_total + s.orders.get(b.order)!.totals.grand_total })
    for (const c of t.conversions.filter((x) => x.key === 'open_cart' || x.key === 'cart_order' || x.key === 'open_order')) expect(c.rate === null || c.rate <= 1).toBe(true)
  })

  it('o atribuire veche, fără sesiune, nu poate trece de treapta dinainte', () => {
    const { s, c1, codes } = world()
    recordOpen(s, { code: codes.c1, session: sid(1) }, at(1000))
    for (const n of [1, 2, 3]) {
      const cart = createCart(s, at(700 + n))
      addProducts(s, cart.id, [{ sku: GA, quantity: 1 }], at(700 + n))
      s.carts.set(cart.id, { ...s.carts.get(cart.id)!, attribution: { code: codes.c1, clip_id: c1, fan_id: null, at: at(700).toISOString() } })
    }
    const r = buclaView(s, at(2000), { seed: false }).tracked.by_clip.find((x) => x.clip_id === c1)!
    expect(r).toMatchObject({ opens: 1, carts: 1, orders: 0 })
  })

  it('seed-ul respectă aceeași regulă', () => {
    const seeded = seededBlock()
    for (const r of seeded.by_clip) {
      expect(r.carts).toBeLessThanOrEqual(r.opens)
      expect(r.orders).toBeLessThanOrEqual(r.carts)
    }
  })
})

describe('istoricul de demo (seed) nu se amestecă cu ce s-a apăsat pe bune', () => {
  it('fără comutator, vederea nu are deloc partea de seed', () => {
    const { s } = world()
    expect(buclaView(s, at(2000), { seed: false }).seeded).toBeNull()
  })

  it('cu comutator, seed-ul e o serie separată, cu eticheta lui pe fiecare rând; seria urmărită rămâne a ei', () => {
    const { s, codes } = world()
    recordOpen(s, { code: codes.c1, session: sid(1) }, at(1000))
    buyThrough(s, codes.c1, 'd@example.test', at(600), sid(1))
    const off = buclaView(s, at(2000), { seed: false })
    const on = buclaView(s, at(2000), { seed: true })
    expect(on.tracked).toEqual(off.tracked)
    expect(on.seeded).not.toBeNull()
    expect(on.seeded!.origin).toBe('seed')
    expect(on.tracked.origin).toBe('urmarit')
    const rows = [...on.seeded!.by_clip, ...on.seeded!.by_song, ...on.seeded!.by_artist, ...on.seeded!.by_campaign]
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.every((r) => r.origin === 'seed')).toBe(true)
    const real = [...on.tracked.by_clip, ...on.tracked.by_song, ...on.tracked.by_artist, ...on.tracked.by_campaign]
    expect(real.every((r) => r.origin === 'urmarit')).toBe(true)
  })

  it('un eveniment real nu schimbă nicio cifră din seed, iar seed-ul nu schimbă nicio cifră reală', () => {
    const { s, codes } = world()
    const seedBefore = JSON.stringify(buclaView(s, at(2000), { seed: true }).seeded)
    recordOpen(s, { code: codes.c1, session: sid(1) }, at(1000))
    buyThrough(s, codes.c1, 'e@example.test', at(600), sid(1))
    expect(JSON.stringify(buclaView(s, at(3000), { seed: true }).seeded)).toBe(seedBefore)
    const realWithSeed = buclaView(s, at(3000), { seed: true }).tracked.totals
    const realWithout = buclaView(s, at(3000), { seed: false }).tracked.totals
    expect(realWithSeed).toEqual(realWithout)
    expect(realWithout).toMatchObject({ opens: 1, orders: 1 })
  })

  it('seed-ul nu scrie nimic în magazie și nu are clipuri de-ale magaziei: id-urile lui poartă prefixul seed', () => {
    const { s } = world()
    const linksBefore = s.buclaLinks.size
    const opensBefore = s.buclaOpens.size
    const ordersBefore = s.orders.size
    const seeded = seededBlock()
    expect(s.buclaLinks.size).toBe(linksBefore)
    expect(s.buclaOpens.size).toBe(opensBefore)
    expect(s.orders.size).toBe(ordersBefore)
    expect(seeded.by_clip.every((r) => r.clip_id.startsWith(SEED_ID_PREFIX))).toBe(true)
    expect([...s.studioClips.values()].some((c) => c.id.startsWith(SEED_ID_PREFIX))).toBe(false)
  })

  it('seed-ul se ține singur: deschideri peste coșuri peste comenzi, grupările se adună la total', () => {
    const b = seededBlock()
    expect(b.totals.opens).toBeGreaterThanOrEqual(b.totals.carts)
    expect(b.totals.carts).toBeGreaterThanOrEqual(b.totals.orders)
    for (const g of [b.by_song, b.by_artist, b.by_campaign]) {
      expect(g.reduce((n, r) => n + r.opens, 0)).toBe(b.totals.opens)
      expect(g.reduce((n, r) => n + r.value, 0)).toBe(b.totals.value)
    }
  })
})
