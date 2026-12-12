import { describe, expect, it } from 'vitest'
import type { Access } from '../../src/domain/acces/access'
import { decideOperation } from '../../src/domain/acces/operations'
import { postSub } from '../../src/domain/acces/token'
import { scopeGuard } from '../../src/domain/control/scope'
import { createHandoff } from '../../src/domain/mesaje/handoffs'
import { createMesajeResolvers } from '../../src/twin/mesaje-resolvers'
import { DICT } from '../../src/lib/i18n'
import { departament } from '../../src/lib/i18n/dict/departament'
import { freshStore, NOW, postOf, scopeFor } from '../mesaje/helpers'

const store = freshStore()
const crowd = postOf(store, '47')
const security = postOf(store, '46')
const plain = postOf(store, '46', 'executie')
const medical = postOf(store, '49')
const asPost = (id: string): Access => ({ kind: 'role', claim: { role: 'post', sub: postSub(id) } })
const org: Access = { kind: 'role', claim: { role: 'organizator', sub: '-' } }
const run = (access: Access, query: string, variables: Record<string, unknown> = {}) => decideOperation(access, { query, variables }, () => false, scopeGuard(store, access, NOW))
const ADVANCE = 'mutation($id: String!, $by: String!, $r: String) { scena_advanceHandoff(id: $id, step: "refuza", byPostId: $by, reason: $r) }'

const made = createHandoff(store, scopeFor(store, crowd.id), { from_post_id: crowd.id, to_department_id: 'dep-46', subject: 'Cerere de proba', due: '2026-11-27T18:00:00.000Z' }, NOW)
if (!made.ok) throw new Error('setup')
const id = made.value.id

describe('matricea cererilor între departamente', () => {
  it('trimiterea o face un post doar în numele lui; organizatorul în numele șefului', () => {
    const SEND = 'mutation($from: String!) { scena_createHandoff(fromPostId: $from, toDepartmentId: "dep-46", subject: "x", due: "2026-11-27T18:00:00Z") }'
    expect(run(asPost(crowd.id), SEND, { from: crowd.id }).ok).toBe(true)
    expect(run(asPost(crowd.id), SEND, { from: medical.id }).ok).toBe(false)
    expect(run(org, SEND, { from: crowd.id }).ok).toBe(true)
    expect(run({ kind: 'role', claim: { role: 'client', sub: '-' } }, SEND, { from: crowd.id }).ok).toBe(false)
  })

  it('un post al altui departament nu atinge cererea: matricea îl oprește', () => {
    expect(run(asPost(medical.id), ADVANCE, { id, by: medical.id, r: 'x' }).ok).toBe(false)
    expect(run(asPost(crowd.id), ADVANCE, { id, by: security.id, r: 'x' }).ok).toBe(false)
  })

  it('un post simplu al departamentului primitor trece de matrice (vede cererea), dar rezolvatorul îl refuză; șeful o mută', () => {
    const resolvers = createMesajeResolvers(store, () => NOW)
    expect(run(asPost(plain.id), ADVANCE, { id, by: plain.id, r: 'nu' }).ok).toBe(true)
    const refused = resolvers.Mutation.scena_advanceHandoff(null, { id, step: 'refuza', byPostId: plain.id, reason: 'nu' }, { access: asPost(plain.id) }) as { ok: boolean; user_errors: { code: string }[] }
    expect(refused).toMatchObject({ ok: false, user_errors: [{ code: 'NOT_ENTITLED' }] })
    expect(store.handoffs.get(id)!.status).toBe('trimisa')
    expect(run(asPost(security.id), ADVANCE, { id, by: security.id, r: 'nu' }).ok).toBe(true)
    const done = resolvers.Mutation.scena_advanceHandoff(null, { id, step: 'refuza', byPostId: security.id, reason: 'Nu avem oameni' }, { access: asPost(security.id) }) as { ok: boolean; status?: string }
    expect(done).toMatchObject({ ok: true, status: 'refuzata' })
  })
})

describe('textele casei', () => {
  const keys = Object.keys(departament.ro)
  it('fiecare cheie are text în ambele limbi, cu aceleași locuri de completat', () => {
    expect(keys.length).toBeGreaterThan(100)
    for (const k of keys) {
      const ro = DICT.ro[k as keyof typeof DICT.ro]
      const en = DICT.en[k as keyof typeof DICT.en]
      expect(ro, `ro ${k}`).toBeTruthy()
      expect(en, `en ${k}`).toBeTruthy()
      const slots = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()
      expect(slots(en), k).toEqual(slots(ro))
    }
  })
  it('fără linii lungi de pauză, iar româna are diacriticele', () => {
    for (const lang of ['ro', 'en'] as const) for (const k of keys) expect(DICT[lang][k as keyof typeof DICT.ro], `${lang} ${k}`).not.toMatch(/[—–]/)
    expect(DICT.ro['dep.today.title']).toBe('Ce ai de făcut azi')
    expect(DICT.ro['dep.req.state.refuzata']).toBe('Refuzată')
    expect(DICT.ro['dep.req.state.facuta']).toBe('Făcută')
  })
})
