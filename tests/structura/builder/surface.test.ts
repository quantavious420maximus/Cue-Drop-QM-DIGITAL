import { describe, expect, it } from 'vitest'
import { roleAllowsPath } from '../../../src/domain/acces/paths'
import { postSub, type RoleClaim } from '../../../src/domain/acces/token'
import type { Access } from '../../../src/domain/acces/access'
import { addKindUnder, dropOp } from '../../../src/domain/structura/builder/dnd'
import { parseOp } from '../../../src/domain/structura/builder/parse'
import { editorFor } from '../../../src/domain/structura/builder/rights'
import { deleteImpact, runEdit } from '../../../src/domain/structura/builder/run'
import { builderScreen } from '../../../src/domain/structura/builder/screen'
import { controlStore, NOON, ORG, headOfDepartment } from './helpers'

const role = (claim: RoleClaim): Access => ({ kind: 'role', claim })
const post = (id: string): Access => role({ role: 'post', sub: postSub(id) })

describe('cine editează', () => {
  const s = controlStore()
  it('proprietarul și organizatorul: tot; șeful unui departament: departamentul lui; nimeni altcineva', () => {
    expect(editorFor(s, { kind: 'owner' })).toMatchObject({ by: 'owner', scope: 'all' })
    expect(editorFor(s, role({ role: 'organizator', sub: '-' }))).toMatchObject({ by: 'organizator', scope: 'all' })
    expect(editorFor(s, post('F30'))).toMatchObject({ by: 'post:F30', scope: { department_id: 'dep-30' } })
    for (const id of ['30a.1', '30a.1.1.1', 'D4', 'DG', 'nu-exista']) expect(editorFor(s, post(id)), id).toBeNull()
    for (const claim of [{ role: 'client', sub: '-' }, { role: 'artist', sub: 'x' }, { role: 'echipa', sub: '-' }, { role: 'post', sub: '-' }] as RoleClaim[]) expect(editorFor(s, role(claim)), claim.role).toBeNull()
    expect(editorFor(s, null)).toBeNull()
  })
  it('sesiunea unui post ajunge la constructor, nu la restul consolei', () => {
    const claim: RoleClaim = { role: 'post', sub: postSub('F30') }
    expect(roleAllowsPath(claim, '/consola/structura/constructor')).toBe(true)
    expect(roleAllowsPath(claim, '/consola/structura/constructor/')).toBe(true)
    for (const p of ['/consola', '/consola/structura', '/consola/structura/constructor/ciorna/ciorna-1', '/consola/structura/constructorx', '/consola/structura/constructor/../..']) expect(roleAllowsPath(claim, p), p).toBe(false)
    expect(roleAllowsPath(claim, '/control')).toBe(true)
    expect(roleAllowsPath({ role: 'post', sub: '-' }, '/consola/structura/constructor')).toBe(false)
    expect(roleAllowsPath({ role: 'client', sub: '-' }, '/consola/structura/constructor')).toBe(false)
  })
  it('un șef de departament vede în arbore doar departamentul lui, fără scene, fără ciorne', () => {
    const screen = builderScreen(s, headOfDepartment(s, 'dep-30'))
    expect(screen.data.departments.map((d) => d.id)).toEqual(['dep-30'])
    expect(screen.data.directions).toHaveLength(1)
    expect(screen.data.scenes).toEqual([])
    expect(screen.data.posts.every((p) => p[4] === 'dep-30')).toBe(true)
    expect(builderScreen(s, ORG).data.posts.length).toBeGreaterThan(800)
  })
})

describe('ce primește serverul de la browser nu e crezut', () => {
  it('doar formele cunoscute trec; restul e aruncat', () => {
    expect(parseOp({ t: 'rename', node: { kind: 'post', id: 'x' }, name: 'A', extra: 'b' })).toEqual({ t: 'rename', node: { kind: 'post', id: 'x' }, name: 'A' })
    expect(parseOp({ t: 'add_scene' })).toEqual({ t: 'add_scene' })
    expect(parseOp({ t: 'move', node: { kind: 'post', id: 'a' }, to: { kind: 'subdepartment', id: 'b' } })).toMatchObject({ t: 'move' })
    for (const bad of [null, 'x', 1, {}, { t: 'drop' }, { t: 'rename', node: { kind: 'planet', id: 'x' }, name: 'A' }, { t: 'rename', node: { kind: 'post', id: '' }, name: 'A' }, { t: 'rename', node: { kind: 'post', id: 'x' }, name: 5 }, { t: 'add', kind: 'direction', parent: { kind: 'post', id: 'a' }, name: 'x' }, { t: 'delete', node: 'x' }, { t: 'rename', node: { kind: 'post', id: 'x' }, name: 'x'.repeat(401) }]) expect(parseOp(bad), JSON.stringify(bad)).toBeNull()
  })
  it('mutarea prin tragere: ce are sens și ce nu', () => {
    expect(dropOp({ kind: 'post', id: 'a' }, { kind: 'subdepartment', id: 'b' })).toEqual({ t: 'move', node: { kind: 'post', id: 'a' }, to: { kind: 'subdepartment', id: 'b' } })
    expect(dropOp({ kind: 'post', id: 'a' }, { kind: 'post', id: 'b' })).toMatchObject({ t: 'move' })
    expect(dropOp({ kind: 'subdepartment', id: 'a' }, { kind: 'department', id: 'b' })).toMatchObject({ t: 'move' })
    expect(dropOp({ kind: 'department', id: 'a' }, { kind: 'direction', id: 'b' })).toMatchObject({ t: 'move' })
    expect(dropOp({ kind: 'post', id: 'a' }, { kind: 'post', id: 'a' })).toBeNull()
    expect(dropOp({ kind: 'direction', id: 'a' }, { kind: 'department', id: 'b' })).toBeNull()
    expect(dropOp({ kind: 'department', id: 'a' }, { kind: 'subdepartment', id: 'b' })).toBeNull()
  })
  it('„Adaugă” face ce are sens sub fiecare nivel', () => {
    expect(addKindUnder('direction')?.kind).toBe('department')
    expect(addKindUnder('department')?.kind).toBe('subdepartment')
    expect(addKindUnder('subdepartment')?.kind).toBe('post')
    expect(addKindUnder('post', 3)?.kind).toBe('post')
    expect(addKindUnder('post', 4)).toBeNull()
    expect(addKindUnder('workpoint')).toBeNull()
  })
})

describe('ce se întâmplă cu o ștergere, spus înainte', () => {
  it('numără ce ia și listează ce o ține', () => {
    const s = controlStore()
    const r = deleteImpact(s, { kind: 'subdepartment', id: 'sub-30a' }, ORG, NOON)
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.value.counts.posts).toBe(r.value.counts.posts > 0 ? r.value.counts.posts : 1)
      expect(r.value.counts.subdepartments).toBe(1)
      expect(r.value.blockers.length).toBeGreaterThan(0)
    }
    expect(deleteImpact(s, { kind: 'post', id: '30a.1' }, ORG, NOON)).toMatchObject({ ok: false, errors: [{ code: 'HAS_CHILDREN' }] })
    expect(deleteImpact(s, { kind: 'post', id: '31a.1.1.1' }, headOfDepartment(s, 'dep-30'), NOON)).toMatchObject({ ok: false, errors: [{ code: 'REFUSED' }] })
  })
  it('fără nicio trimitere, o echipă nouă se șterge cu tot cu postul ei', () => {
    const s = controlStore()
    runEdit(s, { t: 'add', kind: 'subdepartment', parent: { kind: 'department', id: 'dep-30' }, name: 'Temporară' }, ORG, NOON)
    const sub = [...s.subdepartments.values()].find((x) => x.name === 'Temporară')!
    const lead = [...s.posts.values()].find((p) => p.subdepartment_id === sub.id)!
    // the invented holder of the new lead is on shift in none of the moments when its shift is off
    const when = new Date(lead.shift === 'birou' ? '2026-11-26T20:00:00Z' : NOON.getTime())
    const impact = deleteImpact(s, { kind: 'subdepartment', id: sub.id }, ORG, when)
    expect(impact.ok && impact.value.counts).toMatchObject({ posts: 1, subdepartments: 1 })
  })
})
