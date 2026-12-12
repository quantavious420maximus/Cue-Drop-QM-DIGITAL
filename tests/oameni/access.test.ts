import { describe, expect, it } from 'vitest'
import { canView } from '../../src/domain/acces/access'
import { roleAllowsPath } from '../../src/domain/acces/paths'
import { postSub } from '../../src/domain/acces/token'
import { allowsPerson, allowsPost, peopleScope } from '../../src/domain/oameni/scope'
import { ORGANIZER, NOW, OWNER, postAccess, roleAccess, world } from './helpers'

describe('cine vede pagina Oameni și până unde', () => {
  const w = world()

  it('proprietarul și organizatorul văd tot', () => {
    for (const a of [OWNER, ORGANIZER]) {
      const scope = peopleScope(w.store, a, NOW)
      expect(scope?.all).toBe(true)
      expect(allowsPost(w.store, scope!, w.other[0].id)).toBe(true)
      expect(allowsPost(w.store, scope!, w.own[0].id)).toBe(true)
    }
    expect(peopleScope(w.store, OWNER, NOW)?.by).toBe('proprietar')
    expect(peopleScope(w.store, ORGANIZER, NOW)?.by).toBe('organizator')
  })

  it('șeful de departament vede doar departamentul lui', () => {
    expect(w.mine.all).toBe(false)
    expect(w.mine.by).toBe(`post:${w.head.id}`)
    expect(w.own.every((p) => allowsPost(w.store, w.mine, p.id))).toBe(true)
    expect(allowsPost(w.store, w.mine, w.head.id)).toBe(true)
    expect(w.other.some((p) => allowsPost(w.store, w.mine, p.id))).toBe(false)
    expect(allowsPost(w.store, w.mine, 'nu-exista')).toBe(false)
  })

  it('o persoană fără post se vede doar în departamentul în care a fost adusă', () => {
    const base = { id: 'x', name: 'A', email: null, phone: null, firm: null, post_id: null, added_at: '', added_by: 'organizator', source: 'manual' as const, revoked_at: null, revoked_by: null }
    expect(allowsPerson(w.store, w.mine, { ...base, department_id: w.head.department_id })).toBe(true)
    expect(allowsPerson(w.store, w.mine, { ...base, department_id: w.other[0].department_id })).toBe(false)
    expect(allowsPerson(w.store, w.mine, { ...base, department_id: null })).toBe(false)
    expect(allowsPerson(w.store, w.all, { ...base, department_id: null })).toBe(true)
    expect(allowsPerson(w.store, w.mine, { ...base, department_id: null, post_id: w.own[0].id })).toBe(true)
    expect(allowsPerson(w.store, w.mine, { ...base, department_id: null, post_id: w.other[0].id })).toBe(false)
  })

  it('un post simplu, șeful de echipă, clientul, artistul, echipa și nimeni nu văd pagina', () => {
    expect(peopleScope(w.store, postAccess(w.own[0].id), NOW)).toBeNull()
    expect(peopleScope(w.store, postAccess(w.lead.id), NOW)).toBeNull()
    expect(peopleScope(w.store, postAccess('nu-exista'), NOW)).toBeNull()
    for (const claim of [{ role: 'client', sub: '-' }, { role: 'artist', sub: 'x' }, { role: 'echipa', sub: '-' }, { role: 'post', sub: '-' }] as const) {
      expect(peopleScope(w.store, roleAccess(claim), NOW)).toBeNull()
    }
    expect(peopleScope(w.store, null, NOW)).toBeNull()
  })

  it('directorul unei direcții vede departamentele direcției lui, nu pe ale altora', () => {
    const scope = peopleScope(w.store, postAccess(w.director.id), NOW)!
    expect(scope.all).toBe(false)
    expect(allowsPost(w.store, scope, w.own[0].id)).toBe(true)
    const elsewhere = w.other.find((p) => p.direction_id !== w.head.direction_id)!
    expect(allowsPost(w.store, scope, elsewhere.id)).toBe(false)
  })

  it('o sesiune legată de un link oprit nu mai vede nimic', async () => {
    const { issueLink, revokeLink } = await import('../../src/domain/teren/links')
    const r = issueLink(w.store, w.head.id, 'organizator', new Date(NOW.getTime() + 3_600_000), NOW)
    if (!r.ok) throw new Error('link')
    const a = roleAccess({ role: 'post', sub: r.value.sub })
    expect(peopleScope(w.store, a, NOW)?.all).toBe(false)
    revokeLink(w.store, r.value.link.id, 'organizator', NOW)
    expect(peopleScope(w.store, a, NOW)).toBeNull()
  })

  it('canView({ page: "oameni" }) spune același lucru ca scope-ul', () => {
    expect(canView(w.store, OWNER, { page: 'oameni' }, NOW)).toBe(true)
    expect(canView(w.store, ORGANIZER, { page: 'oameni' }, NOW)).toBe(true)
    expect(canView(w.store, postAccess(w.head.id), { page: 'oameni' }, NOW)).toBe(true)
    expect(canView(w.store, postAccess(w.own[0].id), { page: 'oameni' }, NOW)).toBe(false)
    expect(canView(w.store, roleAccess({ role: 'client', sub: '-' }), { page: 'oameni' }, NOW)).toBe(false)
    expect(canView(w.store, null, { page: 'oameni' }, NOW)).toBe(false)
  })

  it('poarta lasă un post pe pagina Oameni (pagina hotărăște cât vede), dar nu pe altceva din consolă; organizatorul are tot /consola', () => {
    const post = { role: 'post' as const, sub: postSub(w.head.id) }
    expect(roleAllowsPath(post, '/consola/oameni')).toBe(true)
    expect(roleAllowsPath(post, '/consola/oameni/')).toBe(true)
    // one segment under it is the record page of a person (the page decides who it shows it to); nothing deeper, and no other console page
    expect(roleAllowsPath(post, '/consola/oameni/ceva')).toBe(true)
    expect(roleAllowsPath(post, '/consola/oameni/ceva/altceva')).toBe(false)
    expect(roleAllowsPath(post, '/consola/juridic')).toBe(false)
    expect(roleAllowsPath({ role: 'organizator', sub: '-' }, '/consola/oameni')).toBe(true)
    for (const role of ['client', 'artist', 'echipa'] as const) expect(roleAllowsPath({ role, sub: 'x' }, '/consola/oameni')).toBe(false)
  })
})
