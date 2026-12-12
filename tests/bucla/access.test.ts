import { describe, expect, it } from 'vitest'
import { OWNER, canView, type Access } from '../../src/domain/acces/access'
import { roleAllowsPath } from '../../src/domain/acces/paths'
import { postSub } from '../../src/domain/acces/token'
import { approverPost, creatorPosts } from '../../src/domain/studio/roles'
import { newStore } from '../studio/helpers'
import { at } from './helpers'

const s = newStore()
const role = (r: 'client' | 'artist' | 'echipa' | 'organizator', sub = '-'): Access => ({ kind: 'role', claim: { role: r, sub } })
const post = (id: string): Access => ({ kind: 'role', claim: { role: 'post', sub: postSub(id) } })
const other = [...s.posts.values()].find((p) => s.departments.get(p.department_id ?? '')?.code === '46')!

describe('cine deschide pagina Bucla', () => {
  it('proprietarul, organizatorul și un post al departamentului Social și creatori; nimeni altcineva', () => {
    const page = { page: 'bucla' } as const
    expect(canView(s, OWNER, page, at(0))).toBe(true)
    expect(canView(s, role('organizator'), page, at(0))).toBe(true)
    expect(canView(s, post(approverPost(s)!.id), page, at(0))).toBe(true)
    expect(canView(s, post(creatorPosts(s)[0].id), page, at(0))).toBe(true)
    expect(canView(s, post(other.id), page, at(0))).toBe(false)
    expect(canView(s, role('client'), page, at(0))).toBe(false)
    expect(canView(s, role('artist', 'orice-act'), page, at(0))).toBe(false)
    expect(canView(s, role('echipa'), page, at(0))).toBe(false)
    expect(canView(s, null, page, at(0))).toBe(false)
  })
})

describe('căile de sub poartă', () => {
  const claim = (r: 'client' | 'artist' | 'echipa' | 'organizator' | 'post', sub = '-') => ({ role: r, sub }) as never
  it('linkul urmărit /c/<cod> îl urmează un cumpărător sau organizatorul, nu un artist sau echipa', () => {
    expect(roleAllowsPath(claim('client'), '/c/abcdefghjk')).toBe(true)
    expect(roleAllowsPath(claim('organizator'), '/c/abcdefghjk')).toBe(true)
    expect(roleAllowsPath(claim('artist', 'x'), '/c/abcdefghjk')).toBe(false)
    expect(roleAllowsPath(claim('echipa'), '/c/abcdefghjk')).toBe(false)
    expect(roleAllowsPath(claim('client'), '/cx/abcdefghjk')).toBe(false)
  })
  it('un post deschide /consola/bucla (pagina hotărăște cine vede ce), un client nu', () => {
    expect(roleAllowsPath(claim('post', postSub(approverPost(s)!.id)), '/consola/bucla')).toBe(true)
    expect(roleAllowsPath(claim('post', postSub(approverPost(s)!.id)), '/consola/bucla/altceva')).toBe(false)
    expect(roleAllowsPath(claim('client'), '/consola/bucla')).toBe(false)
    expect(roleAllowsPath(claim('organizator'), '/consola/bucla')).toBe(true)
  })
})
