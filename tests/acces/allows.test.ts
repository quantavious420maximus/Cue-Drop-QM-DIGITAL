import { describe, expect, it } from 'vitest'
import { allows, OWNER, type Access } from '../../src/domain/acces/access'
import { ROLES, type Role } from '../../src/domain/acces/roles'

const as = (role: Role): Access => ({ kind: 'role', claim: { role, sub: '-' } })

describe('cine are voie la acțiunile serverului', () => {
  it('proprietarul poate orice; fără sesiune nimeni nu poate nimic', () => {
    for (const r of ROLES) expect(allows(OWNER, r)).toBe(true)
    expect(allows(OWNER)).toBe(true)
    expect(allows(null, 'organizator')).toBe(false)
    expect(allows(undefined, 'client')).toBe(false)
  })

  it('o acțiune doar pentru organizator (coduri noi, decizie, scenarii) e refuzată celorlalte roluri', () => {
    for (const r of ROLES) expect(allows(as(r), 'organizator'), r).toBe(r === 'organizator')
  })

  it('sarcinile echipei: echipă sau organizator, nu client sau artist', () => {
    for (const r of ROLES) expect(allows(as(r), 'echipa', 'organizator'), r).toBe(r === 'echipa' || r === 'organizator')
  })
})
