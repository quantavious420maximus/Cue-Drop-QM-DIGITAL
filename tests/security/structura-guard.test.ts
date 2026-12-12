import { describe, expect, it } from 'vitest'
import { canView, OWNER, ownsTicket, type Access } from '../../src/domain/acces/access'
import { decideOperation } from '../../src/domain/acces/operations'
import { roleAllowsPath } from '../../src/domain/acces/paths'
import { patternExtractor } from '../../src/domain/juridic/pattern-extractor'
import { createTwinYoga } from '../../src/twin/yoga'
import { fullStore, NOW } from '../integration/helpers'

const role = (r: 'client' | 'artist' | 'organizator' | 'echipa', sub = '-'): Access => ({ kind: 'role', claim: { role: r, sub } })
const WHO: [string, Access][] = [['client', role('client')], ['artist', role('artist', 'trupa-nisipul-canta')], ['echipa', role('echipa')]]

const QUERIES = [
  '{ scena_map { at } }',
  '{ scena_structure { id } }',
  '{ scena_department(id: "dep-63") { department { id } } }',
  '{ scena_post(id: "DG") { post { id } } }',
  '{ scena_workPoint(id: "scena-1") { work_point { id } } }',
  '{ scena_decisions { id } }',
  '{ scena_search(text: "agent") { text } }',
]
const OPTIONS = '[{ label: "A", consequence: "a" }]'
const MUTATIONS = [
  'mutation { scena_renameWorkPoint(id: "scena-1", name: "X") { work_point { id } user_errors { code } } }',
  'mutation { scena_moveWorkPoint(id: "scena-1", x: 1, z: 2) { work_point { id } user_errors { code } } }',
  'mutation { scena_setDepartmentEnabled(id: "dep-63", enabled: false) { department { id } user_errors { code } } }',
  `mutation { scena_proposeDecision(what: "X", where_work_point_id: "scena-1", proposed_by_post_id: "30a.1", options: ${OPTIONS}) { decision { id } user_errors { code } } }`,
  'mutation { scena_decide(id: "decizie-0001", decided_by_post_id: "D5", chosen: "A", why: "x") { decision { id } user_errors { code } } }',
  'mutation { scena_supersede(id: "decizie-0001", proposed_by_post_id: "30a.1", decided_by_post_id: "DG", chosen: "A", why: "x") { next { id } user_errors { code } } }',
]

describe('operațiile structurii și ale hărții sunt doar ale organizatorului', () => {
  it('matricea refuză clientul, artistul și echipa; organizatorul și proprietarul trec', () => {
    const store = fullStore()
    const decide = (access: Access | null, query: string) => decideOperation(access, { query }, (b) => ownsTicket(store, access, b))
    for (const q of [...QUERIES, ...MUTATIONS]) {
      for (const [name, who] of WHO) expect(decide(who, q), `${name}: ${q}`).toMatchObject({ ok: false, status: 403 })
      expect(decide(null, q)).toMatchObject({ ok: false, status: 401 })
      expect(decide(role('organizator'), q).ok).toBe(true)
      expect(decide(OWNER, q).ok).toBe(true)
    }
  })

  it('nici ascunse în alias sau fragment', () => {
    const store = fullStore()
    const client = role('client')
    const decide = (q: string) => decideOperation(client, { query: q }, (b) => ownsTicket(store, client, b)).ok
    expect(decide('{ x: scena_map { at } }')).toBe(false)
    expect(decide('query { ...F } fragment F on Query { scena_structure { id } }')).toBe(false)
    expect(decide('{ scena_live(since: 0, role: "client") { seq } y: scena_decisions { id } }')).toBe(false)
  })

  it('rezolvatorii refuză singuri, chiar dacă cineva i-ar ajunge: nimic nu se schimbă', async () => {
    const store = fullStore()
    const yoga = createTwinYoga(store, () => NOW, patternExtractor, undefined, undefined, null, null)
    const run = async (access: Access | null, query: string) => {
      const res = await yoga.fetch('http://twin.test/api/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query }) }, { access })
      return (await res.json()) as { data: Record<string, unknown>; errors?: unknown }
    }
    const journalBefore = store.journal.all().length
    const before = JSON.stringify([store.workPoints.get('scena-1'), store.departments.get('dep-63')])
    for (const [, who] of [...WHO, ['fără sesiune', null] as [string, Access | null]]) {
      const read = await run(who, '{ scena_map { at } scena_structure { id } scena_department(id: "dep-63") { department { id } } scena_post(id: "DG") { post { id } } scena_workPoint(id: "scena-1") { work_point { id } } scena_decisions { id } scena_search(text: "agent") { posts { id } } }')
      expect(read.errors).toBeUndefined()
      expect(read.data).toEqual({ scena_map: null, scena_structure: [], scena_department: null, scena_post: null, scena_workPoint: null, scena_decisions: [], scena_search: { posts: [] } })
      for (const q of MUTATIONS) {
        const out = await run(who, q)
        expect(out.errors).toBeUndefined()
        expect(Object.values(out.data)[0]).toMatchObject({ user_errors: [{ code: 'NEAUTORIZAT' }] })
      }
    }
    expect(JSON.stringify([store.workPoints.get('scena-1'), store.departments.get('dep-63')])).toBe(before)
    expect(store.decisions.size).toBe(0)
    expect(store.journal.all().length).toBe(journalBefore)
  })
})

describe('paginile structurii', () => {
  it('canView: organizatorul și proprietarul da, restul nu', () => {
    const store = fullStore()
    expect(canView(store, OWNER, { page: 'harta' }, new Date())).toBe(true)
    expect(canView(store, role('organizator'), { page: 'harta' }, new Date())).toBe(true)
    for (const [, who] of WHO) expect(canView(store, who, { page: 'harta' }, new Date())).toBe(false)
    expect(canView(store, null, { page: 'harta' }, new Date())).toBe(false)
  })

  it('căile noi sunt ale organizatorului și ale nimănui altcuiva', () => {
    const org = { role: 'organizator' as const, sub: '-' }
    for (const path of ['/consola', '/consola/semnale', '/consola/punct/scena-1', '/consola/departament/dep-63', '/consola/post/30a.1', '/consola/decizii', '/consola/structura']) {
      expect(roleAllowsPath(org, path), path).toBe(true)
      for (const [, who] of WHO) if (who.kind === 'role') expect(roleAllowsPath(who.claim, path), `${who.claim.role} ${path}`).toBe(false)
    }
  })
})
