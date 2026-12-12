import { describe, expect, it } from 'vitest'
import { departmentRequests, movesOf, requestState, REQUEST_STATES } from '../../src/domain/departament/requests'
import { headPostOf } from '../../src/domain/departament/access'
import { advanceHandoff, createHandoff } from '../../src/domain/mesaje/handoffs'
import { HANDOFF_STATUSES } from '../../src/domain/mesaje/types'
import { ALL_SCOPE, freshStore, NOW, postOf, scopeFor } from '../mesaje/helpers'

const DUE = '2026-11-27T18:00:00.000Z'

/** Crowd (dep-47) asks Security (dep-46) for people: the one request the tests move. */
function sent() {
  const s = freshStore()
  const crowd = postOf(s, '47')
  const security = postOf(s, '46')
  const plain = postOf(s, '46', 'executie')
  const h = createHandoff(s, scopeFor(s, crowd.id), { from_post_id: crowd.id, to_department_id: 'dep-46', subject: 'Zece oameni la poarta 2', detail: 'De la 18:00', due: DUE }, NOW)
  if (!h.ok) throw new Error('cerere')
  return { s, crowd, security, plain, id: h.value.id }
}

describe('cele patru stări ale unei cereri', () => {
  it('fiecare stare a predărilor are una dintre cele patru; acceptată acoperă și „în lucru”', () => {
    expect(HANDOFF_STATUSES.map(requestState)).toEqual(['trimisa', 'acceptata', 'acceptata', 'facuta', 'refuzata'])
    expect(new Set(HANDOFF_STATUSES.map(requestState))).toEqual(new Set(REQUEST_STATES))
  })
})

describe('cererea e o predare, nu o a doua căsuță', () => {
  it('trimiterea face o singură predare și un singur fir; cele două departamente o văd, în părțile lor', () => {
    const { s, id, crowd } = sent()
    expect([...s.handoffs.values()].filter((h) => h.id === id)).toHaveLength(1)
    const mine = departmentRequests(s, scopeFor(s, crowd.id), 'dep-47')
    const theirs = departmentRequests(s, scopeFor(s, postOf(s, '46').id), 'dep-46')
    expect(mine.sent.map((r) => r.id)).toContain(id)
    expect(mine.received.map((r) => r.id)).not.toContain(id)
    expect(theirs.received.map((r) => r.id)).toContain(id)
    expect(theirs.sent.map((r) => r.id)).not.toContain(id)
    const row = theirs.received.find((r) => r.id === id)!
    expect(row.thread_id).toBe(s.handoffs.get(id)!.thread_id)
    expect(row).toMatchObject({ state: 'trimisa', side: 'received', subject: 'Zece oameni la poarta 2' })
  })

  it('un departament care nu e al sesiunii nu își citește cererile', () => {
    const { s, security } = sent()
    expect(departmentRequests(s, scopeFor(s, security.id), 'dep-47')).toEqual({ received: [], sent: [] })
    expect(departmentRequests(s, null, 'dep-46')).toEqual({ received: [], sent: [] })
  })
})

describe('cine mută o cerere', () => {
  it('șeful departamentului primitor o acceptă, o duce la „făcută”, iar fiecare mutare intră în jurnal', () => {
    const { s, id, security } = sent()
    const before = s.journal.all().length
    const scope = scopeFor(s, security.id)
    expect(movesOf(s, scope, s.handoffs.get(id)!)).toEqual(['primeste', 'refuza'])
    expect(advanceHandoff(s, scope, id, 'primeste', security.id, NOW)).toMatchObject({ ok: true, value: { status: 'primita' } })
    expect(movesOf(s, scope, s.handoffs.get(id)!)).toEqual(['inchide', 'refuza'])
    expect(advanceHandoff(s, scope, id, 'inchide', security.id, NOW)).toMatchObject({ ok: true, value: { status: 'inchisa' } })
    expect(movesOf(s, scope, s.handoffs.get(id)!)).toEqual([])
    const entries = s.journal.all().slice(before).filter((e) => e.type === 'mesaje.handoff_status')
    expect(entries.map((e) => [e.data.from, e.data.to, e.actor])).toEqual([['trimisa', 'primita', security.id], ['primita', 'inchisa', security.id]])
  })

  it('refuzul cere un motiv, se vede la ambele părți și motivul intră în jurnal', () => {
    const { s, id, security, crowd } = sent()
    const scope = scopeFor(s, security.id)
    expect(advanceHandoff(s, scope, id, 'refuza', security.id, NOW)).toMatchObject({ ok: false, errors: [{ code: 'REASON_REQUIRED' }] })
    expect(advanceHandoff(s, scope, id, 'refuza', security.id, NOW, 'Toți oamenii sunt pe tură')).toMatchObject({ ok: true, value: { status: 'refuzata' } })
    const a = departmentRequests(s, scope, 'dep-46').received.find((r) => r.id === id)!
    const b = departmentRequests(s, scopeFor(s, crowd.id), 'dep-47').sent.find((r) => r.id === id)!
    for (const r of [a, b]) expect(r).toMatchObject({ state: 'refuzata', refuse_reason: 'Toți oamenii sunt pe tură', moves: [] })
    expect(s.journal.all().at(-1)).toMatchObject({ type: 'mesaje.handoff_status', data: { to: 'refuzata', reason: 'Toți oamenii sunt pe tură' } })
  })

  it('un post simplu al departamentului primitor vede cererea și nu o poate nici accepta, nici refuza, nici închide', () => {
    const { s, id, plain, security } = sent()
    const scope = scopeFor(s, plain.id)
    expect(departmentRequests(s, scope, 'dep-46').received.find((r) => r.id === id)).toMatchObject({ state: 'trimisa', moves: [], act_as: null, steps: [] })
    for (const step of ['primeste', 'refuza', 'inchide'] as const) expect(advanceHandoff(s, scope, id, step, plain.id, NOW, 'motiv')).toMatchObject({ ok: false, errors: [{ code: 'NOT_ENTITLED' }] })
    expect(s.handoffs.get(id)!.status).toBe('trimisa')
    // nici un post simplu nu poate acționa în numele șefului
    expect(advanceHandoff(s, scope, id, 'primeste', security.id, NOW)).toMatchObject({ ok: false })
  })

  it('șeful departamentului care a trimis, un șef de echipă și un alt departament nu o mută', () => {
    const { s, id, crowd } = sent()
    const lead = postOf(s, '46', 'sef_echipa')
    const medical = postOf(s, '45')
    for (const who of [crowd, lead, medical]) expect(advanceHandoff(s, scopeFor(s, who.id), id, 'primeste', who.id, NOW), who.id).toMatchObject({ ok: false })
    expect(movesOf(s, scopeFor(s, crowd.id), s.handoffs.get(id)!)).toEqual([])
  })

  it('organizatorul o mută în numele șefului departamentului primitor', () => {
    const { s, id, security } = sent()
    expect(movesOf(s, ALL_SCOPE, s.handoffs.get(id)!)).toEqual(['primeste', 'refuza'])
    expect(advanceHandoff(s, ALL_SCOPE, id, 'primeste', security.id, NOW)).toMatchObject({ ok: true, value: { status: 'primita' } })
    expect(departmentRequests(s, ALL_SCOPE, 'dep-46').received.find((r) => r.id === id)).toMatchObject({ state: 'acceptata', act_as: security.id })
  })

  it('ordinea se păstrează: din „făcută” sau „refuzată” nu se mai pleacă, din „trimisă” nu se închide direct', () => {
    const { s, id, security } = sent()
    const scope = scopeFor(s, security.id)
    expect(advanceHandoff(s, scope, id, 'inchide', security.id, NOW)).toMatchObject({ ok: false, errors: [{ code: 'STEP_ORDER' }] })
    advanceHandoff(s, scope, id, 'refuza', security.id, NOW, 'nu')
    for (const step of ['primeste', 'inchide', 'refuza'] as const) expect(advanceHandoff(s, scope, id, step, security.id, NOW, 'x')).toMatchObject({ ok: false, errors: [{ code: 'ALREADY_CLOSED' }] })
  })

  it('cererile deschise vin înaintea celor încheiate', () => {
    const { s, id, security, crowd } = sent()
    const second = createHandoff(s, scopeFor(s, crowd.id), { from_post_id: crowd.id, to_department_id: 'dep-46', subject: 'Altă cerere', due: '2026-11-27T10:00:00.000Z' }, NOW)
    if (!second.ok) throw new Error('a doua')
    advanceHandoff(s, scopeFor(s, security.id), second.value.id, 'refuza', security.id, NOW, 'nu')
    const rows = departmentRequests(s, scopeFor(s, security.id), 'dep-46').received.filter((r) => [id, second.value.id].includes(r.id))
    expect(rows.map((r) => r.id)).toEqual([id, second.value.id])
  })
})

describe('un departament fără post de șef', () => {
  /** Security loses its head post: the request to it has nobody who could answer it. */
  function headless() {
    const x = sent()
    x.s.posts.delete(x.security.id)
    const standIn = postOf(x.s, '46', 'sef_echipa')
    return { ...x, standIn }
  }

  it('organizatorul o acceptă, o închide sau o refuză, în numele celui mai înalt post rămas, și jurnalul spune că e un înlocuitor', () => {
    const { s, id, standIn } = headless()
    expect(headPostOf(s, 'dep-46')).toBeNull()
    expect(movesOf(s, ALL_SCOPE, s.handoffs.get(id)!)).toEqual(['primeste', 'refuza'])
    const row = departmentRequests(s, ALL_SCOPE, 'dep-46').received.find((r) => r.id === id)!
    expect(row).toMatchObject({ state: 'trimisa', moves: ['primeste', 'refuza'], act_as: standIn.id })
    expect(advanceHandoff(s, ALL_SCOPE, id, 'primeste', standIn.id, NOW)).toMatchObject({ ok: true, value: { status: 'primita' } })
    expect(movesOf(s, ALL_SCOPE, s.handoffs.get(id)!)).toEqual(['inchide', 'refuza'])
    expect(advanceHandoff(s, ALL_SCOPE, id, 'inchide', standIn.id, NOW)).toMatchObject({ ok: true, value: { status: 'inchisa' } })
    const last = s.journal.all().filter((e) => e.type === 'mesaje.handoff_status').at(-1)!
    expect(last.data).toMatchObject({ to: 'inchisa', stand_in: true })
    expect(s.handoffs.get(id)!.history.at(-1)).toMatchObject({ status: 'inchisa', by_post_id: standIn.id, stand_in: true })
  })

  it('refuzul are tot nevoie de motiv', () => {
    const { s, id, standIn } = headless()
    expect(advanceHandoff(s, ALL_SCOPE, id, 'refuza', standIn.id, NOW)).toMatchObject({ ok: false, errors: [{ code: 'REASON_REQUIRED' }] })
    expect(advanceHandoff(s, ALL_SCOPE, id, 'refuza', standIn.id, NOW, 'Nu avem pe cine trimite')).toMatchObject({ ok: true, value: { status: 'refuzata' } })
  })

  it('doar organizatorul și proprietarul: niciun post al departamentului nu devine destinatar, iar alt post nu poate fi numit înlocuitor', () => {
    const { s, id, standIn } = headless()
    const plain = postOf(s, '46', 'executie')
    for (const p of [standIn, plain]) {
      expect(movesOf(s, scopeFor(s, p.id), s.handoffs.get(id)!), p.id).toEqual([])
      expect(advanceHandoff(s, scopeFor(s, p.id), id, 'primeste', p.id, NOW), p.id).toMatchObject({ ok: false, errors: [{ code: 'NOT_ENTITLED' }] })
    }
    expect(advanceHandoff(s, ALL_SCOPE, id, 'primeste', plain.id, NOW)).toMatchObject({ ok: false, errors: [{ code: 'NOT_ENTITLED' }] })
    expect(s.handoffs.get(id)!.status).toBe('trimisa')
  })

  it('un departament cu șef nu se schimbă: organizatorul tot în numele șefului', () => {
    const { s, id, security } = sent()
    const row = departmentRequests(s, ALL_SCOPE, 'dep-46').received.find((r) => r.id === id)!
    expect(row.act_as).toBe(security.id)
    expect(s.journal.all().some((e) => e.data?.stand_in)).toBe(false)
  })
})
