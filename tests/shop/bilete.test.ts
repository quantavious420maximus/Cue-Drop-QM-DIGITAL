import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { Access } from '../../src/domain/acces/access'
import { roleAllowsPath } from '../../src/domain/acces/paths'
import { DICT } from '../../src/lib/i18n'
import { organiserHref } from '../../src/lib/header-links'
import { addToCart, cartQuantities, catalogueView, openCart } from '../../src/lib/shop'
import { shortName, toneOf } from '../../src/lib/shop-visual'
import { createSeededStore } from '../../src/twin/context'

const NOW = new Date('2026-11-26T12:00:00Z')
const as = (role: 'client' | 'artist' | 'organizator' | 'echipa' | 'post', sub = '-'): Access => ({ kind: 'role', claim: { role, sub } })

describe('magazinul în structura paginii lor de bilete', () => {
  it('numele mare de pe card: fără festival și an în față, fără „5 Days Pass” în spate, fără linie de pauză', () => {
    expect(shortName('BEACH PLEASE 2027: General Access – 5 Days Pass')).toBe('General Access')
    expect(shortName('BEACH PLEASE 2027: GOLDEN CIRCLE — 5 Days Pass')).toBe('GOLDEN CIRCLE')
    expect(shortName('BEACH PLEASE 2027: ULTRA VIP + GOLDEN CIRCLE — 5 Days Pass')).toBe('ULTRA VIP + GOLDEN CIRCLE')
    expect(shortName('BEACH, PLEASE! PARTY: General Access – 19.11.2026')).toBe('BEACH, PLEASE! PARTY: General Access · 19.11.2026')
    expect(shortName('Glamping (2 pers)')).toBe('Glamping (2 pers)')
  })

  it('nuanța cardului: Golden Circle verde, VIP mov, restul simplu', () => {
    expect(toneOf('golden')).toBe('golden')
    for (const k of ['vip', 'ultra', 'ultra-golden'] as const) expect(toneOf(k)).toBe('premium')
    for (const k of ['general', 'plus', 'camping', 'glamping'] as const) expect(toneOf(k)).toBe('plain')
  })

  it('cardul arată doar ce are catalogul: zilele și accesul din catalog, niciun preț vechi sau reducere inventată', () => {
    const { tickets, accommodation } = catalogueView(createSeededStore())
    const ga = tickets.find((t) => t.sku === 'BEACHPLEASE_2027_GA')!
    expect(ga).toMatchObject({ title: 'General Access', days: 5, tone: 'plain', access: { from: '2027-07-07', to: '2027-07-12' } })
    expect(tickets.find((t) => t.sku === 'BEACHPLEASE_2027_GC')?.tone).toBe('golden')
    expect(tickets.find((t) => t.sku === 'BEACHPLEASE_2027_VIP')?.tone).toBe('premium')
    expect(accommodation.every((a) => a.access === null)).toBe(true)
    const page = readFileSync('src/app/(magazin)/magazin/page.tsx', 'utf8')
    expect(page).not.toMatch(/old_price|price_final|discount|countdown/i)
  })

  it('cât din fiecare produs e în coș, și linia de pe care „−” scoate unul', () => {
    const store = createSeededStore()
    expect(cartQuantities(null).size).toBe(0)
    const a = addToCart(store, null, 'BEACHPLEASE_2027_GA', 1, NOW)
    if (!a.ok) throw new Error('add')
    addToCart(store, a.value.cart_id, 'BEACHPLEASE_2027_GA', 1, NOW)
    const q = cartQuantities(openCart(store, a.value.cart_id)).get('BEACHPLEASE_2027_GA')
    expect(q?.quantity).toBe(2)
    expect(q?.line).toBeGreaterThanOrEqual(1)
    expect(openCart(store, a.value.cart_id)?.items.some((i) => i.uid === q?.uid)).toBe(true)
  })
})

describe('„Intră în cont” → „Organizator · Intră în Orbit Nibiru”', () => {
  it('proprietarul merge direct la pagina de start; un rol cu consolă, la consola lui; oricine altcineva, la parolă', () => {
    expect(organiserHref({ kind: 'owner' })).toEqual({ href: '/start', kind: 'owner' })
    expect(organiserHref(as('organizator'))).toEqual({ href: '/control', kind: 'role' })
    for (const role of ['client', 'artist', 'echipa', 'post'] as const) expect(organiserHref(as(role)), role).toEqual({ href: '/parola?inapoi=%2Fstart', kind: 'gate' })
    expect(organiserHref(null).kind).toBe('gate')
  })

  it('nu deschide nicio ușă pe care poarta n-ar deschide-o: fiecare rol primește doar o pagină a lui sau formularul de parolă', () => {
    for (const role of ['client', 'artist', 'organizator', 'echipa', 'post'] as const) {
      const { href, kind } = organiserHref(as(role))
      if (kind === 'role') expect(roleAllowsPath({ role, sub: '-' }, href), role).toBe(true)
      else expect(href.startsWith('/parola'), role).toBe(true)
    }
  })

  it('numele produsului în meniu e „Orbit Nibiru”, în ambele limbi', () => {
    expect(DICT.ro['bp.login.org']).toBe('Organizator · Intră în Orbit Nibiru')
    expect(DICT.en['bp.login.org']).toBe('Organiser · Enter Orbit Nibiru')
  })
})
