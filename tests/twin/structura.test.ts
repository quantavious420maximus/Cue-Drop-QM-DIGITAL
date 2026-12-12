import { beforeEach, describe, expect, it } from 'vitest'
import { patternExtractor } from '../../src/domain/juridic/pattern-extractor'
import type { Store } from '../../src/domain/store'
import { createTwinYoga } from '../../src/twin/yoga'
import { genericStore as fullStore } from '../integration/helpers'

let store: Store
let yoga: ReturnType<typeof createTwinYoga>

type Out = { data: Record<string, any>; errors?: { message: string }[] } // eslint-disable-line @typescript-eslint/no-explicit-any
async function run(query: string): Promise<Out> {
  const res = await yoga.fetch('http://twin.test/api/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query }) })
  return (await res.json()) as Out
}

beforeEach(() => {
  store = fullStore()
  yoga = createTwinYoga(store, () => new Date('2026-11-26T12:30:00Z'), patternExtractor, undefined, undefined, null, null)
})

describe('citiri', () => {
  it('scena_map: 48 de puncte, oamenii de tură, fără nimic de la Central, filtrabil pe departament', async () => {
    const all = await run('{ scena_map { at central_posts work_points { id x z kind on_duty } people { post_id work_point_id lit } departments { id code name on_ground } by_work_point { count } } }')
    expect(all.errors).toBeUndefined()
    const map = all.data.scena_map
    expect(map.work_points).toHaveLength(48)
    expect(map.work_points.find((w: { id: string }) => w.id === 'scena-1')).toMatchObject({ x: 50, z: 12, kind: 'scena' })
    expect(map.people.length).toBeGreaterThan(100)
    expect(map.people.some((p: { work_point_id: string }) => p.work_point_id === 'central')).toBe(false)
    expect(map.central_posts).toBe(530)
    expect(map.by_work_point).toEqual([])
    const one = (await run('{ scena_map(department_id: "dep-63") { department_id people { lit department_code } by_work_point { display_name count } } }')).data.scena_map
    expect(one.department_id).toBe('dep-63')
    expect(one.people.filter((p: { lit: boolean }) => p.lit).every((p: { department_code: string }) => p.department_code === '63')).toBe(true)
    expect(one.by_work_point.map((r: { display_name: string }) => r.display_name).sort()).toEqual(['Sector 1', 'Sector 2', 'Sector 3', 'Sector 4'])
  })

  it('scena_structure, scena_department, scena_post, scena_workPoint', async () => {
    const tree = (await run('{ scena_structure { nr name posts departments { code enabled subdepartments posts } } }')).data.scena_structure
    expect(tree).toHaveLength(12)
    expect(tree.flatMap((d: { departments: unknown[] }) => d.departments)).toHaveLength(84)
    const dep = (await run('{ scena_department(id: "dep-63") { department { name } direction { name } head { post { id title holder } work_point { id } } subdepartments { sub { name } lead { post { title } } posts { post { id } } } posts { post { employer shift } } on_duty { post { shift } } } }')).data.scena_department
    expect(dep.department.name).toBe('Curățenie')
    expect(dep.head.post).toMatchObject({ id: 'F63', title: 'Manager curățenie' })
    expect(dep.subdepartments).toHaveLength(2)
    expect(dep.posts).toHaveLength(24)
    const post = (await run('{ scena_post(id: "30b.5.1.1") { post { title holder substitute employer shift synthetic } chain { id title } reports { id } escalation { situation to } work_point { display_name } } }')).data.scena_post
    expect(post.chain.map((p: { id: string }) => p.id)).toEqual(['30b.5', 'F30', 'D5', 'DG'])
    expect(post.post.synthetic).toBe(true)
    expect(post.work_point.display_name).toBe('Scenă 5')
    const point = (await run('{ scena_workPoint(id: "scena-1") { work_point { display_name } posts_total on_duty { id } groups { department { code } posts { id } } programme { next { act } } badge { total } decisions { id } } }')).data.scena_workPoint
    expect(point.posts_total).toBe(39)
    expect(point.groups).toHaveLength(8)
    expect(point.programme).toBeTruthy()
  })

  it('scena_search și scena_decisions', async () => {
    const holder = store.posts.get('30b.5.1.1')!.holder
    const found = (await run(`{ scena_search(text: ${JSON.stringify(holder)}) { posts { id } truncated } }`)).data.scena_search
    expect(found.posts.map((p: { id: string }) => p.id)).toContain('30b.5.1.1')
    expect((await run('{ scena_decisions { id } }')).data.scena_decisions).toEqual([])
  })
})

describe('scrieri', () => {
  it('redenumirea și mutarea unui punct de lucru se păstrează; poziția e îngrădită', async () => {
    const renamed = (await run('mutation { scena_renameWorkPoint(id: "scena-1", name: "Scena Mare") { work_point { display_name name } user_errors { code } } }')).data.scena_renameWorkPoint
    expect(renamed).toEqual({ work_point: { display_name: 'Scena Mare', name: 'Scenă 1' }, user_errors: [] })
    const moved = (await run('mutation { scena_moveWorkPoint(id: "scena-1", x: 140, z: -5) { work_point { x z } user_errors { code } } }')).data.scena_moveWorkPoint
    expect(moved).toEqual({ work_point: { x: 100, z: 0 }, user_errors: [] })
    expect(store.workPoints.get('scena-1')).toMatchObject({ display_name: 'Scena Mare', x: 100, z: 0 })
    expect((await run('mutation { scena_moveWorkPoint(id: "nu-exista", x: 1, z: 1) { work_point { id } user_errors { code } } }')).data.scena_moveWorkPoint).toEqual({ work_point: null, user_errors: [{ code: 'WORK_POINT_NOT_FOUND' }] })
  })

  it('un departament se oprește și pornește', async () => {
    const off = (await run('mutation { scena_setDepartmentEnabled(id: "dep-63", enabled: false) { department { enabled } user_errors { code } } }')).data.scena_setDepartmentEnabled
    expect(off).toEqual({ department: { enabled: false }, user_errors: [] })
    expect((await run('{ scena_department(id: "dep-63") { department { id } } }')).data.scena_department).toBeNull()
  })

  it('propune, hotărăște, refuză auto-aprobarea și ieșirea din lanț, apoi înlocuiește', async () => {
    const propose = `mutation { scena_proposeDecision(what: "Reluăm setul?", where_work_point_id: "scena-1", proposed_by_post_id: "30a.1", based_on: "Raport", options: [{ label: "Da", consequence: "Se reia." }, { label: "Nu", consequence: "Se oprește." }], tasks: ["Anunță publicul"]) { decision { id decided_at options { label } } user_errors { code } } }`
    const p = (await run(propose)).data.scena_proposeDecision
    expect(p.user_errors).toEqual([])
    const id = p.decision.id
    expect(p.decision.options).toEqual([{ label: 'Da' }, { label: 'Nu' }])
    const bad = async (post: string) => (await run(`mutation { scena_decide(id: "${id}", decided_by_post_id: "${post}", chosen: "Da", why: "x") { decision { id } user_errors { code } } }`)).data.scena_decide
    expect((await bad('30a.1')).user_errors).toEqual([{ code: 'SELF_APPROVAL' }])
    expect((await bad('F63')).user_errors).toEqual([{ code: 'NOT_ENTITLED' }])
    const ok = (await run(`mutation { scena_decide(id: "${id}", decided_by_post_id: "D5", chosen: "Da", why: "Siguranța e în regulă.", changed: "Setul se reia.") { decision { chosen decided_by_post_id changed superseded_by_id } user_errors { code } } }`)).data.scena_decide
    expect(ok).toEqual({ decision: { chosen: 'Da', decided_by_post_id: 'D5', changed: 'Setul se reia.', superseded_by_id: null }, user_errors: [] })
    const sup = (await run(`mutation { scena_supersede(id: "${id}", proposed_by_post_id: "30a.1", decided_by_post_id: "DG", chosen: "Nu", why: "S-a schimbat vremea.") { previous { id superseded_by_id chosen } next { supersedes_id chosen } user_errors { code } } }`)).data.scena_supersede
    expect(sup.user_errors).toEqual([])
    expect(sup.previous).toMatchObject({ id, chosen: 'Da' })
    expect(sup.previous.superseded_by_id).toBeTruthy()
    expect(sup.next).toEqual({ supersedes_id: id, chosen: 'Nu' })
    const log = (await run('{ scena_decisions(work_point_id: "scena-1") { id supersedes_id superseded_by_id } }')).data.scena_decisions
    expect(log).toHaveLength(2)
    expect((await run('{ scena_decisions(department_id: "dep-30", limit: 1) { id } }')).data.scena_decisions).toHaveLength(1)
    expect(store.decisions.size).toBe(2)
  })

  it('ținte necunoscute dau user_errors, nu excepții', async () => {
    const q = 'mutation { scena_proposeDecision(what: "x", where_work_point_id: "nu-exista", proposed_by_post_id: "nu-exista", options: [{ label: "A", consequence: "" }]) { decision { id } user_errors { code } } scena_decide(id: "nu-exista", decided_by_post_id: "x", chosen: "A", why: "y") { user_errors { code } } scena_supersede(id: "nu-exista", proposed_by_post_id: "x", decided_by_post_id: "y", chosen: "A", why: "z") { user_errors { code } } }'
    const out = await run(q)
    expect(out.errors).toBeUndefined()
    expect(out.data.scena_proposeDecision.user_errors[0].code).toBe('WORK_POINT_NOT_FOUND')
    expect(out.data.scena_decide.user_errors[0].code).toBe('DECISION_NOT_FOUND')
    expect(out.data.scena_supersede.user_errors[0].code).toBe('DECISION_NOT_FOUND')
  })
})
