import { describe, expect, it } from 'vitest'
import { addPerson } from '../../src/domain/oameni/import'
import { assignPerson, holderOf, revokePerson, statusOf } from '../../src/domain/oameni/people'
import { inviteToPost } from '../../src/domain/oameni/invitations'
import { oameniState } from '../../src/domain/oameni/state'
import { terenState } from '../../src/domain/teren/state'
import { claimLive } from '../../src/domain/teren/links'
import { postSub } from '../../src/domain/acces/token'
import { list } from '../../src/domain/journal'
import { NOW, world } from './helpers'

const person = (w: ReturnType<typeof world>, name: string, post?: string, scope = w.all) => {
  const r = addPerson(w.store, scope, { name, email: `${name.toLowerCase().replace(/\W/g, '')}@x.ro`, post }, NOW)
  if (!r.ok) throw new Error(`${name}: ${r.errors[0].code}`)
  return r.value
}

describe('punerea unui om pe un post', () => {
  it('pe un post liber merge, iar starea trece din „fără post” în „pe post”', () => {
    const w = world()
    const p = person(w, 'Ana')
    expect(statusOf(oameniState(w.store), p, NOW)).toBe('fara_post')
    const r = assignPerson(w.store, w.all, p.id, w.own[0].id, NOW)
    expect(r.ok && r.value).toMatchObject({ from: null, person: { post_id: w.own[0].id, department_id: w.head.department_id } })
    const now = oameniState(w.store).people[0]
    expect(statusOf(oameniState(w.store), now, NOW)).toBe('pe_post')
    expect(holderOf(oameniState(w.store), w.own[0].id)?.id).toBe(p.id)
    expect(list(w.store, { type: 'oameni.person_assigned' })).toHaveLength(1)
  })

  it('titularul de demo al postului nu îl ocupă: nu e un om', () => {
    const w = world()
    expect(w.store.posts.get(w.own[0].id)?.holder).toBeTruthy()
    const p = person(w, 'Ana')
    expect(assignPerson(w.store, w.all, p.id, w.own[0].id, NOW).ok).toBe(true)
  })

  it('refuză un post ocupat, unul necunoscut și același post de două ori', () => {
    const w = world()
    const a = person(w, 'Ana', w.own[0].id)
    const b = person(w, 'Bob')
    expect(assignPerson(w.store, w.all, b.id, w.own[0].id, NOW)).toMatchObject({ ok: false, errors: [{ code: 'POST_TAKEN' }] })
    expect(assignPerson(w.store, w.all, b.id, 'nu-exista', NOW)).toMatchObject({ ok: false, errors: [{ code: 'POST_UNKNOWN' }] })
    expect(assignPerson(w.store, w.all, a.id, w.own[0].id, NOW)).toMatchObject({ ok: false, errors: [{ code: 'SAME_POST' }] })
    expect(assignPerson(w.store, w.all, 'om-9999', w.own[1].id, NOW)).toMatchObject({ ok: false, errors: [{ code: 'PERSON_NOT_FOUND' }] })
  })

  it('mutarea eliberează postul vechi, iar cineva îl poate lua pe loc', () => {
    const w = world()
    const a = person(w, 'Ana', w.own[0].id)
    const b = person(w, 'Bob')
    expect(assignPerson(w.store, w.all, a.id, w.own[1].id, NOW)).toMatchObject({ ok: true, value: { from: w.own[0].id } })
    expect(assignPerson(w.store, w.all, b.id, w.own[0].id, NOW).ok).toBe(true)
    expect(list(w.store, { type: 'oameni.person_moved' })).toHaveLength(1)
  })

  it('mutarea oprește invitațiile de pe postul vechi, inclusiv linkul de telefon', () => {
    const w = world()
    const a = person(w, 'Ana', w.own[0].id)
    const inv = inviteToPost(w.store, w.all, a.id, 24, NOW)
    if (!inv.ok) throw new Error('invitație')
    const claim = { role: 'post' as const, sub: postSub(w.own[0].id, inv.value.link.id) }
    expect(claimLive(w.store, claim, NOW)).toBe(true)
    assignPerson(w.store, w.all, a.id, w.own[1].id, NOW)
    expect(claimLive(w.store, claim, NOW)).toBe(false)
    expect(terenState(w.store).revoked).toContain(inv.value.link.id)
    const state = oameniState(w.store)
    expect(state.invitations[0]).toMatchObject({ revoke_reason: 'moved', revoked_by: 'proprietar' })
    expect(statusOf(state, state.people[0], NOW)).toBe('pe_post')
  })

  it('un șef de departament nu mută oameni în afara razei lui, nici oamenii altui departament', () => {
    const w = world()
    const mine = person(w, 'Ana', w.own[0].id)
    const theirs = person(w, 'Bob', w.other[0].id)
    expect(assignPerson(w.store, w.mine, mine.id, w.other[1].id, NOW)).toMatchObject({ ok: false, errors: [{ code: 'POST_OUT_OF_SCOPE' }] })
    expect(assignPerson(w.store, w.mine, theirs.id, w.own[1].id, NOW)).toMatchObject({ ok: false, errors: [{ code: 'PERSON_NOT_FOUND' }] })
    expect(assignPerson(w.store, w.mine, mine.id, w.own[1].id, NOW).ok).toBe(true)
    expect(oameniState(w.store).people.find((p) => p.id === theirs.id)?.post_id).toBe(w.other[0].id)
  })

  it('un om cu accesul retras nu mai primește post, iar postul lui se eliberează', () => {
    const w = world()
    const a = person(w, 'Ana', w.own[0].id)
    const r = revokePerson(w.store, w.all, a.id, NOW)
    expect(r.ok && r.value).toMatchObject({ post_id: null, revoked_by: 'proprietar' })
    expect(statusOf(oameniState(w.store), oameniState(w.store).people[0], NOW)).toBe('revocat')
    expect(assignPerson(w.store, w.all, a.id, w.own[1].id, NOW)).toMatchObject({ ok: false, errors: [{ code: 'PERSON_REVOKED' }] })
    expect(revokePerson(w.store, w.all, a.id, NOW)).toMatchObject({ ok: false, errors: [{ code: 'ALREADY_REVOKED' }] })
    expect(person(w, 'Bob', w.own[0].id).post_id).toBe(w.own[0].id)
  })

  it('retragerea oprește și invitația, iar un șef nu retrage accesul oamenilor altui departament', () => {
    const w = world()
    const a = person(w, 'Ana', w.own[0].id)
    const other = person(w, 'Bob', w.other[0].id)
    const inv = inviteToPost(w.store, w.all, a.id, 12, NOW)
    expect(inv.ok).toBe(true)
    expect(revokePerson(w.store, w.mine, other.id, NOW)).toMatchObject({ ok: false, errors: [{ code: 'PERSON_NOT_FOUND' }] })
    expect(revokePerson(w.store, w.mine, a.id, NOW).ok).toBe(true)
    expect(oameniState(w.store).invitations[0]).toMatchObject({ revoke_reason: 'person' })
  })

  it('jurnalul păstrează id-uri, nu nume sau adrese', () => {
    const w = world()
    const a = person(w, 'Ana Secretă', w.own[0].id)
    assignPerson(w.store, w.all, a.id, w.own[1].id, NOW)
    const text = JSON.stringify(w.store.journal.all())
    expect(text).not.toMatch(/Secret|anasecret/)
  })
})
