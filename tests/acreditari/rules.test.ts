import { describe, expect, it } from 'vitest'
import { OWNER } from '../../src/domain/acces/access'
import { eventStore } from '../../src/domain/evenimente/scoped'
import { issueMissingAccreditations } from '../../src/domain/acreditari/backfill'
import { accreditationsOf } from '../../src/domain/acreditari/lookup'
import { defaultRule, resetRule, ruleFor, ruleRows, setRule } from '../../src/domain/acreditari/rules'
import { ACCREDITATION_HOURS } from '../../src/domain/acreditari/types'
import { list } from '../../src/domain/journal'
import { addPerson } from '../../src/domain/oameni/import'
import { inviteToPost } from '../../src/domain/oameni/invitations'
import { oameniState, patchOameni } from '../../src/domain/oameni/state'
import { withEvent, scopeOf as eventScope } from '../evenimente/helpers'
import { later, NOW, ORGANIZER, postAccess, staffed, world } from './helpers'

describe('regulile acreditărilor: implicit sunt cele de demo, apoi ale organizatorului', () => {
  it('fără nicio setare, regula fiecărui tip e cea implicită de demo, marcată ca atare', () => {
    const w = world()
    const rows = ruleRows(w.store)
    expect(rows.map((r) => r.type)).toEqual(['staff', 'artist', 'partener', 'presa'])
    expect(rows.every((r) => r.implicit)).toBe(true)
    expect(ruleFor(w.store, 'staff')).toEqual({ zones: ['perimetru'], own_zone: true, hours: ACCREDITATION_HOURS })
    expect(ruleFor(w.store, 'artist')).toEqual({ zones: ['perimetru', 'vip-vest'], own_zone: true, hours: ACCREDITATION_HOURS })
    expect(defaultRule('presa')).toEqual({ zones: ['perimetru'], own_zone: true, hours: 72 })
  })

  it('o regulă nouă se aplică acreditărilor emise după ea: zonele și orele; cele vechi rămân cum erau', () => {
    const w = world()
    const before = staffed(w, 'Ana', w.own[0].id, 'artist').accreditation
    expect(before.zones).toContain('vip-vest')
    expect(setRule(w.store, ORGANIZER, 'artist', { zones: ['perimetru'], own_zone: false, hours: 24 }, NOW)).toMatchObject({ ok: true, value: { changed: true } })
    const after = staffed(w, 'Bob', w.own[1].id, 'artist').accreditation
    expect(after.zones).toEqual(['perimetru'])
    expect(after.valid_until).toBe(later(24).toISOString())
    expect(accreditationsOf(oameniState(w.store)).find((a) => a.id === before.id)).toMatchObject({ zones: before.zones, valid_until: before.valid_until })
    expect(ruleRows(w.store).find((r) => r.type === 'artist')).toMatchObject({ implicit: false, rule: { hours: 24 } })
    expect(ruleRows(w.store).find((r) => r.type === 'staff')!.implicit).toBe(true)
  })

  it('zona locului de muncă se adaugă singură cât timp regula o cere', () => {
    const w = world()
    const own = defaultRule('staff').own_zone
    expect(own).toBe(true)
    const withOwn = staffed(w, 'Ana', w.own[0].id).accreditation.zones
    setRule(w.store, ORGANIZER, 'staff', { zones: ['perimetru'], own_zone: false, hours: 72 }, NOW)
    const without = staffed(w, 'Bob', w.own[1].id).accreditation.zones
    expect(without).toEqual(['perimetru'])
    expect(withOwn.length).toBeGreaterThanOrEqual(without.length)
  })

  it('schimbarea intră în jurnal, cu cine a făcut-o; aceeași valoare scrisă din nou nu schimbă și nu scrie nimic', () => {
    const w = world()
    expect(setRule(w.store, OWNER, 'presa', { zones: ['perimetru', 'vip-vest'], own_zone: true, hours: 48 }, NOW)).toMatchObject({ ok: true, value: { changed: true } })
    const entries = list(w.store, { type: 'acreditari.rules_changed' })
    expect(entries).toHaveLength(1)
    expect(entries[0].data).toMatchObject({ type: 'presa', hours: 48, zones: ['perimetru', 'vip-vest'], own_zone: true, by: 'proprietar' })
    expect(setRule(w.store, OWNER, 'presa', { zones: ['vip-vest', 'perimetru'], own_zone: true, hours: 48 }, NOW)).toMatchObject({ ok: true, value: { changed: false } })
    expect(list(w.store, { type: 'acreditari.rules_changed' })).toHaveLength(1)
  })

  it('revenirea la valorile implicite se jurnalizează o dată; fără setare proprie nu face nimic', () => {
    const w = world()
    expect(resetRule(w.store, ORGANIZER, 'staff', NOW)).toMatchObject({ ok: true, value: { changed: false } })
    setRule(w.store, ORGANIZER, 'staff', { zones: ['perimetru'], own_zone: true, hours: 12 }, NOW)
    expect(resetRule(w.store, ORGANIZER, 'staff', NOW)).toMatchObject({ ok: true, value: { changed: true } })
    expect(ruleFor(w.store, 'staff').hours).toBe(72)
    expect(ruleRows(w.store).find((r) => r.type === 'staff')!.implicit).toBe(true)
    expect(list(w.store, { type: 'acreditari.rules_changed' })).toHaveLength(2)
  })

  it('refuzuri: ore în afara 1–720, zone care nu există sau nicio zonă, tip necunoscut, un post sau nimeni', () => {
    const w = world()
    const ok = { zones: ['perimetru'], own_zone: true, hours: 24 }
    expect(setRule(w.store, ORGANIZER, 'staff', { ...ok, hours: 0 }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'BAD_HOURS' }] })
    expect(setRule(w.store, ORGANIZER, 'staff', { ...ok, hours: 721 }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'BAD_HOURS' }] })
    expect(setRule(w.store, ORGANIZER, 'staff', { ...ok, hours: 1.5 }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'BAD_HOURS' }] })
    expect(setRule(w.store, ORGANIZER, 'staff', { ...ok, zones: ['zona-inventata'] }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'BAD_ZONE' }] })
    expect(setRule(w.store, ORGANIZER, 'staff', { ...ok, zones: [] }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'NO_ZONES' }] })
    expect(setRule(w.store, ORGANIZER, 'nu-exista' as never, ok, NOW)).toMatchObject({ ok: false, errors: [{ code: 'BAD_TYPE' }] })
    expect(setRule(w.store, postAccess(w.head.id), 'staff', ok, NOW)).toMatchObject({ ok: false, errors: [{ code: 'NOT_ALLOWED' }] })
    expect(setRule(w.store, null, 'staff', ok, NOW)).toMatchObject({ ok: false, errors: [{ code: 'NOT_ALLOWED' }] })
    expect(list(w.store, { type: 'acreditari.rules_changed' })).toHaveLength(0)
  })

  it('regulile unui eveniment pregătit sunt ale lui: nu ating demoul', () => {
    const { real, view } = withEvent('conferinta')
    expect(setRule(view, ORGANIZER, 'staff', { zones: ['perimetru'], own_zone: false, hours: 6 }, NOW)).toMatchObject({ ok: true })
    expect(ruleFor(view, 'staff').hours).toBe(6)
    expect(ruleFor(real, 'staff').hours).toBe(72)
    expect(eventStore(real, view.eventId as string)).not.toBeNull()
  })
})

describe('oameni invitați înainte să existe acreditările: „Emite acreditările lipsă”', () => {
  /** A person invited the way it was done before accreditations existed: the invitation stands, the badge was never made. */
  function legacy(w: ReturnType<typeof world>, name: string, post: string) {
    const person = addPerson(w.store, w.all, { name, email: `${name.toLowerCase()}@x.ro`, post }, NOW)
    if (!person.ok) throw new Error('om')
    const inv = inviteToPost(w.store, w.all, person.value.id, 24, NOW)
    if (!inv.ok) throw new Error('inv')
    const state = oameniState(w.store)
    patchOameni(w.store, { accreditations: accreditationsOf(state).filter((a) => a.invitation_id !== inv.value.invitation.id) })
    return { person: person.value, invitation: inv.value.invitation }
  }

  it('emite câte una pentru fiecare invitație fără acreditare, o singură dată, cu jurnal', () => {
    const w = world()
    const a = legacy(w, 'Ana', w.own[0].id)
    const b = legacy(w, 'Bob', w.own[1].id)
    staffed(w, 'Cleo', w.own[2].id)
    expect(accreditationsOf(oameniState(w.store))).toHaveLength(1)
    const out = issueMissingAccreditations(w.store, w.all, NOW)
    expect(out).toMatchObject({ ok: true, value: { issued: 2, skipped: 0 } })
    const all = accreditationsOf(oameniState(w.store))
    expect(all).toHaveLength(3)
    expect(all.filter((x) => [a.invitation.id, b.invitation.id].includes(x.invitation_id))).toHaveLength(2)
    expect(list(w.store, { type: 'acreditari.issued' })).toHaveLength(5) // 3 invitations made badges once each + 2 issued now
    expect(list(w.store, { type: 'acreditari.backfilled' })).toHaveLength(1)
    // idempotent: a second run finds nothing and writes nothing
    const n = list(w.store, {}).length
    expect(issueMissingAccreditations(w.store, w.all, NOW)).toMatchObject({ ok: true, value: { issued: 0 } })
    expect(list(w.store, {}).length).toBe(n)
    expect(accreditationsOf(oameniState(w.store))).toHaveLength(3)
  })

  it('urmează regula tipului „staff” de acum; nu face acreditări pentru invitații oprite, persoane scoase sau fără invitație', () => {
    const w = world()
    setRule(w.store, ORGANIZER, 'staff', { zones: ['perimetru'], own_zone: false, hours: 10 }, NOW)
    const a = legacy(w, 'Ana', w.own[0].id)
    const stopped = legacy(w, 'Bob', w.own[1].id)
    const state = oameniState(w.store)
    patchOameni(w.store, { invitations: state.invitations.map((i) => (i.id === stopped.invitation.id ? { ...i, revoked_at: NOW.toISOString(), revoked_by: 'x', revoke_reason: 'manual' as const } : i)) })
    addPerson(w.store, w.all, { name: 'Dan', email: 'dan@x.ro', post: w.own[2].id }, NOW) // on a post, never invited
    expect(issueMissingAccreditations(w.store, w.all, NOW)).toMatchObject({ ok: true, value: { issued: 1 } })
    const made = accreditationsOf(oameniState(w.store)).find((x) => x.invitation_id === a.invitation.id)!
    expect(made).toMatchObject({ type: 'staff', zones: ['perimetru'], issued_by: 'proprietar' })
    expect(made.valid_until).toBe(later(10).toISOString())
  })

  it('doar organizatorul și proprietarul; un șef de departament sau nimeni nu poate', () => {
    const w = world()
    legacy(w, 'Ana', w.own[0].id)
    expect(issueMissingAccreditations(w.store, w.mine, NOW)).toMatchObject({ ok: false, errors: [{ code: 'NOT_ALLOWED' }] })
    expect(issueMissingAccreditations(w.store, null, NOW)).toMatchObject({ ok: false, errors: [{ code: 'NOT_ALLOWED' }] })
    expect(accreditationsOf(oameniState(w.store))).toHaveLength(0)
  })

  it('merge și pe un eveniment pregătit, în datele lui', () => {
    const { view, real } = withEvent('conferinta')
    const scope = eventScope(view)
    const post = [...view.posts.values()].find((p) => p.level === 'executie')!
    const person = addPerson(view, scope, { name: 'Ana', email: 'ana@x.ro', post: post.id }, NOW)
    if (!person.ok) throw new Error('om')
    const inv = inviteToPost(view, scope, person.value.id, 24, NOW)
    if (!inv.ok) throw new Error('inv')
    patchOameni(view, { accreditations: [] })
    expect(issueMissingAccreditations(view, scope, NOW)).toMatchObject({ ok: true, value: { issued: 1 } })
    expect(accreditationsOf(oameniState(view))).toHaveLength(1)
    expect(accreditationsOf(oameniState(real))).toHaveLength(0)
  })
})
