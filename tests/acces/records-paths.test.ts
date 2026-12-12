import { describe, expect, it } from 'vitest'
import { roleAllowsPath } from '../../src/domain/acces/paths'
import { postSub } from '../../src/domain/acces/token'

describe('paginile de dosar: un post le deschide (pagina hotărăște ce vede), nimeni altcineva în afara organizatorului', () => {
  const post = { role: 'post' as const, sub: postSub('F64') }
  it('un post deschide dosarul unei persoane și pagina unui contract, dar nimic de sub ele', () => {
    expect(roleAllowsPath(post, '/consola/oameni/64a.3.1.1')).toBe(true)
    expect(roleAllowsPath(post, '/consola/contracte/ctr-033')).toBe(true)
    expect(roleAllowsPath(post, '/consola/oameni/64a.3/altceva')).toBe(false)
    expect(roleAllowsPath(post, '/consola/contracte')).toBe(false)
    expect(roleAllowsPath(post, '/consola/salarizare')).toBe(false)
    expect(roleAllowsPath(post, '/consola/creierul')).toBe(false)
  })
  it('clientul, artistul și echipa nu le deschid; organizatorul da', () => {
    for (const claim of [{ role: 'client' as const, sub: '-' }, { role: 'artist' as const, sub: 'act-1' }, { role: 'echipa' as const, sub: '-' }]) {
      expect(roleAllowsPath(claim, '/consola/oameni/64a.3')).toBe(false)
      expect(roleAllowsPath(claim, '/consola/contracte/ctr-033')).toBe(false)
    }
    expect(roleAllowsPath({ role: 'organizator', sub: '-' }, '/consola/oameni/64a.3')).toBe(true)
  })
})
