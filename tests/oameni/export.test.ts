import { describe, expect, it } from 'vitest'
import { peopleCsv } from '../../src/domain/oameni/export'
import { addPerson } from '../../src/domain/oameni/import'
import { inviteToPost } from '../../src/domain/oameni/invitations'
import { revokePerson } from '../../src/domain/oameni/people'
import { NOW, world } from './helpers'

const add = (w: ReturnType<typeof world>, name: string, post?: string, scope = w.all) => {
  const r = addPerson(w.store, scope, { name, email: `${name.toLowerCase().replace(/\W/g, '')}@x.ro`, post }, NOW)
  if (!r.ok) throw new Error(r.errors[0].code)
  return r.value
}

describe('exportul CSV al tabelului de oameni', () => {
  it('are antetul, un rând pe om și starea de acum; fișier cu BOM și ;', () => {
    const w = world()
    const a = add(w, 'Ana', w.own[0].id)
    add(w, 'Bob')
    inviteToPost(w.store, w.all, a.id, 24, NOW)
    const csv = peopleCsv(w.store, w.all, NOW)
    expect(csv.filename).toBe('scena-oameni.csv')
    expect(csv.body.startsWith('﻿')).toBe(true)
    const lines = csv.body.trim().split('\r\n')
    expect(lines).toHaveLength(3)
    expect(lines[0]).toContain('Nume;')
    expect(lines[1]).toContain('Ana;')
    expect(lines[1]).toContain('invitat')
    expect(lines[2]).toContain('fără post')
  })

  it('un șef de departament primește doar oamenii din raza lui', () => {
    const w = world()
    add(w, 'Ana', w.own[0].id)
    add(w, 'Zed', w.other[0].id)
    const body = peopleCsv(w.store, w.mine, NOW).body
    expect(body).toContain('Ana')
    expect(body).not.toContain('Zed')
  })

  it('un nume care ar rula ca formulă într-o foaie de calcul primește apostrof; cei cu acces retras apar ca „revocat”', () => {
    const w = world()
    const x = add(w, '=CMD()', w.own[0].id)
    revokePerson(w.store, w.all, x.id, NOW)
    const body = peopleCsv(w.store, w.all, NOW).body
    expect(body).toContain("'=CMD()")
    expect(body).toContain('revocat')
  })
})
