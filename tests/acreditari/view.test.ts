import { describe, expect, it } from 'vitest'
import { postSub } from '../../src/domain/acces/token'
import { accreditationPage } from '../../src/domain/acreditari/view'
import { dayKeyOf } from '../../src/domain/ingest/events'
import { MemorySink } from '../../src/domain/ingest/sink'
import { revokeInvitation } from '../../src/domain/oameni/invitations'
import { applyScan, validateAtGate } from '../../src/domain/porti/validare'
import { scanAtGate } from '../../src/domain/porti/scan'
import { staffStrip } from '../../src/domain/porti/staff'
import { euView } from '../../src/domain/teren/eu'
import { countedStore } from '../control/helpers'
import { at } from '../control/helpers'
import { addPerson } from '../../src/domain/oameni/import'
import { inviteToPost } from '../../src/domain/oameni/invitations'
import { peopleScope } from '../../src/domain/oameni/scope'
import { OWNER } from '../../src/domain/acces/access'
import { gateOf, NOW, staffed, world } from './helpers'

describe('pagina acreditării de pe telefon', () => {
  it('sesiunea intrată prin linkul invitației își vede acreditarea: nume, post, tip, zone, cod', () => {
    const w = world()
    const { invitation, accreditation: a } = staffed(w, 'Ana Real')
    const claim = { role: 'post', sub: postSub(w.own[0].id, invitation.link_id) } as const
    const page = accreditationPage(w.store, claim, NOW)
    expect(page).toMatchObject({ id: a.id, name: 'Ana Real', real: true, type: 'staff', state: 'activa', code: a.code, inside: false })
    expect(page?.zones.map((z) => z.id)).toContain('perimetru')
    expect(page?.post.title).toBe(w.own[0].title)
  })

  it('nu e a nimănui altcuiva: o sesiune fără link, sau cu un link care nu e al unei invitații, nu vede nicio acreditare', () => {
    const w = world()
    const { invitation } = staffed(w)
    expect(accreditationPage(w.store, { role: 'post', sub: postSub(w.own[0].id) }, NOW)).toBeNull()
    expect(accreditationPage(w.store, { role: 'post', sub: postSub(w.own[0].id, 'link-9999') }, NOW)).toBeNull()
    expect(accreditationPage(w.store, { role: 'client', sub: '-' }, NOW)).toBeNull()
    expect(accreditationPage(w.store, { role: 'post', sub: postSub(w.own[1].id, invitation.link_id) }, NOW)?.post.id).toBe(w.own[0].id)
  })

  it('după retragere arată starea „retrasă”, nu codul ca valid', () => {
    const w = world()
    const { invitation } = staffed(w)
    revokeInvitation(w.store, w.all, invitation.id, NOW)
    expect(accreditationPage(w.store, { role: 'post', sub: postSub(w.own[0].id, invitation.link_id) }, NOW)?.state).toBe('retrasa')
  })

  it('pagina postului (/eu) spune doar dacă are acreditare', () => {
    const w = world()
    expect(euView(w.store, w.own[0].id, NOW)?.has_accreditation).toBe(false)
    staffed(w, 'Ana', w.own[0].id)
    expect(euView(w.store, w.own[0].id, NOW)?.has_accreditation).toBe(true)
    expect(euView(w.store, w.own[1].id, NOW)?.has_accreditation).toBe(false)
  })
})

describe('citirea la poartă și vederile nu scriu la interogarea de 3 secunde', () => {
  it('validarea, pagina acreditării, pagina postului și fâșia de staff lasă magazia neatinsă', async () => {
    const c = countedStore()
    const scope = peopleScope(c.store, OWNER, NOW)!
    const post = [...c.store.posts.values()].find((p) => p.level === 'executie')!
    const person = addPerson(c.store, scope, { name: 'Ana', email: 'ana@x.ro', post: post.id }, NOW)
    if (!person.ok) throw new Error('om')
    const inv = inviteToPost(c.store, scope, person.value.id, 24, NOW)
    if (!inv.ok) throw new Error('invitație')
    c.reset()
    const gate = [...c.store.workPoints.values()].find((p) => p.kind === 'poarta')!.id
    const code = [...(c.store.oameni.get('state')?.accreditations ?? [])][0].code
    validateAtGate(c.store, { code, gate, zone: 'perimetru', dir: 'in' }, NOW)
    accreditationPage(c.store, { role: 'post', sub: postSub(post.id, inv.value.link.id) }, NOW)
    euView(c.store, post.id, NOW)
    await staffStrip(c.store, new MemorySink(), NOW)
    expect(c.changes()).toBe(0)
    applyScan(c.store, validateAtGate(c.store, { code, gate, zone: 'perimetru', dir: 'in' }, NOW), NOW)
    expect(c.changes()).toBeGreaterThan(0)
  })
})

describe('fâșia de staff din Event Control', () => {
  it('numără intrările și ieșirile de staff ale zilei, separat de public', async () => {
    const T = at(21, 0)
    const w = world()
    const sink = new MemorySink()
    const a = staffed(w, 'Ana', w.own[0].id, undefined, T).accreditation
    const b = staffed(w, 'Bob', w.own[1].id, undefined, T).accreditation
    expect(await staffStrip(w.store, sink, T)).toEqual({ entered: 0, left: 0, inside: 0, active: 2 })
    for (const x of [a, b]) await scanAtGate(w.store, sink, { code: x.code, gate: gateOf(w), zone: 'perimetru', dir: 'in' }, T)
    await scanAtGate(w.store, sink, { code: a.code, gate: gateOf(w), zone: 'perimetru', dir: 'out' }, new Date(T.getTime() + 60_000))
    expect(await staffStrip(w.store, sink, new Date(T.getTime() + 61_000))).toEqual({ entered: 2, left: 1, inside: 1, active: 2 })
    expect(dayKeyOf(T.getTime())).toBeTruthy()
  })

  it('o magazie care nu răspunde dă null, nu zerouri', async () => {
    const w = world()
    const sink = new MemorySink()
    sink.days = async () => {
      throw new Error('jos')
    }
    expect(await staffStrip(w.store, sink, NOW)).toBeNull()
  })
})
