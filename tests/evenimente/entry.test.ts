import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GET } from '../../src/app/intra/[token]/route'
import { linkEntryCode, qrEpoch } from '../../src/domain/acces/qr'
import { roleHome } from '../../src/domain/acces/paths'
import { chooseTemplate, createEvent } from '../../src/domain/evenimente/events'
import { eventLanding } from '../../src/domain/evenimente/landing'
import { eventStore } from '../../src/domain/evenimente/scoped'
import { addPerson } from '../../src/domain/oameni/import'
import { inviteToPost, revokeInvitation } from '../../src/domain/oameni/invitations'
import { statusOf } from '../../src/domain/oameni/people'
import { peopleScope } from '../../src/domain/oameni/scope'
import { oameniState } from '../../src/domain/oameni/state'
import { postSub } from '../../src/domain/acces/token'
import { departmentPath, landingOf } from '../../src/domain/departament/landing'
import { inviteeView } from '../../src/domain/evenimente/invitee'
import { roleAllowsPath } from '../../src/domain/acces/paths'
import { canView } from '../../src/domain/acces/access'
import { departmentHome } from '../../src/domain/departament/home'
import { scopeForAccess } from '../../src/domain/control/scope'
import { getTwinStore } from '../../src/twin/context'
import { DETAILS, ORGANIZER } from './helpers'

const SECRET = 'un-secret-lung-de-cel-putin-16'

beforeEach(() => {
  vi.stubEnv('NODE_ENV', 'production')
  vi.stubEnv('SCENA_PERSIST', '0') // production mode would open the file store of the dev server: this file works on a store in memory only
  vi.stubEnv('SCENA_PASSWORD', 'parola-de-proba')
  vi.stubEnv('SCENA_SESSION_SECRET', SECRET)
})
afterEach(() => vi.unstubAllEnvs())

const enter = (token: string) => GET(new Request(`https://scena.test/intra/${token}`), { params: Promise.resolve({ token }) } as never)

/** A prepared event with one person on a post of its own structure, an invitation for them and the signed token of its link. */
async function invited(hours = 24) {
  const real = getTwinStore()
  const now = new Date()
  for (const [k] of [...real.evenimente.entries()]) real.evenimente.delete(k)
  real.counters.delete('evenimente_seq')
  const made = createEvent(real, ORGANIZER, { ...DETAILS, starts_on: '2099-01-10', ends_on: '2099-01-11' }, now)
  if (!made.ok) throw new Error('eveniment')
  chooseTemplate(real, ORGANIZER, made.value.id, 'conferinta', now)
  const view = eventStore(real, made.value.id)!
  const scope = peopleScope(view, ORGANIZER, now)!
  const post = [...view.posts.values()].find((p) => p.level === 'executie')!
  const person = addPerson(view, scope, { name: 'Ana Test', email: 'ana@test.ro', post: post.id }, now)
  if (!person.ok) throw new Error('persoană')
  const inv = inviteToPost(view, scope, person.value.id, hours, now)
  if (!inv.ok) throw new Error('invitație')
  const code = await linkEntryCode(SECRET, qrEpoch(real), inv.value.link)
  const status = () => statusOf(oameniState(view), oameniState(view).people[0], new Date())
  return { real, view, scope, post, person: person.value, inv: inv.value, token: code.token, status, id: made.value.id }
}

describe('intrarea prin linkul unei invitații la un eveniment nou', () => {
  it('prima intrare duce la pagina evenimentului, face omul „activ” acolo și nu scrie nimic în demo', async () => {
    const x = await invited()
    const demoBefore = JSON.stringify(oameniState(x.real))
    expect(x.status()).toBe('invitat')
    const res = await enter(x.token)
    expect(res.status).toBe(303)
    expect(new URL(res.headers.get('location') as string).pathname).toBe(departmentPath(x.post.department_id as string))
    expect(res.headers.get('set-cookie')).toContain('scena_rol=')
    expect(x.status()).toBe('activ')
    expect(JSON.stringify(oameniState(x.real))).toBe(demoBefore)
    const first = oameniState(x.view).invitations[0].accepted_at
    expect((await enter(x.token)).status).toBe(303)
    expect(oameniState(x.view).invitations[0].accepted_at).toBe(first)
  })

  it('o invitație oprită nu deschide nimic', async () => {
    const x = await invited()
    revokeInvitation(x.view, x.scope, x.inv.invitation.id, new Date())
    const res = await enter(x.token)
    expect(res.status).toBe(403)
    expect(res.headers.get('set-cookie')).toBeNull()
    expect(x.status()).toBe('pe_post')
  })

  it('invitația unui eveniment șters nu mai deschide nimic', async () => {
    const x = await invited()
    x.real.evenimente.delete(x.id)
    expect((await enter(x.token)).status).toBe(403)
  })

  it('pagina celui care a intrat arată evenimentul și postul lui, și nimic din demo', async () => {
    const x = await invited()
    const claim = { role: 'post' as const, sub: postSub(x.post.id, x.inv.link.id) }
    const land = eventLanding(x.real, x.id, claim, new Date())
    expect(land).toMatchObject({ event: { id: x.id, name: DETAILS.name }, post: { id: x.post.id, title: x.post.title }, person: 'Ana Test' })
    expect(roleHome(claim)).toBe('/eu/eveniment')
    // the same session does not open the phone page of the demo event's post of the same id
    expect(eventLanding(x.real, 'ev9', claim, new Date())).toBeNull()
    revokeInvitation(x.view, x.scope, x.inv.invitation.id, new Date())
    expect(eventLanding(x.real, x.id, claim, new Date())).toBeNull()
  })

  it('o sesiune de eveniment nu deschide paginile evenimentului de demo', async () => {
    const x = await invited()
    const { canView } = await import('../../src/domain/acces/access')
    const access = { kind: 'role' as const, claim: { role: 'post' as const, sub: postSub(x.post.id, x.inv.link.id) } }
    for (const page of ['eu', 'control', 'oameni'] as const) expect(canView(x.real, access, { page }, new Date()), page).toBe(false)
  })
})

describe('cel invitat într-un eveniment nou ajunge în casa departamentului lui din acel eveniment', () => {
  it('aterizarea e casa departamentului postului, citită în structura evenimentului; telefonul rămâne la îndemână', async () => {
    const x = await invited()
    const claim = { role: 'post' as const, sub: postSub(x.post.id, x.inv.link.id) }
    expect(landingOf(x.real, claim)).toBe(departmentPath(x.post.department_id as string))
    expect(roleAllowsPath(claim, landingOf(x.real, claim))).toBe(true)
    expect(roleAllowsPath(claim, '/eu/eveniment')).toBe(true)
    // an event that is not there: the page for the phone, never a department of the demo event
    expect(landingOf(x.real, { role: 'post', sub: postSub(x.post.id, 'ev9-link-0001') })).toBe('/eu/eveniment')
  })

  it('sesiunea citește evenimentul ei din link, nu din cookie; organizatorul și proprietarul nu sunt invitați', async () => {
    const x = await invited()
    const access = { kind: 'role' as const, claim: { role: 'post' as const, sub: postSub(x.post.id, x.inv.link.id) } }
    const v = inviteeView(x.real, access)
    expect(v?.event.id).toBe(x.id)
    expect(v?.store.eventId).toBe(x.id)
    expect(inviteeView(x.real, ORGANIZER)).toBeNull()
    expect(inviteeView(x.real, { kind: 'owner' })).toBeNull()
    expect(inviteeView(x.real, { kind: 'role', claim: { role: 'post', sub: postSub(x.post.id) } })).toBeNull()
    expect(inviteeView(x.real, { kind: 'role', claim: { role: 'post', sub: postSub(x.post.id, 'ev9-link-0001') } })).toBeNull()
  })

  it('în structura evenimentului deschide doar departamentul lui și vede oamenii acestuia, în modul „eveniment”', async () => {
    const x = await invited()
    const access = { kind: 'role' as const, claim: { role: 'post' as const, sub: postSub(x.post.id, x.inv.link.id) } }
    const { store } = inviteeView(x.real, access)!
    const dep = x.post.department_id as string
    const other = [...store.departments.values()].find((d) => d.id !== dep && d.enabled)!
    const now = new Date()
    expect(canView(store, access, { page: 'departament', id: dep }, now)).toBe(true)
    expect(canView(store, access, { page: 'departament', id: other.id }, now)).toBe(false)
    const home = departmentHome(store, scopeForAccess(store, access, now), dep, now)
    expect(home.ok && home.value.mode).toBe('event')
    expect(home.ok && home.value.people.lines.find((l) => l.post_id === x.post.id)?.holder).toBe('Ana Test')
    // the same session on the demo event's store sees nothing: its link is not on that event's list
    expect(canView(x.real, access, { page: 'departament', id: dep }, now)).toBe(false)
  })
})
