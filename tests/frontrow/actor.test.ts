import { describe, expect, it } from 'vitest'
import { OWNER, type Access } from '../../src/domain/acces/access'
import { clientSub } from '../../src/domain/acces/token'
import { actorForAct, fanIdOf, fanSub, memberActor, organiserActor, proposerOf } from '../../src/domain/frontrow/actor'
import { signTries, verifyTries } from '../../src/domain/frontrow/tries'
import { seed } from './helpers'

const role = (r: 'client' | 'artist' | 'organizator' | 'echipa', sub = '-'): Access => ({ kind: 'role', claim: { role: r, sub } })
const sera = seed().artists[0]
const matei = seed().artists[1]

describe('the fan session beside the roles of Scena', () => {
  it('a fan is a client session whose subject names the fan, and nothing else is a fan', () => {
    expect(fanIdOf({ role: 'client', sub: fanSub('f-7') })).toBe('f-7')
    expect(memberActor({ role: 'client', sub: fanSub('f-7') })).toEqual({ role: 'membru', fanId: 'f-7' })
    // a buyer with a ticket, a session without a buyer, other roles, a made-up id
    expect(fanIdOf({ role: 'client', sub: clientSub('cumparator@example.test') })).toBeNull()
    expect(fanIdOf({ role: 'client', sub: '-' })).toBeNull()
    expect(fanIdOf({ role: 'artist', sub: fanSub('f-7') })).toBeNull()
    expect(fanIdOf({ role: 'client', sub: clientSub('frontrow:../etc') })).toBeNull()
    expect(fanIdOf({ role: 'client', sub: clientSub('frontrow:') })).toBeNull()
    expect(fanIdOf(null)).toBeNull()
    expect(memberActor(null)).toBeNull()
  })

  it('the subject of a fan never equals the e-mail of a buyer, so a fan owns no ticket', () => {
    const sub = fanSub('f-7')
    expect(sub).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(Buffer.from(sub, 'base64url').toString()).not.toContain('@')
  })

  it('the organiser is the role organizator or the owner; no other role is', () => {
    expect(organiserActor(OWNER)).toEqual({ role: 'organizator' })
    expect(organiserActor(role('organizator'))).toEqual({ role: 'organizator' })
    for (const r of ['client', 'artist', 'echipa'] as const) expect(organiserActor(role(r, 'x'))).toBeNull()
    expect(organiserActor(null)).toBeNull()
  })

  it('an artist session is that act and no other; the organiser and the owner look at any act', () => {
    expect(actorForAct(role('artist', sera.slug), sera)).toEqual({ role: 'artist', artistId: sera.id })
    expect(actorForAct(role('artist', sera.slug), matei)).toBeNull()
    expect(actorForAct(role('artist', '-'), sera)).toBeNull()
    expect(actorForAct(role('client', sera.slug), sera)).toBeNull()
    expect(actorForAct(OWNER, matei)).toEqual({ role: 'organizator' })
    expect(actorForAct(role('organizator'), sera)).toEqual({ role: 'organizator' })
    expect(actorForAct(OWNER, undefined)).toEqual({ role: 'organizator' })
    expect(actorForAct(null, sera)).toBeNull()
  })

  it('only the artist of the act may propose a mission', () => {
    expect(proposerOf(role('artist', matei.slug), matei).ok).toBe(true)
    expect(proposerOf(role('artist', matei.slug), sera).ok).toBe(false)
    expect(proposerOf(OWNER, sera).ok).toBe(false)
    expect(proposerOf(role('organizator'), sera).ok).toBe(false)
  })
})

describe('the signed count of failed entries', () => {
  const SECRET = 'a-secret-of-this-test-only'
  const NOW_S = 1_800_000_000
  it('returns what it signed, and a fresh window for anything else', async () => {
    const v = await signTries(SECRET, { start: 123, count: 3 }, NOW_S)
    expect(await verifyTries(SECRET, v, NOW_S)).toEqual({ start: 123, count: 3 })
    const fresh = { start: 0, count: 0 }
    expect(await verifyTries('other', v, NOW_S)).toEqual(fresh)
    expect(await verifyTries(SECRET, v.replace('.3.', '.0.'), NOW_S)).toEqual(fresh)
    expect(await verifyTries(SECRET, 'garbage', NOW_S)).toEqual(fresh)
    expect(await verifyTries(SECRET, undefined, NOW_S)).toEqual(fresh)
    expect(await verifyTries(SECRET, v, NOW_S + 3601)).toEqual(fresh)
  })
})
