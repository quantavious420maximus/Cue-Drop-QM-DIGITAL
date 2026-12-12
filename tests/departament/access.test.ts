import { describe, expect, it } from 'vitest'
import { canView, OWNER } from '../../src/domain/acces/access'
import { roleAllowsPath, roleHome } from '../../src/domain/acces/paths'
import { postSub, type RoleClaim } from '../../src/domain/acces/token'
import { headPostOf, mayOpenDepartment } from '../../src/domain/departament/access'
import { departmentPath, landingOf } from '../../src/domain/departament/landing'
import { ALL_SCOPE, scopeOf } from '../../src/domain/control/scope'
import { NOW, ORGANIZER, postAccess, roleAccess, world } from '../oameni/helpers'

describe('cine deschide casa unui departament', () => {
  const w = world()
  const dep = w.head.department_id as string
  const otherDep = w.other[0].department_id as string
  const claimOf = (id: string): RoleClaim => ({ role: 'post', sub: postSub(id) })

  it('proprietarul și organizatorul deschid orice departament care există', () => {
    for (const a of [OWNER, ORGANIZER]) {
      expect(canView(w.store, a, { page: 'departament', id: dep }, NOW)).toBe(true)
      expect(canView(w.store, a, { page: 'departament', id: otherDep }, NOW)).toBe(true)
    }
    expect(mayOpenDepartment(w.store, ALL_SCOPE, dep)).toBe(true)
    expect(mayOpenDepartment(w.store, ALL_SCOPE, 'nu-exista')).toBe(false)
  })

  it('șeful vede doar casa departamentului lui; casa altuia îi este refuzată', () => {
    const a = postAccess(w.head.id)
    expect(canView(w.store, a, { page: 'departament', id: dep }, NOW)).toBe(true)
    expect(canView(w.store, a, { page: 'departament', id: otherDep }, NOW)).toBe(false)
    expect(canView(w.store, a, { page: 'departament', id: 'nu-exista' }, NOW)).toBe(false)
    expect(mayOpenDepartment(w.store, scopeOf(w.store, w.head.id), otherDep)).toBe(false)
  })

  it('un post simplu și un șef de echipă intră în casa departamentului lor și în niciun alt departament', () => {
    for (const p of [w.own[0], w.lead]) {
      const a = postAccess(p.id)
      expect(canView(w.store, a, { page: 'departament', id: dep }, NOW), p.id).toBe(true)
      expect(canView(w.store, a, { page: 'departament', id: otherDep }, NOW), p.id).toBe(false)
    }
  })

  it('directorul unei direcții intră în departamentele direcției lui, nu în ale altora', () => {
    const a = postAccess(w.director.id)
    expect(canView(w.store, a, { page: 'departament', id: dep }, NOW)).toBe(true)
    const elsewhere = w.other.find((p) => p.direction_id !== w.head.direction_id)!.department_id as string
    expect(canView(w.store, a, { page: 'departament', id: elsewhere }, NOW)).toBe(false)
  })

  it('clientul, artistul, echipa, o sesiune fără post și nimeni nu intră', () => {
    for (const claim of [{ role: 'client', sub: '-' }, { role: 'artist', sub: 'x' }, { role: 'echipa', sub: '-' }, { role: 'post', sub: '-' }] as const) {
      expect(canView(w.store, roleAccess(claim), { page: 'departament', id: dep }, NOW), claim.role).toBe(false)
    }
    expect(canView(w.store, null, { page: 'departament', id: dep }, NOW)).toBe(false)
  })

  it('poarta lasă un post pe pagina unui departament, dar nu pe altceva din consolă și nu mai jos de ea', () => {
    const post = claimOf(w.own[0].id)
    expect(roleAllowsPath(post, departmentPath(dep))).toBe(true)
    expect(roleAllowsPath(post, `${departmentPath(dep)}/`)).toBe(true)
    expect(roleAllowsPath(post, '/consola/departament')).toBe(false)
    expect(roleAllowsPath(post, '/consola/departament/')).toBe(false)
    expect(roleAllowsPath(post, `${departmentPath(dep)}/altceva`)).toBe(false)
    expect(roleAllowsPath(post, '/consola/departament/../juridic')).toBe(false)
    expect(roleAllowsPath(post, '/consola/structura')).toBe(false)
    expect(roleAllowsPath({ role: 'organizator', sub: '-' }, departmentPath(dep))).toBe(true)
    for (const role of ['client', 'artist', 'echipa'] as const) expect(roleAllowsPath({ role, sub: 'x' }, departmentPath(dep))).toBe(false)
  })
})

describe('unde ajunge cine intră', () => {
  const w = world()
  const dep = w.head.department_id as string

  it('un post (șef sau simplu), pe un link sau pe un cod mai vechi, ajunge în casa departamentului lui', () => {
    for (const p of [w.head, w.lead, w.own[0]]) {
      expect(landingOf(w.store, { role: 'post', sub: postSub(p.id) })).toBe(departmentPath(dep))
      expect(landingOf(w.store, { role: 'post', sub: postSub(p.id, 'link-0001') })).toBe(departmentPath(dep))
    }
  })

  it('directorul unei direcții, un post care nu e în magazie și un departament oprit păstrează aterizarea de dinainte', () => {
    const claim = { role: 'post', sub: postSub(w.director.id) } as const
    expect(landingOf(w.store, claim)).toBe(roleHome(claim))
    const ghost = { role: 'post', sub: postSub('nu-exista') } as const
    expect(landingOf(w.store, ghost)).toBe(roleHome(ghost))
    w.store.departments.set(dep, { ...w.store.departments.get(dep)!, enabled: false })
    const own = { role: 'post', sub: postSub(w.own[0].id, 'link-0001') } as const
    expect(landingOf(w.store, own)).toBe(roleHome(own))
    w.store.departments.set(dep, { ...w.store.departments.get(dep)!, enabled: true })
  })

  it('organizatorul și celelalte roluri aterizează unde aterizau; linkul unui eveniment pregătit își păstrează pagina', () => {
    for (const claim of [{ role: 'organizator', sub: '-' }, { role: 'client', sub: '-' }, { role: 'echipa', sub: '-' }, { role: 'artist', sub: 'trupa-nisipul-canta' }] as const) {
      expect(landingOf(w.store, claim)).toBe(roleHome(claim))
    }
    const prepared = { role: 'post', sub: postSub(w.own[0].id, 'ev1-link-0001') } as const
    expect(landingOf(w.store, prepared)).toBe('/eu/eveniment')
  })

  it('fiecare departament pornit cu posturi are un șef', () => {
    expect(headPostOf(w.store, dep)?.id).toBe(w.head.id)
    for (const d of w.store.departments.values()) if (d.enabled && [...w.store.posts.values()].some((p) => p.department_id === d.id)) expect(headPostOf(w.store, d.id), d.id).not.toBeNull()
  })
})
