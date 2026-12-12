import { describe, expect, it } from 'vitest'
import { clientSub } from '../../src/domain/acces/token'
import { fanSub } from '../../src/domain/frontrow/actor'
import { bindClient, buyerEmailOf, createClientProfile, fanOfClient, maskEmail, memberActorOf, memberFanId } from '../../src/domain/frontrow/binding'
import { enterFan, findFanByCode } from '../../src/domain/frontrow/fans'
import { feedItems } from '../../src/domain/frontrow/feed'
import { board } from '../../src/domain/frontrow/leaderboard'
import { balanceOf } from '../../src/domain/frontrow/journal'
import { artistPanel, fanDashboard } from '../../src/domain/frontrow/queries'
import { readState, writeState } from '../../src/domain/frontrow/store'
import { freshStore } from '../../src/domain/reset'
import { codes, countingBytes, later, must, NOW, seed } from './helpers'

const MAIL = 'andrei.popa.1@example.test'
const OTHER = 'maria.ionescu.2@example.test'

/** An old-style fan: a name and a code, no account. */
async function oldFan(name = 'Vechiul') {
  const entered = must(await enterFan(seed(), name, countingBytes(3), NOW))
  return { state: entered.state, fan: entered.fan, code: entered.code }
}

describe('binding a profile to a client account', () => {
  it('ties a profile to an account and writes only the tie: the fan record, journal, posts and requests stay the same objects', async () => {
    const { state, fan } = await oldFan()
    const out = must(bindClient(state, fan.id, MAIL, NOW))
    expect(out.changed).toBe(true)
    expect(out.state.bindings).toEqual([...state.bindings, { fanId: fan.id, email: MAIL, at: NOW.toISOString() }])
    for (const k of ['fans', 'journal', 'submissions', 'requests', 'referrals', 'rewards', 'reactions'] as const) expect(out.state[k]).toBe(state[k])
    expect(fanOfClient(out.state, MAIL)?.id).toBe(fan.id)
    expect(fanOfClient(out.state, MAIL.toUpperCase())?.id).toBe(fan.id)
  })

  it('is idempotent: the same pair again changes nothing', async () => {
    const { state, fan } = await oldFan()
    const once = must(bindClient(state, fan.id, MAIL, NOW))
    const twice = must(bindClient(once.state, fan.id, ` ${MAIL.toUpperCase()} `, later(5)))
    expect(twice.changed).toBe(false)
    expect(twice.state).toBe(once.state)
  })

  it('is one to one: a profile has one account and an account has one profile', async () => {
    const a = await oldFan('Primul')
    const second = must(await enterFan(a.state, 'Al doilea', countingBytes(40), NOW))
    const bound = must(bindClient(second.state, a.fan.id, MAIL, NOW)).state
    expect(codes(bindClient(bound, a.fan.id, OTHER, NOW))).toEqual(['fan_bound'])
    expect(codes(bindClient(bound, second.fan.id, MAIL, NOW))).toEqual(['client_has_profile'])
    // the refusals wrote nothing
    expect(bound.bindings).toHaveLength(seed().bindings.length + 1)
  })

  it('refuses a missing profile, a session that is not a buyer, and a made-up address', async () => {
    const { state, fan } = await oldFan()
    expect(codes(bindClient(state, 'f-999', MAIL, NOW))).toEqual(['fan_missing'])
    for (const bad of ['', 'frontrow:f-1', 'not-an-address', '-']) expect(codes(bindClient(state, fan.id, bad, NOW)), bad).toEqual(['client_missing'])
  })

  it('both sides already have a profile with points: refused, nothing merged, nothing dropped, both keep their points and their tie', async () => {
    const { state, fan: old } = await oldFan('Vechi')
    // the account already has its own profile (made at the first step), and both profiles have points
    const mine = must(createClientProfile(state, MAIL, 'Nou', NOW))
    const withPoints = { ...mine.state, journal: [...mine.state.journal, { id: 'j-90', seq: 90, at: NOW.toISOString(), fanId: old.id, delta: 70, reason: 'adjustment' as const, ref: 'x1' }, { id: 'j-91', seq: 91, at: NOW.toISOString(), fanId: mine.fan.id, delta: 30, reason: 'adjustment' as const, ref: 'x2' }] }
    const refused = bindClient(withPoints, old.id, MAIL, later(1))
    expect(codes(refused)).toEqual(['client_has_profile'])
    expect(balanceOf(withPoints.journal, old.id)).toBe(70)
    expect(balanceOf(withPoints.journal, mine.fan.id)).toBe(30)
    expect(fanOfClient(withPoints, MAIL)?.id).toBe(mine.fan.id)
    expect(withPoints.bindings.some((b) => b.fanId === old.id)).toBe(false)
  })

  it('a demo fan tied by the seed can be reached by its account, and the old code path keeps working for a tied fan', async () => {
    const { state, fan, code } = await oldFan()
    const bound = must(bindClient(state, fan.id, MAIL, NOW)).state
    expect((await findFanByCode(bound, code))?.id).toBe(fan.id)
    expect(memberFanId(bound, { role: 'client', sub: fanSub(fan.id) })).toBe(fan.id)
    expect(memberFanId(bound, { role: 'client', sub: clientSub(MAIL) })).toBe(fan.id)
  })
})

describe('the first step of a buyer', () => {
  it('makes a profile that is already tied, has no entry code, and shows the chosen name', () => {
    const out = must(createClientProfile(seed(), MAIL, '  Andrei   P.  ', NOW))
    expect(out.changed).toBe(true)
    expect(out.fan.name).toBe('Andrei P.')
    expect(out.fan.codeHash).toBe('')
    expect(out.fan.demo).toBe(false)
    expect(fanOfClient(out.state, MAIL)?.id).toBe(out.fan.id)
  })

  it('is idempotent: a second visit with another name gives the same profile and writes nothing', () => {
    const first = must(createClientProfile(seed(), MAIL, 'Andrei', NOW))
    const again = must(createClientProfile(first.state, MAIL, 'Altcineva', later(3)))
    expect(again.changed).toBe(false)
    expect(again.state).toBe(first.state)
    expect(again.fan.name).toBe('Andrei')
  })

  it('refuses a bad name or a session that is not a buyer', () => {
    expect(codes(createClientProfile(seed(), MAIL, 'A', NOW))).toEqual(['name_invalid'])
    expect(codes(createClientProfile(seed(), MAIL, 'x'.repeat(41), NOW))).toEqual(['name_invalid'])
    expect(codes(createClientProfile(seed(), 'frontrow:f-2', 'Nume', NOW))).toEqual(['client_missing'])
  })

  it('a profile without a code cannot be entered with a code at all', async () => {
    const out = must(createClientProfile(seed(), MAIL, 'Andrei', NOW))
    expect(await findFanByCode(out.state, '')).toBeNull()
    expect(await findFanByCode(out.state, 'AAAA-AAAA-AAAA-AAAA')).toBeNull()
  })
})

describe('who is a fan', () => {
  const state = must(createClientProfile(seed(), MAIL, 'Andrei', NOW)).state
  it('a buyer with a profile is a member; a buyer without one, a staff, an artist or a post session is nobody', () => {
    expect(memberActorOf(state, { role: 'client', sub: clientSub(MAIL) })).toMatchObject({ role: 'membru' })
    expect(memberActorOf(state, { role: 'client', sub: clientSub(OTHER) })).toBeNull()
    expect(memberActorOf(state, { role: 'client', sub: '-' })).toBeNull()
    for (const role of ['organizator', 'artist', 'post', 'echipa'] as const) expect(memberActorOf(state, { role, sub: clientSub(MAIL) }), role).toBeNull()
    expect(memberActorOf(state, null)).toBeNull()
  })
  it('only an address counts as a buyer', () => {
    expect(buyerEmailOf({ role: 'client', sub: clientSub('  Andrei.Popa.1@Example.Test ') })).toBe(MAIL)
    expect(buyerEmailOf({ role: 'client', sub: fanSub('f-1') })).toBeNull()
    expect(buyerEmailOf({ role: 'artist', sub: clientSub(MAIL) })).toBeNull()
  })
  it('masks an address to its first letter and its domain', () => {
    expect(maskEmail('Andrei.Popa.1@example.test')).toBe('a***@example.test')
  })
})

describe('privacy: an address is in no view of fans', () => {
  it('feed, boards, the artist panel and the fan panel carry no e-mail address', () => {
    const base = must(createClientProfile(seed(), MAIL, 'Andrei', NOW)).state
    const state = readState(freshStore(NOW))
    const all = { ...state, bindings: [...state.bindings, ...base.bindings.filter((b) => b.email === MAIL)] }
    const seen = [
      feedItems(all, {}, 'f-1'),
      ...all.artists.map((a) => board(all, a.id, { kind: 'total' }, 'f-1')),
      ...all.artists.map((a) => artistPanel(all, a.id, NOW)),
      fanDashboard(all, 'f-1', NOW),
      all.fans,
    ]
    const address = /[\w.+-]+@[\w-]+\.\w+/
    for (const view of seen) {
      const text = JSON.stringify(view)
      expect(text).not.toMatch(address)
      for (const b of all.bindings) expect(text).not.toContain(b.email)
    }
  })
})

describe('the store and the reset', () => {
  it('keeps the ties in the collection, and the reset brings back the two of the seed and removes any other', async () => {
    const store = freshStore(NOW)
    const prev = readState(store)
    expect(prev.bindings.map((b) => `${b.fanId}:${b.email}`)).toEqual(['f-1:ioana.vasilescu@example.test', 'f-3:matei.dragan@example.test'])
    const entered = must(await enterFan(prev, 'Nou', countingBytes(9), NOW))
    const bound = must(bindClient(entered.state, entered.fan.id, MAIL, NOW))
    writeState(store, prev, bound.state)
    expect(readState(store).bindings).toHaveLength(3)
    expect(fanOfClient(readState(store), MAIL)?.name).toBe('Nou')
    const { resetDemoData } = await import('../../src/domain/reset')
    resetDemoData(store, NOW)
    expect(readState(store).bindings).toHaveLength(2)
    expect(fanOfClient(readState(store), MAIL)).toBeNull()
  })
})
