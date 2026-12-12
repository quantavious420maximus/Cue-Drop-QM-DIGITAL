import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { clientSub } from '../../src/domain/acces/token'
import { FIND_KINDS, FIND_PER_KIND, quickFind, type FindGroup, type FindHit } from '../../src/components/shell/quick-find'
import { fold } from '../../src/domain/structura/search'
import { workPointsIn, zonesOf } from '../../src/domain/structura/zones'
import { DICT } from '../../src/lib/i18n'
import { NOW, ORGANIZER, OWNER, postAccess, roleAccess, world } from '../oameni/helpers'

const flat = (groups: FindGroup[]): FindHit[] => groups.flatMap((g) => g.hits)
const of = (groups: FindGroup[], kind: string): FindHit[] => groups.find((g) => g.kind === kind)?.hits ?? []

describe('saltul rapid găsește lucruri, nu doar pagini (UX-018)', () => {
  const w = world()
  const { store } = w

  it('proprietarul găsește un loc de pe hartă după nume, cu adresa nivelului lui din Event Control', () => {
    const places = of(quickFind(store, OWNER, 'Bar 6', NOW), 'place')
    const bar = places.find((h) => h.title === 'Bar 6')
    expect(bar).toBeTruthy()
    const point = [...store.workPoints.values()].find((x) => x.display_name === 'Bar 6')!
    expect(bar!.href).toMatch(/^\/control\?/)
    expect(new URLSearchParams(bar!.href.split('?')[1]).get('loc')).toBe(point.id)
  })

  it('proprietarul și organizatorul găsesc un om după nume, fără diacritice, și ajung la dosarul lui', () => {
    const person = w.other[0]
    for (const access of [OWNER, ORGANIZER]) {
      const people = of(quickFind(store, access, fold(person.holder).toUpperCase(), NOW), 'person')
      const hit = people.find((h) => h.id === person.id)
      expect(hit, person.holder).toBeTruthy()
      expect(hit!.href).toBe(`/consola/oameni/${encodeURIComponent(person.id)}`)
      expect(hit!.title).toBe(person.holder)
    }
  })

  it('grupurile vin în ordinea stabilită, cel mult cinci într-un grup, iar un rezultat are doar titlu, un cuvânt public și adresă', () => {
    for (const text of ['bar', 'an', 'se', 'co', 'po']) {
      const groups = quickFind(store, OWNER, text, NOW)
      const kinds = groups.map((g) => g.kind)
      expect(kinds).toEqual(FIND_KINDS.filter((k) => kinds.includes(k)))
      for (const g of groups) {
        expect(g.hits.length).toBeGreaterThan(0)
        expect(g.hits.length).toBeLessThanOrEqual(FIND_PER_KIND)
        for (const h of g.hits) {
          expect(Object.keys(h).sort()).toEqual(['href', 'id', 'kind', 'note', 'title'])
          expect(h.href.startsWith('/')).toBe(true)
        }
      }
    }
    const wide = quickFind(store, OWNER, 'an', NOW)
    expect(wide.map((g) => g.kind)).toEqual(expect.arrayContaining(['person', 'post']))
  })

  it('nimic personal nu pleacă: nici e-mail, nici telefon, nici dată de naștere, nici plată, în niciun rezultat', () => {
    const json = JSON.stringify(['bar', 'an', 'ion', 'maria', 'ctr', 'sef'].map((t) => quickFind(store, OWNER, t, NOW)))
    expect(json).not.toMatch(/@|example\.test|tel\. demo|date_of_birth|pay_basis|work_phone|work_email|hire_date|rate/)
  })

  it('un șef de departament primește numai ramura lui: oamenii departamentului, departamentul, locurile lui; niciun post, nicio decizie, niciun partener', () => {
    const head = postAccess(w.head.id)
    const mine = new Set(w.mine.post_ids)
    // an own person is found
    const own = w.own[0]
    expect(of(quickFind(store, head, own.holder, NOW), 'person').map((h) => h.id)).toContain(own.id)
    // a person of another department is not, by the very name the owner finds them with
    const stranger = w.other.find((p) => !mine.has(p.id) && !w.own.some((o) => fold(o.holder).includes(fold(p.holder))))!
    expect(of(quickFind(store, OWNER, stranger.holder, NOW), 'person').map((h) => h.id)).toContain(stranger.id)
    expect(of(quickFind(store, head, stranger.holder, NOW), 'person').map((h) => h.id)).not.toContain(stranger.id)
    // over many texts: every person is of the branch, every department is the head's own, every place one of the scope, and the console-only kinds never appear
    const scope = new Set([...store.posts.values()].filter((p) => mine.has(p.id)).map((p) => p.work_point_id))
    let seen = 0
    for (const text of ['an', 'ar', 'io', 'ma', 'bar', 'se', 'co', 'po', 'sc', 'de', 'ctr', 'srl', w.head.holder.slice(0, 3)]) {
      const groups = quickFind(store, head, text, NOW)
      expect(groups.map((g) => g.kind).filter((k) => k === 'post' || k === 'decision' || k === 'partner')).toEqual([])
      for (const h of flat(groups)) {
        seen++
        if (h.kind === 'person') expect(mine.has(h.id), `${text}: ${h.title}`).toBe(true)
        if (h.kind === 'department') expect(h.id).toBe(w.head.department_id)
        // a place opens at its own level only when it is one of the scope's; a zone only when it holds one of them
        if (h.kind === 'place' && h.href.includes('loc=')) expect(scope.has(h.id), `${text}: ${h.title}`).toBe(true)
        if (h.kind === 'place' && !h.href.includes('loc=')) expect(workPointsIn(store, zonesOf(store).find((z) => z.id === h.id)!).some((x) => scope.has(x.id)), `${text}: ${h.title}`).toBe(true)
        if (h.kind === 'contract') expect(store.contracts.get(h.id)?.department_id).toBe(w.head.department_id)
      }
    }
    expect(seen).toBeGreaterThan(0)
  })

  it('un post de execuție și un șef de echipă nu găsesc niciun om și niciun contract (pagina Oameni nu e a lor)', () => {
    for (const post of [w.own[0], w.lead]) {
      const access = postAccess(post.id)
      for (const text of ['an', 'ar', 'ma', 'ctr', post.holder]) {
        const kinds = quickFind(store, access, text, NOW).map((g) => g.kind)
        expect(kinds.filter((k) => k !== 'department' && k !== 'place'), `${post.id} ${text}`).toEqual([])
      }
    }
  })

  it('un fan, un artist, echipa și nimeni nu primesc nimic, orice ar căuta', () => {
    const others = [roleAccess({ role: 'client', sub: clientSub('ioana.vasilescu@example.test') }), roleAccess({ role: 'artist', sub: 'act-1' }), roleAccess({ role: 'echipa', sub: '-' }), null, undefined]
    for (const access of others) for (const text of ['Bar 6', 'an', 'ma', 'ctr', 'bar', w.own[0].holder]) expect(quickFind(store, access, text, NOW)).toEqual([])
  })

  it('un text prea scurt sau gol nu găsește nimic, iar unul foarte lung nu strică nimic', () => {
    expect(quickFind(store, OWNER, '', NOW)).toEqual([])
    expect(quickFind(store, OWNER, ' b ', NOW)).toEqual([])
    expect(quickFind(store, OWNER, 'x'.repeat(5000), NOW)).toEqual([])
  })

  it('acțiunea de pe server citește sesiunea din cerere și nu primește nimic altceva decât textul', () => {
    const code = readFileSync('src/components/shell/quick-find-action.ts', 'utf8')
    expect(code.startsWith("'use server'")).toBe(true)
    expect(code).toContain('currentAccess()')
    expect(code).toMatch(/export async function quickFindAction\(text: string\)/)
    // the client side never imports the domain: it draws what the action sends
    const client = readFileSync('src/components/shell/shell-topbar.tsx', 'utf8')
    expect(client).not.toMatch(/from '\.\.\/\.\.\/domain|quick-find-action/)
  })

  it('fiecare fel de rezultat are un nume în română și în engleză', () => {
    for (const k of ['page', ...FIND_KINDS]) {
      expect(DICT.ro[`find.kind.${k}` as keyof typeof DICT.ro], k).toBeTruthy()
      expect(DICT.en[`find.kind.${k}` as keyof typeof DICT.en], k).toBeTruthy()
    }
  })
})
