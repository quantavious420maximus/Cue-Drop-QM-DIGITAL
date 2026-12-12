import { describe, expect, it } from 'vitest'
import { addPerson } from '../../src/domain/oameni/import'
import { inviteToPost, acceptInvitation } from '../../src/domain/oameni/invitations'
import { revokePerson } from '../../src/domain/oameni/people'
import { oameniState } from '../../src/domain/oameni/state'
import { freePosts, listPeople, PAGE_SIZE } from '../../src/domain/oameni/view'
import { NOW, world } from './helpers'

const add = (w: ReturnType<typeof world>, name: string, post?: string, scope = w.all) => {
  const r = addPerson(w.store, scope, { name, email: `${name.toLowerCase()}@x.ro`, firm: 'Alfa', post }, NOW)
  if (!r.ok) throw new Error(r.errors[0].code)
  return r.value
}

describe('lista de oameni', () => {
  it('începe goală: titularii de demo nu sunt oameni și apar doar la cerere', () => {
    const w = world()
    const v = listPeople(w.store, w.all, {}, NOW)
    expect(v).toMatchObject({ total: 0, rows: [], free_posts: w.store.posts.size })
    expect(v.demo_posts).toBe(w.store.posts.size)
    const demo = listPeople(w.store, w.all, { demo: true }, NOW)
    expect(demo.total).toBe(w.store.posts.size)
    expect(demo.rows[0]).toMatchObject({ kind: 'demo', status: 'demo', id: null })
    expect(demo.rows.length).toBe(PAGE_SIZE)
    expect(listPeople(w.store, w.all, { status: 'demo', page: 999 }, NOW).page).toBe(demo.pages)
  })

  it('arată starea fiecăruia și numără stările', () => {
    const w = world()
    add(w, 'Ana')
    const b = add(w, 'Bob', w.own[0].id)
    const c = add(w, 'Cami', w.own[1].id)
    const d = add(w, 'Dan', w.own[2].id)
    const e = add(w, 'Eli', w.own[3].id)
    const inv = inviteToPost(w.store, w.all, c.id, 24, NOW)
    const inv2 = inviteToPost(w.store, w.all, d.id, 24, NOW)
    if (!inv.ok || !inv2.ok) throw new Error('invitații')
    acceptInvitation(w.store, inv2.value.link.id, NOW)
    revokePerson(w.store, w.all, e.id, NOW)
    const v = listPeople(w.store, w.all, {}, NOW)
    expect(Object.fromEntries(v.rows.map((r) => [r.name, r.status]))).toEqual({ Ana: 'fara_post', Bob: 'pe_post', Cami: 'invitat', Dan: 'activ', Eli: 'revocat' })
    expect(v.counts).toEqual({ fara_post: 1, pe_post: 1, invitat: 1, activ: 1, revocat: 1 })
    expect(v.free_posts).toBe(w.store.posts.size - 3)
    expect(b.id).toBeTruthy()
    expect(v.rows.find((r) => r.name === 'Cami')?.invitation_id).toBe(inv.value.invitation.id)
  })

  it('caută după nume, e-mail, firmă, post și cod, fără diacritice sau majuscule, și filtrează pe departament și pe stare', () => {
    const w = world()
    add(w, 'Ștefan', w.own[0].id)
    add(w, 'Bogdan', w.other[0].id)
    expect(listPeople(w.store, w.all, { q: 'STEFAN' }, NOW).rows.map((r) => r.name)).toEqual(['Ștefan'])
    expect(listPeople(w.store, w.all, { q: 'bogdan@x' }, NOW).total).toBe(1)
    expect(listPeople(w.store, w.all, { q: 'alfa' }, NOW).total).toBe(2)
    expect(listPeople(w.store, w.all, { q: w.own[0].id }, NOW).rows.map((r) => r.name)).toEqual(['Ștefan'])
    expect(listPeople(w.store, w.all, { department: w.head.department_id! }, NOW).rows.map((r) => r.name)).toEqual(['Ștefan'])
    expect(listPeople(w.store, w.all, { status: 'activ' }, NOW).total).toBe(0)
    expect(listPeople(w.store, w.all, { department: 'nu-exista' }, NOW).total).toBe(2)
  })

  it('un șef vede doar oamenii și posturile departamentului lui, iar filtrul nu iese din raza lui', () => {
    const w = world()
    add(w, 'Ana', w.own[0].id)
    add(w, 'Bob', w.other[0].id)
    add(w, 'FaraPost')
    const mine = listPeople(w.store, w.mine, {}, NOW)
    expect(mine.rows.map((r) => r.name)).toEqual(['Ana'])
    expect(mine.counts.fara_post).toBe(0)
    expect(mine.departments.map((d) => d.id)).toEqual([w.head.department_id])
    expect(mine.demo_posts).toBeLessThan(w.store.posts.size)
    expect(listPeople(w.store, w.mine, { department: w.other[0].department_id! }, NOW).total).toBe(0)
    expect(listPeople(w.store, w.mine, { q: 'Bob' }, NOW).total).toBe(0)
    const demo = listPeople(w.store, w.mine, { status: 'demo' }, NOW)
    expect(demo.rows.every((r) => r.department_id === w.head.department_id)).toBe(true)
  })

  it('posturile libere pentru alegere: fără cele ocupate, doar din rază, cu plafon', () => {
    const w = world()
    add(w, 'Ana', w.own[0].id)
    const free = freePosts(w.store, w.mine, null)
    expect(free.some((p) => p.id === w.own[0].id)).toBe(false)
    expect(free.some((p) => p.id === w.own[1].id)).toBe(true)
    expect(free.some((p) => p.id === w.other[0].id)).toBe(false)
    expect(freePosts(w.store, w.all, null, 5)).toHaveLength(5)
    expect(freePosts(w.store, w.all, w.other[0].department_id).every((p) => w.store.posts.get(p.id)?.department_id === w.other[0].department_id)).toBe(true)
    expect(oameniState(w.store).people).toHaveLength(1)
  })
})
