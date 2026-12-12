import { describe, expect, it } from 'vitest'
import { addPerson } from '../../src/domain/oameni/import'
import { acceptInvitation, invitationByLink, invitationRows, invitationState, inviteToPost, issuerOf, revokeInvitation, LINK_ROOM } from '../../src/domain/oameni/invitations'
import { assignPerson, statusOf } from '../../src/domain/oameni/people'
import { oameniState } from '../../src/domain/oameni/state'
import { postSub } from '../../src/domain/acces/token'
import { claimLive, issueLink } from '../../src/domain/teren/links'
import { list } from '../../src/domain/journal'
import { NOW, world } from './helpers'

const HOUR = 3_600_000
const later = (h: number) => new Date(NOW.getTime() + h * HOUR)
const status = (w: ReturnType<typeof world>, id: string, at = NOW) => {
  const s = oameniState(w.store)
  return statusOf(s, s.people.find((p) => p.id === id)!, at)
}
const make = (w: ReturnType<typeof world>, name: string, post?: string, scope = w.all) => {
  const r = addPerson(w.store, scope, { name, email: `${name.toLowerCase()}@x.ro`, post }, NOW)
  if (!r.ok) throw new Error(r.errors[0].code)
  return r.value
}

describe('invitația: un link semnat spre postul unui om', () => {
  it('se face din linkurile de telefon ale postului, cu expirare, și starea devine „invitat”', () => {
    const w = world()
    const a = make(w, 'Ana', w.own[0].id)
    expect(status(w, a.id)).toBe('pe_post')
    const r = inviteToPost(w.store, w.all, a.id, 24, NOW)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    const { invitation, link } = r.value
    expect(link).toMatchObject({ post_id: w.own[0].id, expires_at: later(24).toISOString(), issued_by: 'proprietar' })
    expect(invitation).toMatchObject({ person_id: a.id, post_id: w.own[0].id, link_id: link.id, issued_by: 'proprietar', accepted_at: null })
    expect(invitationState(invitation, NOW)).toBe('trimisa')
    expect(status(w, a.id)).toBe('invitat')
    expect(invitationByLink(w.store, link.id)?.id).toBe(invitation.id)
    expect(claimLive(w.store, { role: 'post', sub: postSub(w.own[0].id, link.id) }, NOW)).toBe(true)
  })

  it('refuză: fără post, cu acces retras, expirare nepermisă, a doua invitație cât prima e în curs', () => {
    const w = world()
    const free = make(w, 'Ana')
    expect(inviteToPost(w.store, w.all, free.id, 24, NOW)).toMatchObject({ ok: false, errors: [{ code: 'NO_POST' }] })
    const b = make(w, 'Bob', w.own[0].id)
    for (const h of [0, 0.5, 49, NaN]) expect(inviteToPost(w.store, w.all, b.id, h, NOW)).toMatchObject({ ok: false, errors: [{ code: 'BAD_EXPIRY' }] })
    expect(inviteToPost(w.store, w.all, b.id, 48, NOW).ok).toBe(true)
    expect(inviteToPost(w.store, w.all, b.id, 24, NOW)).toMatchObject({ ok: false, errors: [{ code: 'ALREADY_INVITED' }] })
    expect(inviteToPost(w.store, w.all, 'om-9999', 24, NOW)).toMatchObject({ ok: false, errors: [{ code: 'PERSON_NOT_FOUND' }] })
  })

  it('prima intrare prin link îl face „activ”; a doua nu schimbă nimic', () => {
    const w = world()
    const a = make(w, 'Ana', w.own[0].id)
    const inv = inviteToPost(w.store, w.all, a.id, 24, NOW)
    if (!inv.ok) throw new Error('invitație')
    const at = later(2)
    expect(acceptInvitation(w.store, inv.value.link.id, at)?.id).toBe(a.id)
    expect(status(w, a.id, at)).toBe('activ')
    expect(acceptInvitation(w.store, inv.value.link.id, later(3))).toBeNull()
    expect(oameniState(w.store).invitations[0].accepted_at).toBe(at.toISOString())
    expect(list(w.store, { type: 'oameni.invitation_accepted' })).toHaveLength(1)
    expect(invitationState(oameniState(w.store).invitations[0], later(30))).toBe('acceptata')
    expect(status(w, a.id, later(30))).toBe('activ')
    expect(inviteToPost(w.store, w.all, a.id, 24, at)).toMatchObject({ ok: false, errors: [{ code: 'ALREADY_ACTIVE' }] })
  })

  it('un link expirat sau oprit nu activează pe nimeni, iar un link care nu e al unei invitații nu face nimic', () => {
    const w = world()
    const a = make(w, 'Ana', w.own[0].id)
    const inv = inviteToPost(w.store, w.all, a.id, 1, NOW)
    if (!inv.ok) throw new Error('invitație')
    expect(acceptInvitation(w.store, inv.value.link.id, later(2))).toBeNull()
    expect(status(w, a.id, later(2))).toBe('pe_post')
    expect(invitationState(oameniState(w.store).invitations[0], later(2))).toBe('expirata')
    const b = make(w, 'Bob', w.own[1].id)
    const inv2 = inviteToPost(w.store, w.all, b.id, 24, NOW)
    if (!inv2.ok) throw new Error('invitație')
    revokeInvitation(w.store, w.all, inv2.value.invitation.id, NOW)
    expect(acceptInvitation(w.store, inv2.value.link.id, later(1))).toBeNull()
    const plain = issueLink(w.store, w.own[2].id, 'organizator', later(5), NOW)
    expect(plain.ok && acceptInvitation(w.store, plain.value.link.id, later(1))).toBeNull()
    expect(acceptInvitation(w.store, 'link-inexistent', NOW)).toBeNull()
  })

  it('după expirare se poate face o invitație nouă', () => {
    const w = world()
    const a = make(w, 'Ana', w.own[0].id)
    inviteToPost(w.store, w.all, a.id, 1, NOW)
    expect(inviteToPost(w.store, w.all, a.id, 24, later(2)).ok).toBe(true)
    expect(oameniState(w.store).invitations).toHaveLength(2)
  })

  it('revocarea oprește linkul, iar omul rămâne pe post, fără invitație', () => {
    const w = world()
    const a = make(w, 'Ana', w.own[0].id)
    const inv = inviteToPost(w.store, w.all, a.id, 24, NOW)
    if (!inv.ok) throw new Error('invitație')
    const r = revokeInvitation(w.store, w.all, inv.value.invitation.id, later(1))
    expect(r.ok && r.value).toMatchObject({ revoke_reason: 'manual', revoked_by: 'proprietar' })
    expect(claimLive(w.store, { role: 'post', sub: postSub(w.own[0].id, inv.value.link.id) }, later(1))).toBe(false)
    expect(status(w, a.id, later(1))).toBe('pe_post')
    expect(invitationState(oameniState(w.store).invitations[0], later(1))).toBe('revocata')
    expect(revokeInvitation(w.store, w.all, inv.value.invitation.id, later(2))).toMatchObject({ ok: false, errors: [{ code: 'INVITATION_REVOKED' }] })
    expect(revokeInvitation(w.store, w.all, 'inv-9999', later(2))).toMatchObject({ ok: false, errors: [{ code: 'INVITATION_NOT_FOUND' }] })
  })

  it('revocarea unui om activ îi retrage accesul: sesiunea prin link se oprește', () => {
    const w = world()
    const a = make(w, 'Ana', w.own[0].id)
    const inv = inviteToPost(w.store, w.all, a.id, 24, NOW)
    if (!inv.ok) throw new Error('invitație')
    acceptInvitation(w.store, inv.value.link.id, later(1))
    expect(claimLive(w.store, { role: 'post', sub: postSub(w.own[0].id, inv.value.link.id) }, later(2))).toBe(true)
    revokeInvitation(w.store, w.all, inv.value.invitation.id, later(2))
    expect(claimLive(w.store, { role: 'post', sub: postSub(w.own[0].id, inv.value.link.id) }, later(2))).toBe(false)
    expect(status(w, a.id, later(2))).toBe('pe_post')
  })

  it('istoricul spune cine pe cine a invitat, după raza celui care citește', () => {
    const w = world()
    const mine = make(w, 'Ana', w.own[0].id)
    const theirs = make(w, 'Bob', w.other[0].id)
    inviteToPost(w.store, w.all, mine.id, 24, NOW)
    inviteToPost(w.store, w.mine, mine.id, 24, later(30))
    inviteToPost(w.store, w.all, theirs.id, 24, NOW)
    const everything = invitationRows(w.store, w.all, later(1))
    expect(everything.map((r) => [r.person, r.issuer.kind])).toEqual([['Ana', 'post'], ['Bob', 'proprietar'], ['Ana', 'proprietar']])
    expect(everything).toHaveLength(3)
    const own = invitationRows(w.store, w.mine, later(31))
    expect(own.map((r) => r.person)).toEqual(['Ana', 'Ana'])
    expect(own[0].issuer).toEqual({ kind: 'post', title: w.head.title, holder: w.head.holder })
    expect(own[1].issuer).toEqual({ kind: 'proprietar' })
    expect(own.map((r) => r.state)).toEqual(['trimisa', 'expirata'])
    expect(issuerOf(w.store, 'organizator')).toEqual({ kind: 'organizator' })
    expect(issuerOf(w.store, 'post:nu-exista')).toEqual({ kind: 'necunoscut' })
  })

  it('un șef invită doar oamenii departamentului lui', () => {
    const w = world()
    const theirs = make(w, 'Bob', w.other[0].id)
    expect(inviteToPost(w.store, w.mine, theirs.id, 24, NOW)).toMatchObject({ ok: false, errors: [{ code: 'PERSON_NOT_FOUND' }] })
    const mine = make(w, 'Ana', w.own[0].id)
    expect(inviteToPost(w.store, w.mine, mine.id, 24, NOW)).toMatchObject({ ok: true, value: { invitation: { issued_by: `post:${w.head.id}` } } })
    expect(revokeInvitation(w.store, w.mine, oameniState(w.store).invitations[0].id, NOW).ok).toBe(true)
    inviteToPost(w.store, w.all, theirs.id, 24, NOW)
    const theirInv = oameniState(w.store).invitations.find((i) => i.person_id === theirs.id)!
    expect(revokeInvitation(w.store, w.mine, theirInv.id, NOW)).toMatchObject({ ok: false, errors: [{ code: 'INVITATION_NOT_FOUND' }] })
  })

  it('refuză când lista de linkuri active e plină, ca să nu piardă pe nimeni în tăcere', () => {
    const w = world()
    for (let i = 0; i < LINK_ROOM; i++) issueLink(w.store, w.other[i % w.other.length].id, 'organizator', later(5), NOW)
    const a = make(w, 'Ana', w.own[0].id)
    expect(inviteToPost(w.store, w.all, a.id, 24, NOW)).toMatchObject({ ok: false, errors: [{ code: 'TOO_MANY_LINKS' }] })
  })

  it('mutarea unui om invitat nu lasă invitația veche în picioare', () => {
    const w = world()
    const a = make(w, 'Ana', w.own[0].id)
    inviteToPost(w.store, w.all, a.id, 24, NOW)
    assignPerson(w.store, w.all, a.id, w.own[1].id, NOW)
    expect(status(w, a.id)).toBe('pe_post')
    expect(inviteToPost(w.store, w.all, a.id, 24, NOW)).toMatchObject({ ok: true, value: { invitation: { post_id: w.own[1].id } } })
  })
})
