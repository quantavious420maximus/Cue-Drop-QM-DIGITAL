import { describe, expect, it } from 'vitest'
import { OWNER, type Access } from '../../src/domain/acces/access'
import { postSub } from '../../src/domain/acces/token'
import { controlState } from '../../src/domain/control/state'
import { writeIngest } from '../../src/domain/ingest/config'
import { patternExtractor } from '../../src/domain/juridic/pattern-extractor'
import { createTwinYoga } from '../../src/twin/yoga'
import { at, controlStore, setControl } from '../control/helpers'

const NOW = at(23, 45)
const store = controlStore()
setControl(store, { surges: [{ id: 's', sector_id: 'sector-1', started_at: at(23, 30).toISOString(), strength: 0.6 }] })
const yoga = createTwinYoga(store, () => NOW, patternExtractor, undefined, undefined, null, null)
const asPost = (id: string): Access => ({ kind: 'role', claim: { role: 'post', sub: postSub(id) } })
const org: Access = { kind: 'role', claim: { role: 'organizator', sub: '-' } }

async function run(access: Access | null, query: string): Promise<{ data?: Record<string, unknown> | null; errors?: { message: string }[] }> {
  const res = await yoga.handleRequest(new Request('http://twin.test/api/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query }) }), { access })
  return (await res.json()) as never
}

const CROWD = 'sector_aglomerat:sector-1'

describe('Event Control prin GraphQL', () => {
  it('proprietarul și organizatorul primesc tot, într-un răspuns compact', async () => {
    for (const who of [OWNER, org]) {
      const r = await run(who, '{ scena_control }')
      const v = r.data?.scena_control as { issues: { key: string }[]; scope: { kind: string } }
      expect(v.scope.kind).toBe('all')
      expect(v.issues.some((i) => i.key === CROWD)).toBe(true)
    }
  })

  it('un post primește doar partea lui', async () => {
    const r = await run(asPost('F60'), '{ scena_control }')
    const v = r.data?.scena_control as { issues: { key: string }[]; scope: { kind: string; post_id: string } }
    expect(v.scope).toMatchObject({ kind: 'department', post_id: 'F60' })
    expect(v.issues.some((i) => i.key === CROWD)).toBe(false)
    const crowd = (await run(asPost('F47'), '{ scena_control }')).data?.scena_control as { issues: { key: string }[] }
    expect(crowd.issues.some((i) => i.key === CROWD)).toBe(true)
  })

  it('citește un departament, un post și un nod doar dacă sunt ale lui; restul vin null', async () => {
    const f47 = asPost('F47')
    expect((await run(f47, '{ scena_department(id: "dep-47") { department { id } } }')).data?.scena_department).toMatchObject({ department: { id: 'dep-47' } })
    expect((await run(f47, '{ scena_department(id: "dep-60") { department { id } } }')).data?.scena_department).toBeNull()
    expect((await run(f47, '{ scena_post(id: "60a.1") { post { id } } }')).data?.scena_post).toBeNull()
    expect((await run(f47, '{ scena_post(id: "47a.1") { post { id } } }')).data?.scena_post).toMatchObject({ post: { id: '47a.1' } })
    expect((await run(f47, '{ scena_orgNode(kind: "department", id: "dep-60") }')).data?.scena_orgNode).toBeNull()
    expect((await run(f47, '{ scena_orgNode(kind: "department", id: "dep-47") }')).data?.scena_orgNode).toMatchObject({ id: 'dep-47' })
    expect((await run(f47, '{ scena_orgNode(kind: "start") }')).data?.scena_orgNode).toMatchObject({ kind: 'department', id: 'dep-47' })
    expect((await run(f47, '{ scena_control(focus: "bar-1") }')).data?.scena_control).toBeNull()
    expect((await run(f47, '{ scena_zone(id: "sector-1") }')).data?.scena_zone).toMatchObject({ zone: { id: 'sector-1' } })
    // și proprietarul, și directorul general le citesc pe toate
    expect((await run(OWNER, '{ scena_department(id: "dep-60") { department { id } } }')).data?.scena_department).toMatchObject({ department: { id: 'dep-60' } })
    expect((await run(asPost('DG'), '{ scena_orgNode(kind: "department", id: "dep-60") }')).data?.scena_orgNode).toMatchObject({ id: 'dep-60' })
  })

  it('zona unui sector, cerută de un departament străin, nu arată oamenii și problemele altora', async () => {
    const z = (await run(asPost('F60'), '{ scena_zone(id: "sector-1") }')).data?.scena_zone as { issues: { key: string }[]; people: { post_id: string }[] }
    expect(z.issues.some((i) => i.key === CROWD)).toBe(false)
    expect(z.issues.every((i) => i.key.startsWith('stoc_scazut:'))).toBe(true)
    expect(z.people.every((p) => store.posts.get(p.post_id)?.department_id === 'dep-60')).toBe(true)
  })

  it('acționarea: un post din alt departament, o problemă străină și o cheie necunoscută sunt refuzate, nimic nu se scrie', async () => {
    const before = controlState(store).handled.length
    const act = (who: Access, key: string, by: string) => run(who, `mutation { scena_takeControlAction(issueKey: "${key}", action: "anunt", byPostId: "${by}") { ok user_errors { code } } }`)
    const bars = await act(asPost('F60'), CROWD, 'F60')
    expect(bars.data?.scena_takeControlAction).toMatchObject({ ok: false, user_errors: [{ code: 'NEAUTORIZAT' }] })
    expect((await act(asPost('F47'), CROWD, 'DG')).data?.scena_takeControlAction).toMatchObject({ ok: false })
    expect((await act(asPost('F47'), 'nu:exista', 'F47')).data?.scena_takeControlAction).toMatchObject({ ok: false })
    const settle = await run(asPost('F60'), `mutation { scena_settleControl(issueKey: "${CROWD}") { settled user_errors { code } } }`)
    expect(settle.data?.scena_settleControl).toMatchObject({ settled: 0, user_errors: [{ code: 'NEAUTORIZAT' }] })
    expect((await run(asPost('F47'), 'mutation { scena_settleControl { settled user_errors { code } } }')).data?.scena_settleControl).toMatchObject({ settled: 0, user_errors: [{ code: 'NEAUTORIZAT' }] })
    expect((await run(asPost('F47'), 'mutation { scena_setControlClock(minutes: 60) { ok user_errors { code } } }')).data?.scena_setControlClock).toMatchObject({ ok: false })
    expect((await run(asPost('F47'), 'mutation { scena_setDemoClock(day: "2026-07-10", minute: 1290) { ok user_errors { code } } }')).data?.scena_setDemoClock).toMatchObject({ ok: false })
    expect(controlState(store).handled.length).toBe(before)
  })

  it('ceasul demo se alege după zi și oră, numai de organizator și de proprietar', async () => {
    const s = controlStore()
    const y = createTwinYoga(s, () => NOW, patternExtractor, undefined, undefined, null, null)
    const go = async (who: Access, q: string) => (await (await y.handleRequest(new Request('http://twin.test/api/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: q }) }), { access: who })).json()) as { data: Record<string, unknown> }
    expect((await go(org, 'mutation { scena_setDemoClock(day: "2026-07-11", minute: 1530) { ok } }')).data.scena_setDemoClock).toMatchObject({ ok: true })
    const v = (await go(OWNER, '{ scena_control }')).data.scena_control as { programme: { day: string; clock: string } }
    expect(v.programme).toMatchObject({ day: '2026-07-11', clock: '01:30' })
    expect((await go(OWNER, 'mutation { scena_setDemoClock(day: "2026-08-01", minute: 1000) { ok user_errors { code } } }')).data.scena_setDemoClock).toMatchObject({ ok: false, user_errors: [{ code: 'BAD_DAY' }] })
    expect((await go(OWNER, 'mutation { scena_setDemoClock { ok offset_minutes } }')).data.scena_setDemoClock).toMatchObject({ ok: true, offset_minutes: 0 })
  })

  it('„Lucrează de aici”: organizatorul și proprietarul mută ceasul pe momentul privit; un post și sursa live sunt refuzate', async () => {
    const s = controlStore()
    const y = createTwinYoga(s, () => NOW, patternExtractor, undefined, undefined, null, null)
    const go = async (who: Access, q: string) => (await (await y.handleRequest(new Request('http://twin.test/api/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: q }) }), { access: who })).json()) as { data: Record<string, unknown> }
    const q = `mutation { scena_anchorControlClock(at: "${at(17, 30).toISOString()}") { ok offset_minutes user_errors { code } } }`
    expect((await go(asPost('F47'), q)).data.scena_anchorControlClock).toMatchObject({ ok: false, user_errors: [{ code: 'NEAUTORIZAT' }] })
    expect(controlState(s).clock_offset_min).toBe(0)
    const want = Math.round((at(17, 30).getTime() - NOW.getTime()) / 60_000)
    expect((await go(org, q)).data.scena_anchorControlClock).toMatchObject({ ok: true, offset_minutes: want })
    expect((await go(OWNER, 'mutation { scena_anchorControlClock(at: "ieri") { ok user_errors { code } } }')).data.scena_anchorControlClock).toMatchObject({ ok: false, user_errors: [{ code: 'BAD_AT' }] })
    writeIngest(s, { source: 'live' })
    expect((await go(OWNER, q)).data.scena_anchorControlClock).toMatchObject({ ok: false, user_errors: [{ code: 'LIVE_PAST' }] })
  })

  it('proprietarul acționează ca postul care hotărăște, iar efectul apare în stare; apoi se închide', async () => {
    const s = controlStore()
    setControl(s, { surges: [{ id: 's', sector_id: 'sector-1', started_at: at(23, 30).toISOString(), strength: 0.6 }] })
    const y = createTwinYoga(s, () => NOW, patternExtractor, undefined, undefined, null, null)
    const go = async (q: string) => (await (await y.handleRequest(new Request('http://twin.test/api/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: q }) }), { access: OWNER })).json()) as { data: Record<string, unknown> }
    const r = await go(`mutation { scena_takeControlAction(issueKey: "${CROWD}", action: "trimite_echipa") { ok decision_id task_ids user_errors { code } } }`)
    expect(r.data.scena_takeControlAction).toMatchObject({ ok: true, decision_id: expect.stringMatching(/^decizie-/) })
    expect(controlState(s).deployments.length).toBeGreaterThan(0)
    expect(s.decisions.size).toBe(1)
    expect((await go('mutation { scena_setControlClock(minutes: 90) { ok offset_minutes } }')).data.scena_setControlClock).toMatchObject({ ok: true, offset_minutes: 90 })
  })

  it('citirile nu scriu', async () => {
    const s = controlStore()
    let changes = 0
    const orig = s.control.set.bind(s.control)
    s.control.set = (k, v) => {
      changes++
      return orig(k, v)
    }
    const y = createTwinYoga(s, () => NOW, patternExtractor, undefined, undefined, null, null)
    for (const q of ['{ scena_control }', '{ scena_orgNode(kind: "start") }', '{ scena_zone(id: "sector-1") }', '{ scena_live(since: 0, role: "organizator") { seq } }'])
      await y.handleRequest(new Request('http://twin.test/api/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: q }) }), { access: OWNER })
    expect(changes).toBe(0)
    expect(s.journal.all().length).toBe(controlStore().journal.all().length)
  })
})

describe('zona prin GraphQL', () => {
  it('un răspuns cu zonă poartă blocul ei, o zonă necunoscută sau interzisă e ignorată', async () => {
    const own = (await run(OWNER, '{ scena_control(zone: "sector-1") }')).data?.scena_control as { zone: { id: string; places: string[] } | null }
    expect(own.zone?.id).toBe('sector-1')
    expect(own.zone?.places).toContain('scena-1')
    const none = (await run(OWNER, '{ scena_control(zone: "nu-exista") }')).data?.scena_control as { zone: unknown }
    expect(none.zone).toBeNull()
    // barurile nu intră într-o zonă fără niciun loc al lor: primesc vederea de ansamblu, nu o eroare
    const bars = (await run(asPost('F60'), '{ scena_control(zone: "sector-4") }')).data?.scena_control as { zone: { departments: { id: string }[] } | null }
    if (bars.zone) expect(bars.zone.departments.every((d) => d.id === 'dep-60')).toBe(true)
  })

  it('exploratorul limitat la o zonă nu iese din domeniul sesiunii', async () => {
    const r = await run(asPost('F60'), '{ scena_orgNode(kind: "department", id: "dep-47", zone: "sector-1") }')
    expect(r.errors?.[0]?.message ?? JSON.stringify(r.data)).toMatch(/NEAUTORIZAT|null|autorizat/i)
    const mine = (await run(asPost('F47'), '{ scena_orgNode(kind: "department", id: "dep-47", zone: "sector-1") }')).data?.scena_orgNode as { posts: number } | null
    expect(mine?.posts).toBeGreaterThan(0)
  })
})
