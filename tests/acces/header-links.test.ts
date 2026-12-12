import { describe, expect, it } from 'vitest'
import type { Access } from '../../src/domain/acces/access'
import { roleAllowsPath } from '../../src/domain/acces/paths'
import { postSub, type RoleClaim } from '../../src/domain/acces/token'
import { headerHrefs, headerLinks } from '../../src/lib/header-links'

const claim = (role: RoleClaim['role'], sub = '-'): RoleClaim => ({ role, sub, exp: 0 }) as RoleClaim
const ROLES: RoleClaim[] = [
  claim('client'),
  claim('client', Buffer.from('cumparator@example.test').toString('base64url')),
  claim('artist', 'sera-voinic'),
  claim('echipa'),
  claim('organizator'),
  claim('post', postSub('23a.1.1.1')),
  claim('post', postSub('23a.1.1.1', 'link-1')),
]

describe('antetul: fiecare rol vede doar legături pe care le poate deschide', () => {
  for (const c of ROLES) {
    it(`${c.role} (${c.sub === '-' ? 'fără subiect' : 'cu subiect'}): toate adresele din antet trec de poarta rolului`, () => {
      for (const ticket of [null, 'A5EEE0DCF938489B']) {
        const hrefs = headerHrefs(headerLinks({ kind: 'role', claim: c }, ticket))
        expect(hrefs.length).toBeGreaterThan(0)
        for (const href of hrefs) expect(roleAllowsPath(c, href), `${c.role} -> ${href}`).toBe(true)
      }
    })
  }

  it('niciun rol nu primește pagina de start, lista tuturor comenzilor sau rădăcina', () => {
    for (const c of ROLES) {
      const links = headerLinks({ kind: 'role', claim: c })
      expect(links.start).toBeNull()
      expect(headerHrefs(links)).not.toContain('/')
      expect(headerHrefs(links)).not.toContain('/bilete')
    }
  })

  it('proprietarul păstrează startul, consola și lista comenzilor', () => {
    const owner: Access = { kind: 'owner' }
    expect(headerLinks(owner)).toEqual({ home: '/', start: '/start', console: '/control', account: '/bilete' })
  })

  it('cumpărătorul ajunge la biletul lui când are unul, altfel la pagina de client', () => {
    const buyer: Access = { kind: 'role', claim: ROLES[1] }
    expect(headerLinks(buyer, 'A5EEE0DCF938489B').account).toBe('/bilet/A5EEE0DCF938489B')
    expect(headerLinks(buyer).account).toBe('/demo/client')
    expect(headerLinks({ kind: 'role', claim: claim('artist', 'sera-voinic') }).account).toBeNull()
  })
})
