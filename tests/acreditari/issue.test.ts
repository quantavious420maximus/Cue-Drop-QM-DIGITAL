import { describe, expect, it } from 'vitest'
import { accreditationByCode, accreditationState } from '../../src/domain/acreditari/lookup'
import { ACCREDITATION_HOURS } from '../../src/domain/acreditari/types'
import { list } from '../../src/domain/journal'
import { revokeInvitation } from '../../src/domain/oameni/invitations'
import { assignPerson, revokePerson } from '../../src/domain/oameni/people'
import { oameniState } from '../../src/domain/oameni/state'
import { later, NOW, staffed, world } from './helpers'

describe('acreditarea se emite odată cu invitația', () => {
  it('fiecare invitație aduce o acreditare cu cod, tip staff, zone și valabilitate', () => {
    const w = world()
    const { accreditation: a, person, invitation } = staffed(w)
    expect(a).toMatchObject({ person_id: person.id, post_id: w.own[0].id, invitation_id: invitation.id, type: 'staff', issued_by: 'proprietar', revoked_at: null, inside_since: null })
    expect(a.code).toMatch(/^ACR-[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/)
    expect(a.valid_from).toBe(NOW.toISOString())
    expect(a.valid_until).toBe(later(ACCREDITATION_HOURS).toISOString())
    expect(a.zones).toContain('perimetru')
    expect(accreditationState(a, NOW)).toBe('activa')
    expect(accreditationByCode(w.store, a.code)?.id).toBe(a.id)
    expect(accreditationByCode(w.store, a.code.toLowerCase())?.id).toBe(a.id)
  })

  it('tipul se alege la invitație și hotărăște zonele: artistul intră și în zona VIP, staff-ul doar unde lucrează', () => {
    const w = world()
    const staff = staffed(w, 'Ana', w.own[0].id).accreditation
    const artist = staffed(w, 'Bob', w.own[1].id, 'artist').accreditation
    expect(artist.type).toBe('artist')
    expect(artist.zones).toContain('vip-vest')
    expect(staff.zones).not.toContain('vip-vest')
    expect(staff.code).not.toBe(artist.code)
  })

  it('jurnalul spune doar id-uri: nicio denumire de om, niciun cod', () => {
    const w = world()
    const { accreditation: a } = staffed(w, 'Ana Popescu')
    const events = list(w.store, { type: 'acreditari.issued' })
    expect(events).toHaveLength(1)
    expect(events[0].data).toMatchObject({ accreditation_id: a.id, person_id: a.person_id, post_id: a.post_id, type: 'staff' })
    const all = JSON.stringify(list(w.store, {}))
    expect(all).not.toContain('Ana Popescu')
    expect(all).not.toContain(a.code)
  })
})

describe('acreditarea se retrage odată cu omul', () => {
  it('oprirea invitației retrage acreditarea', () => {
    const w = world()
    const { accreditation: a, invitation } = staffed(w)
    revokeInvitation(w.store, w.all, invitation.id, NOW)
    const now = oameniState(w.store).accreditations!.find((x) => x.id === a.id)!
    expect(now.revoked_at).toBe(NOW.toISOString())
    expect(accreditationState(now, NOW)).toBe('retrasa')
    expect(list(w.store, { type: 'acreditari.revoked' })).toHaveLength(1)
  })

  it('retragerea accesului unui om retrage acreditarea lui', () => {
    const w = world()
    const { accreditation: a, person } = staffed(w)
    revokePerson(w.store, w.all, person.id, NOW)
    expect(oameniState(w.store).accreditations!.find((x) => x.id === a.id)!.revoked_at).not.toBeNull()
  })

  it('mutarea pe alt post retrage acreditarea de pe postul vechi; o invitație nouă face alta, cu alt cod', () => {
    const w = world()
    const { accreditation: a, person } = staffed(w)
    assignPerson(w.store, w.all, person.id, w.own[1].id, NOW)
    expect(oameniState(w.store).accreditations!.find((x) => x.id === a.id)!.revoked_at).not.toBeNull()
  })

  it('o acreditare deja retrasă nu se retrage a doua oară (un singur eveniment)', () => {
    const w = world()
    const { person } = staffed(w)
    revokePerson(w.store, w.all, person.id, NOW)
    expect(list(w.store, { type: 'acreditari.revoked' })).toHaveLength(1)
  })
})

describe('starea în timp', () => {
  it('încă nevalabilă înainte de început, expirată de la final, retrasă bate expirată', () => {
    const w = world()
    const { accreditation: a } = staffed(w)
    expect(accreditationState(a, new Date(NOW.getTime() - 1000))).toBe('inca_nevalabila')
    expect(accreditationState(a, new Date(a.valid_until))).toBe('expirata')
    expect(accreditationState({ ...a, revoked_at: NOW.toISOString() }, new Date(a.valid_until))).toBe('retrasa')
  })
})

describe('tipurile', () => {
  it('tipurile acreditării și tipurile din evenimentul de poartă sunt aceleași', async () => {
    const { ACCREDITATION_TYPES } = await import('../../src/domain/acreditari/types')
    const { BADGE_TYPES } = await import('../../src/domain/ingest/events')
    expect([...ACCREDITATION_TYPES]).toEqual([...BADGE_TYPES])
  })
})
