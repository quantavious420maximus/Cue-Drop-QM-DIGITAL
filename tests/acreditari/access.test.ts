import { describe, expect, it } from 'vitest'
import { canView } from '../../src/domain/acces/access'
import { roleAllowsPath } from '../../src/domain/acces/paths'
import { postSub } from '../../src/domain/acces/token'
import { accreditationRows } from '../../src/domain/acreditari/view'
import { acreditariCsv } from '../../src/domain/acreditari/export'
import { peopleScope } from '../../src/domain/oameni/scope'
import { issueLink, revokeLink } from '../../src/domain/teren/links'
import { ORGANIZER, NOW, OWNER, postAccess, roleAccess, staffed, world } from './helpers'

describe('cititorul de la poartă: cine îl deschide', () => {
  const w = world()
  const gatePost = [...w.store.posts.values()].find((p) => w.store.workPoints.get(p.work_point_id)?.kind === 'poarta')!

  it('proprietarul, organizatorul și un post care stă la o poartă', () => {
    expect(canView(w.store, OWNER, { page: 'poarta' }, NOW)).toBe(true)
    expect(canView(w.store, ORGANIZER, { page: 'poarta' }, NOW)).toBe(true)
    expect(canView(w.store, postAccess(gatePost.id), { page: 'poarta' }, NOW)).toBe(true)
  })

  it('nu: un post de altundeva, șeful unui departament, clientul, artistul, echipa, fără sesiune', () => {
    expect(canView(w.store, postAccess(w.own[0].id), { page: 'poarta' }, NOW)).toBe(false)
    expect(canView(w.store, postAccess(w.head.id), { page: 'poarta' }, NOW)).toBe(false)
    expect(canView(w.store, postAccess('nu-exista'), { page: 'poarta' }, NOW)).toBe(false)
    for (const role of ['client', 'artist', 'echipa'] as const) expect(canView(w.store, roleAccess({ role, sub: '-' }), { page: 'poarta' }, NOW), role).toBe(false)
    expect(canView(w.store, null, { page: 'poarta' }, NOW)).toBe(false)
  })

  it('un post de poartă cu linkul oprit nu mai deschide cititorul', () => {
    const link = issueLink(w.store, gatePost.id, 'organizator', new Date(NOW.getTime() + 3_600_000), NOW)
    if (!link.ok) throw new Error('link')
    const access = roleAccess({ role: 'post', sub: postSub(gatePost.id, link.value.link.id) })
    expect(canView(w.store, access, { page: 'poarta' }, NOW)).toBe(true)
    revokeLink(w.store, link.value.link.id, 'organizator', NOW)
    expect(canView(w.store, access, { page: 'poarta' }, NOW)).toBe(false)
  })

  it('căile: sesiunea unui post le deschide (pagina hotărăște), clientul și artistul nu', () => {
    const post = { role: 'post', sub: postSub(gatePost.id) } as const
    expect(roleAllowsPath(post, '/consola/poarta')).toBe(true)
    expect(roleAllowsPath(post, '/consola/acreditari')).toBe(true)
    expect(roleAllowsPath(post, '/eu/acreditare')).toBe(true)
    expect(roleAllowsPath({ role: 'client', sub: '-' }, '/consola/poarta')).toBe(false)
    expect(roleAllowsPath({ role: 'artist', sub: 'x' }, '/consola/acreditari')).toBe(false)
    expect(roleAllowsPath({ role: 'echipa', sub: '-' }, '/consola/poarta')).toBe(false)
  })
})

describe('tabelul de acreditări: fiecare vede doar ce îi aparține', () => {
  it('organizatorul vede toate, șeful de departament doar ale departamentului lui, un post simplu nimic', () => {
    const w = world()
    staffed(w, 'Ana', w.own[0].id)
    staffed(w, 'Zed', w.other[0].id)
    expect(accreditationRows(w.store, w.all, NOW).map((r) => r.person).sort()).toEqual(['Ana', 'Zed'])
    expect(accreditationRows(w.store, w.mine, NOW).map((r) => r.person)).toEqual(['Ana'])
    expect(peopleScope(w.store, postAccess(w.own[1].id), NOW)).toBeNull()
  })

  it('exportul CSV are aceleași rânduri ca pagina, fără coduri', () => {
    const w = world()
    const a = staffed(w, 'Ana', w.own[0].id).accreditation
    staffed(w, 'Zed', w.other[0].id)
    const mine = acreditariCsv(w.store, w.mine, NOW)
    expect(mine.filename).toBe('scena-acreditari.csv')
    expect(mine.body.startsWith('﻿')).toBe(true)
    expect(mine.body).toContain('Ana')
    expect(mine.body).not.toContain('Zed')
    expect(mine.body).not.toContain(a.code)
    expect(mine.body).toContain(a.code.slice(-4))
    expect(mine.body.trim().split('\r\n')).toHaveLength(2)
    expect(acreditariCsv(w.store, w.all, NOW).body.trim().split('\r\n')).toHaveLength(3)
  })

  it('o acreditare retrasă rămâne în tabel, cu starea ei', () => {
    const w = world()
    const { invitation } = staffed(w)
    return import('../../src/domain/oameni/invitations').then(({ revokeInvitation }) => {
      revokeInvitation(w.store, w.all, invitation.id, NOW)
      expect(accreditationRows(w.store, w.all, NOW)[0]).toMatchObject({ state: 'retrasa', inside: false })
    })
  })
})
