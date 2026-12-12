import { describe, expect, it } from 'vitest'
import { eventStore, storeOfLink } from '../../src/domain/evenimente/scoped'
import { eventOfLink } from '../../src/domain/evenimente/link'
import { addPerson, commitImport } from '../../src/domain/oameni/import'
import { acceptInvitation, invitationByLink, inviteToPost } from '../../src/domain/oameni/invitations'
import { assignPerson, holderOf, statusOf } from '../../src/domain/oameni/people'
import { oameniState } from '../../src/domain/oameni/state'
import { holderName } from '../../src/domain/oameni/holder'
import { terenState } from '../../src/domain/teren/state'
import { claimLive } from '../../src/domain/teren/links'
import { postSub } from '../../src/domain/acces/token'
import { NOW, scopeOf, withEvent } from './helpers'

const firstPost = (s: ReturnType<typeof eventStore>) => [...s!.posts.values()].find((p) => p.level === 'executie')!

describe('evenimentul văzut ca un magazin (eventStore)', () => {
  it('nu există pentru un id necunoscut', () => {
    const { real } = withEvent()
    expect(eventStore(real, 'ev9')).toBeNull()
  })
  it('structura e a șablonului, cu posturi goale, și nu se scrie din vedere', () => {
    const { view, real } = withEvent('conferinta')
    expect(view.posts.size).toBeGreaterThan(0)
    expect(view.posts.size).not.toBe(real.posts.size)
    expect(holderName(view, firstPost(view).id)).toEqual({ name: '', real: false })
    expect(() => view.posts.set('x', firstPost(view))).toThrow()
    expect(() => view.posts.delete(firstPost(view).id)).toThrow()
    expect(() => view.departments.set('x', [...view.departments.values()][0])).toThrow()
  })
  it('înainte de șablon structura e goală', () => {
    const { view } = withEvent(null)
    expect(view.posts.size).toBe(0)
    expect(view.departments.size).toBe(0)
  })
  it('oamenii intră în înregistrarea evenimentului, nu în cea a evenimentului de demo', () => {
    const { real, view, event } = withEvent()
    const demoBefore = JSON.stringify(oameniState(real))
    const r = addPerson(view, scopeOf(view), { name: 'Ana Test', email: 'ana@exemplu.test', post: firstPost(view).id }, NOW)
    expect(r.ok).toBe(true)
    expect(oameniState(real)).toEqual(JSON.parse(demoBefore))
    expect(real.evenimente.get(event.id)!.people.people).toHaveLength(1)
    expect(oameniState(view).people).toHaveLength(1)
    expect(holderName(view, firstPost(view).id)).toEqual({ name: 'Ana Test', real: true })
  })
  it('importul CSV cu un rând greșit scrie doar rândurile bune, în eveniment', () => {
    const { view, real } = withEvent()
    const code = firstPost(view).id
    const csv = `nume,e-mail,cod post\nAna Test,ana@exemplu.test,${code}\nRând greșit,nu-e-adresa,xx.9.9`
    const r = commitImport(view, scopeOf(view), csv, NOW)
    expect(r.ok && [r.value.added, r.value.skipped]).toEqual([1, 1])
    expect(oameniState(view).people).toHaveLength(1)
    expect(oameniState(real).people).toHaveLength(0)
  })
  it('un post al evenimentului nu se ocupă prin codul unui post care există doar în demo', () => {
    const { view, real } = withEvent('conferinta')
    const onlyDemo = [...real.posts.values()].find((p) => !view.posts.has(p.id))!
    const r = addPerson(view, scopeOf(view), { name: 'Ana Test', post: onlyDemo.id }, NOW)
    expect(r.ok).toBe(false)
  })
  it('numerele sunt ale evenimentului pentru id-urile lui, ale magazinului pentru restul', () => {
    const { view, real } = withEvent()
    const seqBefore = real.counters.get('oameni_seq')
    addPerson(view, scopeOf(view), { name: 'Ana Test' }, NOW)
    expect(real.counters.get('oameni_seq')).toBe(seqBefore)
    expect(view.counters.get('oameni_seq')).toBe(1)
    expect(real.counters.get('journal_seq')).toBe(view.counters.get('journal_seq'))
    expect(real.journal.all().at(-1)?.subject.startsWith('ev1:')).toBe(true)
    expect(view.journal.all().length).toBeGreaterThan(0)
    expect(view.journal.all().every((e) => e.subject.startsWith('ev1:'))).toBe(true)
  })
})

describe('invitația unui eveniment nou', () => {
  function invited() {
    const w = withEvent()
    const post = firstPost(w.view)
    const person = addPerson(w.view, scopeOf(w.view), { name: 'Ana Test', email: 'ana@exemplu.test', post: post.id }, NOW)
    if (!person.ok) throw new Error('om')
    const inv = inviteToPost(w.view, scopeOf(w.view), person.value.id, 24, NOW)
    if (!inv.ok) throw new Error('invitație')
    return { ...w, post, person: person.value, inv: inv.value }
  }
  it('linkul poartă numele evenimentului și stă în lista de linkuri a lui, nu în a demo-ului', () => {
    const { real, inv, event } = invited()
    expect(inv.link.id).toMatch(/^ev1-link-\d{4}$/)
    expect(eventOfLink(inv.link.id)).toBe(event.id)
    expect(terenState(real).links.some((l) => l.id === inv.link.id)).toBe(false)
    expect(real.evenimente.get(event.id)!.teren.links.map((l) => l.id)).toContain(inv.link.id)
  })
  it('linkul deschide în vederea evenimentului și nu în magazinul real', () => {
    const { real, inv, post } = invited()
    const claim = { role: 'post' as const, sub: postSub(post.id, inv.link.id) }
    expect(claimLive(storeOfLink(real, inv.link.id)!, claim, NOW)).toBe(true)
    expect(claimLive(real, claim, NOW)).toBe(false)
  })
  it('prima intrare face omul „activ” în eveniment; a doua nu schimbă momentul; demo-ul rămâne gol', () => {
    const { real, view, inv, person } = invited()
    expect(statusOf(oameniState(view), person, NOW)).toBe('invitat')
    const first = new Date(NOW.getTime() + 60_000)
    expect(acceptInvitation(view, inv.link.id, first)?.id).toBe(person.id)
    expect(statusOf(oameniState(view), person, first)).toBe('activ')
    expect(acceptInvitation(view, inv.link.id, new Date(first.getTime() + 60_000))).toBeNull()
    expect(invitationByLink(view, inv.link.id)?.accepted_at).toBe(first.toISOString())
    expect(oameniState(real).invitations).toEqual([])
  })
  it('postul ocupat și mutarea lucrează în eveniment', () => {
    const { view, person, post } = invited()
    expect(holderOf(oameniState(view), post.id)?.id).toBe(person.id)
    const other = [...view.posts.values()].filter((p) => p.level === 'executie')[1]
    expect(assignPerson(view, scopeOf(view), person.id, post.id, NOW).ok).toBe(false)
    expect(assignPerson(view, scopeOf(view), person.id, other.id, NOW).ok).toBe(true)
  })
  it('un link de eveniment al unui eveniment care nu există nu deschide nimic', () => {
    const { real } = withEvent()
    expect(storeOfLink(real, 'ev7-link-0001')).toBeNull()
    expect(storeOfLink(real, 'link-0001')).toBe(real)
    expect(storeOfLink(real, null)).toBe(real)
  })
})
