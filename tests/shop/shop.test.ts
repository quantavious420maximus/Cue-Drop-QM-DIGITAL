import { beforeEach, describe, expect, it } from 'vitest'
import { toRon } from '../../src/domain/money'
import type { Store } from '../../src/domain/store'
import {
  addToCart,
  applyCouponCode,
  cartView,
  catalogueView,
  chooseInstallments,
  fieldOf,
  isShopPath,
  mapErrors,
  openCart,
  readyForPayment,
  removeLine,
  setEmail,
  setQuantity,
} from '../../src/lib/shop'
import { createSeededStore } from '../../src/twin/context'
import { createTwinYoga } from '../../src/twin/yoga'

const NOW = new Date('2026-11-26T12:00:00Z')
const GA = 'BEACHPLEASE_2027_GA'
const GLAMPING = 'BEACHPLEASE_2027_CMP_GLAMPING_2P'
const CAMPING = 'BEACHPLEASE_2027_CMP_CAMPING_PLACE'

let store: Store
beforeEach(() => {
  store = createSeededStore()
})

describe('catalogueView', () => {
  it('biletele întâi, apoi cazarea, în ordinea catalogului', () => {
    const v = catalogueView(store)
    expect(v.tickets.every((t) => t.group === 'tickets')).toBe(true)
    expect(v.accommodation.every((t) => t.group === 'accommodation')).toBe(true)
    expect(v.tickets.map((t) => t.sku)).toContain(GA)
    expect(v.accommodation.map((t) => t.sku)).toContain(GLAMPING)
    expect(v.accommodation.find((a) => a.sku === CAMPING)?.visual).toBe('camping')
  })

  it('serviciile și pașapoartele fără grup nu se vând aici', () => {
    const all = catalogueView(store)
    const skus = [...all.tickets, ...all.accommodation].map((i) => i.sku)
    expect(skus).not.toContain('checkin-processing-services')
    expect(skus).not.toContain('TICKET-UPGRADE')
    expect(skus).not.toContain('BEACHPLEASE_GA_DAY4_PDV')
  })

  it('stoc 0 sau fără preț înseamnă indisponibil', () => {
    const v = catalogueView(store)
    const party = v.tickets.find((t) => t.sku === 'BEACHPLEASE_BP_PARTY_1911_GA')!
    expect(party.available).toBe(false) // stoc 0 în catalog
    expect(v.tickets.find((t) => t.sku === GA)?.available).toBe(true)
    store.products.set(CAMPING, { ...store.products.get(CAMPING)!, price: null })
    expect(catalogueView(store).accommodation.find((a) => a.sku === CAMPING)?.available).toBe(false)
  })

  it('taxa de rezervare și ratele vin din catalog', () => {
    const v = catalogueView(store)
    const ga = v.tickets.find((t) => t.sku === GA)!
    expect(ga.price).toBe(87555)
    expect(ga.fee).toBe(10000)
    expect(ga.installments_max).toBe(8)
    expect(v.accommodation.find((a) => a.sku === CAMPING)?.installments_max).toBeNull()
  })

  it('stoc mic doar sub 25 și doar cu stoc real', () => {
    const v = catalogueView(store)
    expect(v.accommodation.find((a) => a.sku === GLAMPING)?.low_stock).toBe(14) // stoc real din catalog
    expect(v.accommodation.find((a) => a.sku === CAMPING)?.low_stock).toBeNull() // 479
    expect(v.tickets.find((t) => t.sku === GA)?.low_stock).toBeNull() // stoc sintetic
    store.products.set(GA, { ...store.products.get(GA)!, stock: 10 }) // sintetic, doar 10: tot fără insignă
    expect(catalogueView(store).tickets.find((t) => t.sku === GA)?.low_stock).toBeNull()
    store.products.set(CAMPING, { ...store.products.get(CAMPING)!, stock: 25 })
    expect(catalogueView(store).accommodation.find((a) => a.sku === CAMPING)?.low_stock).toBeNull()
    store.products.set(CAMPING, { ...store.products.get(CAMPING)!, stock: 24 })
    expect(catalogueView(store).accommodation.find((a) => a.sku === CAMPING)?.low_stock).toBe(24)
  })

  it('stocul epuizat nu primește insignă de stoc mic', () => {
    store.products.set(CAMPING, { ...store.products.get(CAMPING)!, stock: 0 })
    const c = catalogueView(store).accommodation.find((a) => a.sku === CAMPING)!
    expect(c.available).toBe(false)
    expect(c.low_stock).toBeNull()
  })
})

describe('cartView: totaluri', () => {
  it('liniile, subtotalul, taxa de rezervare și totalul, exact ca în geamăn', async () => {
    const id = (addToCart(store, undefined, GA, 2, NOW) as { ok: true; value: { cart_id: string } }).value.cart_id
    const view = cartView(store, store.carts.get(id)!, NOW)
    expect(view.lines).toEqual([expect.objectContaining({ sku: GA, quantity: 2, unit_price: 87555, line_total: 175110 })])
    expect(view.totals).toMatchObject({ subtotal: 175110, booking_fee: 20000, platform_fee: 0, installment_fee: 0, grand_total: 195110, total_quantity: 2 })
    expect(view.totals.subtotal + view.totals.booking_fee + view.totals.platform_fee + view.totals.installment_fee).toBe(view.totals.grand_total)

    const yoga = createTwinYoga(store, () => NOW, undefined, undefined, undefined, null)
    const res = await yoga.fetch('http://twin.test/api/graphql', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query: `query($c:String!){ eps_cart(cart_id:$c){ prices{ grand_total{ value } booking_fee platform_fee installment_fee } } }`, variables: { c: id } }),
    })
    const { data } = (await res.json()) as { data: { eps_cart: { prices: { grand_total: { value: number }; booking_fee: number; platform_fee: number; installment_fee: number } } } }
    expect(data.eps_cart.prices).toEqual({
      grand_total: { value: toRon(view.totals.grand_total) },
      booking_fee: toRon(view.totals.booking_fee),
      platform_fee: toRon(view.totals.platform_fee),
      installment_fee: toRon(view.totals.installment_fee),
    })
  })

  it('opțiunile de rate cu grafic și alegerea ei', () => {
    const id = (addToCart(store, undefined, GA, 1, NOW) as { ok: true; value: { cart_id: string } }).value.cart_id
    const before = cartView(store, store.carts.get(id)!, NOW)
    expect(before.installments.available).toBe(true)
    expect(before.installments.selected).toBeNull()
    const count = before.installments.options.at(-1)!.count
    const chosen = chooseInstallments(store, id, count, NOW)
    expect(chosen.ok).toBe(true)
    const after = cartView(store, store.carts.get(id)!, NOW)
    expect(after.installments.selected).toBe(count)
    const sum = after.installments.options.find((o) => o.count === count)!.schedule.reduce((a, s) => a + s.amount, 0)
    expect(sum).toBe(after.totals.grand_total)
    expect(chooseInstallments(store, id, null, NOW).ok).toBe(true)
    expect(cartView(store, store.carts.get(id)!, NOW).installments.selected).toBeNull()
  })

  it('un produs fără rate nu oferă rate', () => {
    const id = (addToCart(store, undefined, CAMPING, 1, NOW) as { ok: true; value: { cart_id: string } }).value.cart_id
    expect(cartView(store, store.carts.get(id)!, NOW).installments.available).toBe(false)
    expect(chooseInstallments(store, id, 4, NOW).ok).toBe(false)
  })
})

describe('erori lângă câmpul lor', () => {
  it('fieldOf pune fiecare cod la câmpul lui', () => {
    expect(fieldOf('BAD_EMAIL')).toBe('email')
    expect(fieldOf('EMAIL_REQUIRED')).toBe('email')
    expect(fieldOf('COUPON_NOT_FOUND')).toBe('coupon')
    expect(fieldOf('INSTALLMENTS_NOT_AVAILABLE')).toBe('installments')
    expect(fieldOf('OUT_OF_STOCK', { uid: 'u1' })).toBe('line:u1')
    expect(fieldOf('BAD_QUANTITY', { uid: 'u1' })).toBe('line:u1')
    expect(fieldOf('OUT_OF_STOCK', { sku: GA })).toBe(`product:${GA}`)
    expect(fieldOf('OUT_OF_STOCK')).toBe('cart')
    expect(fieldOf('EMPTY_CART')).toBe('cart')
    expect(fieldOf('CART_LOCKED')).toBe('cart')
  })

  it('mapErrors lipește mesajele aceluiași câmp', () => {
    expect(mapErrors([{ code: 'BAD_EMAIL', message: 'a' }, { code: 'EMAIL_REQUIRED', message: 'b' }, { code: 'COUPON_NOT_FOUND', message: 'c' }])).toEqual({ email: 'a b', coupon: 'c' })
  })

  it('erorile reale ale geamănului ajung la câmp, în română', () => {
    const id = (addToCart(store, undefined, GA, 1, NOW) as { ok: true; value: { cart_id: string } }).value.cart_id
    const email = setEmail(store, id, 'nu-e-adresă', NOW)
    expect(email.ok).toBe(false)
    if (!email.ok) expect(mapErrors(email.errors)).toEqual({ email: 'Adresa de e-mail nu este validă.' })
    const coupon = applyCouponCode(store, id, 'NUEXISTA', NOW)
    if (!coupon.ok) expect(mapErrors(coupon.errors)).toEqual({ coupon: 'Codul NUEXISTA nu există.' })
    const uid = store.carts.get(id)!.items[0].uid
    const qty = setQuantity(store, id, uid, 0, NOW)
    expect(qty.ok).toBe(false)
    if (!qty.ok) expect(Object.keys(mapErrors(qty.errors, { uid }))).toEqual([`line:${uid}`])
    const stock = setQuantity(store, id, uid, 999999, NOW)
    if (!stock.ok) expect(mapErrors(stock.errors, { uid })[`line:${uid}`]).toContain('Stoc insuficient')
  })

  it('o adăugare refuzată în catalog dă eroarea la produs', () => {
    const r = addToCart(store, undefined, 'BEACHPLEASE_BP_PARTY_1911_GA', 1, NOW)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(Object.keys(mapErrors(r.errors, { sku: 'BEACHPLEASE_BP_PARTY_1911_GA' }))).toEqual(['product:BEACHPLEASE_BP_PARTY_1911_GA'])
  })
})

describe('coșul și plata', () => {
  it('un coș nou când cookie-ul nu are coș sau coșul e deja plătit', () => {
    const a = addToCart(store, undefined, GA, 1, NOW) as { ok: true; value: { cart_id: string } }
    const b = addToCart(store, a.value.cart_id, GA, 1, NOW) as { ok: true; value: { cart_id: string } }
    expect(b.value.cart_id).toBe(a.value.cart_id)
    expect(store.carts.get(a.value.cart_id)?.items[0].quantity).toBe(2)
    expect(openCart(store, 'nu-exista')).toBeNull()
    expect(openCart(store, undefined)).toBeNull()
    store.carts.set(a.value.cart_id, { ...store.carts.get(a.value.cart_id)!, locked: true })
    const c = addToCart(store, a.value.cart_id, GA, 1, NOW) as { ok: true; value: { cart_id: string } }
    expect(c.value.cart_id).not.toBe(a.value.cart_id)
  })

  it('stergerea unei linii golește coșul, iar plata cere linii și e-mail', () => {
    expect(readyForPayment(store, undefined, NOW)).toEqual({ ok: false, errors: [{ code: 'EMPTY_CART', message: 'Coșul este gol.' }] })
    const id = (addToCart(store, undefined, GA, 1, NOW) as { ok: true; value: { cart_id: string } }).value.cart_id
    const noMail = readyForPayment(store, id, NOW)
    expect(!noMail.ok && noMail.errors[0].code).toBe('EMAIL_REQUIRED')
    setEmail(store, id, 'Cumparator@Example.Test', NOW)
    expect(readyForPayment(store, id, NOW)).toEqual({ ok: true, value: { cart_id: id } })
    removeLine(store, id, store.carts.get(id)!.items[0].uid, NOW)
    expect(readyForPayment(store, id, NOW).ok).toBe(false)
  })

  it('rata aleasă care nu mai e oferită oprește plata, la câmpul ei', () => {
    const id = (addToCart(store, undefined, GA, 1, NOW) as { ok: true; value: { cart_id: string } }).value.cart_id
    setEmail(store, id, 'cumparator@example.test', NOW)
    chooseInstallments(store, id, cartView(store, store.carts.get(id)!, NOW).installments.options.at(-1)!.count, NOW)
    const later = readyForPayment(store, id, new Date('2027-06-01T00:00:00Z'))
    expect(later.ok).toBe(false)
    if (!later.ok) expect(Object.keys(mapErrors(later.errors))).toEqual(['installments'])
  })
})

describe('isShopPath', () => {
  it('doar paginile magazinului', () => {
    for (const p of ['/magazin', '/cos', '/plata-simulata', '/comanda/SCN-000004']) expect(isShopPath(p)).toBe(true)
    for (const p of ['/', '/bilete', '/bilet/ABC', '/consola/suport', '/campanii/x', '/cosmin', '/magazine']) expect(isShopPath(p)).toBe(false)
  })
})
