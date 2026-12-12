import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GET } from '../../src/app/intra/[token]/route'
import { linkEntryCode, qrEpoch } from '../../src/domain/acces/qr'
import { addPerson } from '../../src/domain/oameni/import'
import { inviteToPost, revokeInvitation } from '../../src/domain/oameni/invitations'
import { statusOf } from '../../src/domain/oameni/people'
import { peopleScope } from '../../src/domain/oameni/scope'
import { oameniState } from '../../src/domain/oameni/state'
import { OWNER } from '../../src/domain/acces/access'
import { getTwinStore } from '../../src/twin/context'

const SECRET = 'un-secret-lung-de-cel-putin-16'

beforeEach(() => {
  vi.stubEnv('NODE_ENV', 'production')
  vi.stubEnv('SCENA_PERSIST', '0') // production mode would open the file store of the dev server: this file works on a store in memory only
  vi.stubEnv('SCENA_PASSWORD', 'parola-de-proba')
  vi.stubEnv('SCENA_SESSION_SECRET', SECRET)
})
afterEach(() => vi.unstubAllEnvs())

const enter = (token: string) => GET(new Request(`https://scena.test/intra/${token}`), { params: Promise.resolve({ token }) } as never)

/** A person on the first execution post, an invitation for them, and the signed token of its link. */
async function invited(hours = 24) {
  const store = getTwinStore()
  const now = new Date()
  store.oameni.delete('state') // the twin store is shared by the tests of this file: each starts with nobody
  const scope = peopleScope(store, OWNER, now)!
  const post = [...store.posts.values()].find((p) => p.level === 'executie')!
  const person = addPerson(store, scope, { name: 'Ana Test', email: 'ana@test.ro', post: post.id }, now)
  if (!person.ok) throw new Error('persoană')
  const inv = inviteToPost(store, scope, person.value.id, hours, now)
  if (!inv.ok) throw new Error('invitație')
  const code = await linkEntryCode(SECRET, qrEpoch(store), inv.value.link)
  const status = () => statusOf(oameniState(store), oameniState(store).people[0], new Date())
  return { store, scope, post, person: person.value, inv: inv.value, token: code.token, status }
}

describe('intrarea prin linkul unei invitații', () => {
  it('prima intrare duce în casa departamentului postului și face omul „activ”; a doua nu schimbă momentul', async () => {
    const x = await invited()
    expect(x.status()).toBe('invitat')
    const res = await enter(x.token)
    expect(res.status).toBe(303)
    expect(new URL(res.headers.get('location') as string).pathname).toBe(`/consola/departament/${x.post.department_id}`)
    expect(x.status()).toBe('activ')
    const first = oameniState(x.store).invitations[0].accepted_at
    expect(first).toBeTruthy()
    expect((await enter(x.token)).status).toBe(303)
    expect(oameniState(x.store).invitations[0].accepted_at).toBe(first)
  })

  it('o invitație oprită nu deschide nimic și nu activează pe nimeni', async () => {
    const x = await invited()
    revokeInvitation(x.store, x.scope, x.inv.invitation.id, new Date())
    const res = await enter(x.token)
    expect(res.status).toBe(403)
    expect(res.headers.get('set-cookie')).toBeNull()
    expect(x.status()).toBe('pe_post')
  })

  it('un link de telefon făcut pe /qr, fără invitație, intră ca înainte și nu scrie nimic în Oameni', async () => {
    const x = await invited()
    const { issueLink } = await import('../../src/domain/teren/links')
    const link = issueLink(x.store, x.post.id, 'organizator', new Date(Date.now() + 3_600_000), new Date())
    if (!link.ok) throw new Error('link')
    const code = await linkEntryCode(SECRET, qrEpoch(x.store), link.value.link)
    const before = JSON.stringify(oameniState(x.store))
    expect((await enter(code.token)).status).toBe(303)
    expect(JSON.stringify(oameniState(x.store))).toBe(before)
  })
})
