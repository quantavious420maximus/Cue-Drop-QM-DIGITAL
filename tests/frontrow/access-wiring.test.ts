import { describe, expect, it } from 'vitest'
import { canView, OWNER, type Access } from '../../src/domain/acces/access'
import { decideOperation } from '../../src/domain/acces/operations'
import { roleAllowsPath } from '../../src/domain/acces/paths'
import { clientSub, signRoleSession, type RoleClaim } from '../../src/domain/acces/token'
import { fanSub } from '../../src/domain/frontrow/actor'
import { decideGate, type GateEnv } from '../../src/lib/gate'
import { fullStore } from '../integration/helpers'

const SECRET = 'un-secret-lung-de-cel-putin-16'
const PROD: GateEnv = { NODE_ENV: 'production', SCENA_PASSWORD: 'parola-de-proba', SCENA_SESSION_SECRET: SECRET }
const NOW = new Date('2026-12-01T10:00:00Z')
const SECONDS = Math.floor(NOW.getTime() / 1000)

const FAN: RoleClaim = { role: 'client', sub: fanSub('f-5') }
const BUYER: RoleClaim = { role: 'client', sub: clientSub('cumparator@example.test') }
const SERA: RoleClaim = { role: 'artist', sub: 'sera-voinic' }
const ORG: RoleClaim = { role: 'organizator', sub: '-' }
const TEAM: RoleClaim = { role: 'echipa', sub: '-' }

const MEMBER_PATHS = ['/frontrow', '/frontrow/intra', '/frontrow/misiuni', '/frontrow/misiuni/m-1', '/frontrow/eu']

describe('the three areas of Frontrow in the access lists of Scena', () => {
  it('the fan area is the client\'s (a fan is a client session), nobody else\'s', () => {
    for (const p of MEMBER_PATHS) {
      expect(roleAllowsPath(FAN, p), p).toBe(true)
      expect(roleAllowsPath(BUYER, p), p).toBe(true)
      for (const other of [SERA, ORG, TEAM]) expect(roleAllowsPath(other, p), `${other.role} ${p}`).toBe(false)
    }
    expect(roleAllowsPath(FAN, '/frontrowx')).toBe(false)
    expect(roleAllowsPath(FAN, '/frontrow/../consola')).toBe(false)
  })

  it('a fan session does not open the console, the staff phone page or the artists', () => {
    for (const p of ['/consola/frontrow', '/consola', '/eu', '/control', '/artist/sera-voinic/misiuni', '/qr']) expect(roleAllowsPath(FAN, p), p).toBe(false)
  })

  it('the organiser role opens the console page and may not open the fan area', () => {
    expect(roleAllowsPath(ORG, '/consola/frontrow')).toBe(true)
    expect(roleAllowsPath(ORG, '/artist/sera-voinic/misiuni')).toBe(false)
    expect(roleAllowsPath(ORG, '/frontrow')).toBe(false)
  })

  it('an artist session opens the missions of its own act and no other act', () => {
    expect(roleAllowsPath(SERA, '/artist/sera-voinic')).toBe(true)
    expect(roleAllowsPath(SERA, '/artist/sera-voinic/misiuni')).toBe(true)
    expect(roleAllowsPath(SERA, '/artist/matei-zorila/misiuni')).toBe(false)
    expect(roleAllowsPath(SERA, '/artist/sera-voinic-bis/misiuni')).toBe(false)
    expect(roleAllowsPath(SERA, '/consola/frontrow')).toBe(false)
    expect(roleAllowsPath(SERA, '/frontrow')).toBe(false)
  })

  it('the page rules: the console page is the organiser\'s and the owner\'s; the artist page of an act is its own artist\'s', () => {
    const store = fullStore()
    const as = (claim: RoleClaim): Access => ({ kind: 'role', claim })
    expect(canView(store, OWNER, { page: 'frontrow' }, NOW)).toBe(true)
    expect(canView(store, as(ORG), { page: 'frontrow' }, NOW)).toBe(true)
    for (const c of [FAN, BUYER, SERA, TEAM]) expect(canView(store, as(c), { page: 'frontrow' }, NOW), c.role).toBe(false)
    expect(canView(store, null, { page: 'frontrow' }, NOW)).toBe(false)
    expect(canView(store, as(SERA), { page: 'artist', act: 'sera-voinic' }, NOW)).toBe(true)
    expect(canView(store, as(SERA), { page: 'artist', act: 'matei-zorila' }, NOW)).toBe(false)
    expect(canView(store, as(FAN), { page: 'artist', act: 'sera-voinic' }, NOW)).toBe(false)
    expect(canView(store, as(ORG), { page: 'artist', act: 'matei-zorila' }, NOW)).toBe(true)
  })

  it('Frontrow has no GraphQL operation: the organiser and the owner pass as for every operation, the other roles are refused for any scena_frontrow name', () => {
    const query = '{ scena_frontrowMissions { id } }'
    const decide = (access: Access | null) => decideOperation(access, { query }, () => false).ok
    expect(decide(OWNER)).toBe(true)
    expect(decide({ kind: 'role', claim: ORG })).toBe(true)
    for (const c of [FAN, BUYER, SERA, TEAM]) expect(decide({ kind: 'role', claim: c }), c.role).toBe(false)
  })

  it('at the gate: a fan session passes on its own pages, a 403 on the others, and the organiser on the console page', async () => {
    const cookie = async (claim: RoleClaim) => signRoleSession(SECRET, claim, SECONDS + 3600)
    const gate = async (claim: RoleClaim, pathname: string) => (await decideGate({ pathname, cookie: undefined, roleCookie: await cookie(claim), env: PROD, now: NOW })).action
    expect(await gate(FAN, '/frontrow/eu')).toBe('allow')
    expect(await gate(FAN, '/consola/frontrow')).toBe('forbidden')
    expect(await gate(ORG, '/consola/frontrow')).toBe('allow')
    expect(await gate(SERA, '/artist/sera-voinic/misiuni')).toBe('allow')
    expect(await gate(SERA, '/artist/matei-zorila/misiuni')).toBe('forbidden')
    // without any session the visitor goes to the password page, as for every other page
    expect((await decideGate({ pathname: '/frontrow', cookie: undefined, env: PROD, now: NOW })).action).toBe('redirect')
  })
})
