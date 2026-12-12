import { describe, expect, it } from 'vitest'
import { OWNER, type Access } from '../../src/domain/acces/access'
import { decideOperation } from '../../src/domain/acces/operations'
import { scopeGuard } from '../../src/domain/control/scope'
import { postSub } from '../../src/domain/acces/token'
import { controlState } from '../../src/domain/control/state'
import { patternExtractor } from '../../src/domain/juridic/pattern-extractor'
import { createTwinYoga } from '../../src/twin/yoga'
import { at, controlStore, setControl } from '../control/helpers'

const NOW = at(19, 30)
const store = controlStore()
setControl(store, { surges: [{ id: 's', sector_id: 'sector-1', started_at: at(19, 0).toISOString(), strength: 0.3 }] })
const yoga = createTwinYoga(store, () => NOW, patternExtractor, undefined, undefined, null, null)
const asPost = (id: string): Access => ({ kind: 'role', claim: { role: 'post', sub: postSub(id) } })
const org: Access = { kind: 'role', claim: { role: 'organizator', sub: '-' } }

async function run(access: Access | null, query: string): Promise<{ data?: Record<string, unknown> | null; errors?: { message: string }[] }> {
  const res = await yoga.handleRequest(new Request('http://twin.test/api/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query }) }), { access })
  return (await res.json()) as never
}

const PAST = at(16, 30).toISOString()
type View = { at: string; cursor: { mode: string; can_act: boolean }; sectors: unknown[]; forecast: { sectors: unknown[] }; predictive: { kind: string; key: string; can_accept: boolean }[] }

describe('cursorul de timp prin GraphQL', () => {
  it('proprietarul și organizatorul văd instantul cerut; un post doar partea lui', async () => {
    for (const who of [OWNER, org]) {
      const v = (await run(who, `{ scena_control(at: "${PAST}") }`)).data?.scena_control as View
      expect(v.at).toBe(PAST)
      expect(v.cursor).toMatchObject({ mode: 'past', can_act: false })
    }
    const all = (await run(OWNER, `{ scena_control(at: "${PAST}") }`)).data?.scena_control as View
    const bars = (await run(asPost('F60'), `{ scena_control(at: "${PAST}") }`)).data?.scena_control as View
    expect(bars.forecast.sectors).toHaveLength(0)
    expect(all.forecast.sectors.length).toBeGreaterThan(0)
    expect(bars.predictive.every((a) => a.kind === 'bar')).toBe(true)
  })

  it('matricea: fără sesiune 401; clientul, artistul și echipa 403; un post doar pentru ce e al lui', () => {
    const decide = (who: Access | null, q: string) => decideOperation(who, { query: q }, () => false, who ? scopeGuard(store, who, NOW) : null)
    const queries = [`{ scena_control(at: "${PAST}") }`, '{ scena_controlDay }', '{ scena_issueReplay(key: "sector_aglomerat:sector-1") }', 'mutation { scena_acceptForecast(alertKey: "urmeaza:sector:sector-2", byPostId: "F47") { ok } }']
    for (const q of queries) {
      expect(decide(null, q), q).toMatchObject({ ok: false, status: 401 })
      for (const role of ['client', 'artist', 'echipa'] as const) expect(decide({ kind: 'role', claim: { role, sub: 'x' } }, q), `${role} ${q}`).toMatchObject({ ok: false, status: 403 })
      expect(decide(OWNER, q).ok).toBe(true)
      expect(decide(org, q).ok).toBe(true)
    }
    // un post: citirea ziei și a cursorului merge; redarea doar pentru o problemă din partea lui; acceptarea doar ca el însuși
    expect(decide(asPost('F47'), queries[0]).ok).toBe(true)
    expect(decide(asPost('F47'), queries[1]).ok).toBe(true)
    expect(decide(asPost('F60'), queries[2]).ok).toBe(false)
    expect(decide(asPost('F47'), queries[2]).ok).toBe(true)
    expect(decide(asPost('F47'), queries[3]).ok).toBe(true)
    expect(decide(asPost('F60'), queries[3]).ok).toBe(false)
  })

  it('ziua pentru cronologie: cadre pentru organizator, cadre doar cu locurile lui pentru un post', async () => {
    const d = (await run(org, '{ scena_controlDay }')).data?.scena_controlDay as { frames: { sector_ids: string[]; t: number[] }; sets: unknown[] }
    expect(d.frames.sector_ids.length).toBeGreaterThan(0)
    expect(d.frames.t.length).toBeGreaterThan(100)
    const bars = (await run(asPost('F60'), '{ scena_controlDay }')).data?.scena_controlDay as { frames: { sector_ids: string[] } }
    expect(bars.frames.sector_ids).toEqual([])
  })

  it('redarea: o problemă din partea altuia dă null pentru un post, nu o problemă inventată', async () => {
    const r = await run(asPost('F60'), '{ scena_issueReplay(key: "sector_aglomerat:sector-1") }')
    expect(r.data?.scena_issueReplay ?? null).toBeNull()
  })

  it('acceptarea unei prognoze: refuzată pentru alt post și pentru o cheie străină; nimic nu se scrie', async () => {
    const before = controlState(store).deployments.length
    const alert = ((await run(org, '{ scena_control }')).data?.scena_control as View).predictive.find((a) => a.kind === 'sector') as unknown as { key: string } | undefined
    const key = alert?.key ?? 'urmeaza:sector:sector-2'
    const foreign = await run(asPost('F60'), `mutation { scena_acceptForecast(alertKey: "${key}", byPostId: "F60") { ok user_errors { code } } }`)
    expect(foreign.data?.scena_acceptForecast).toMatchObject({ ok: false })
    const wrongBy = await run(asPost('F47'), `mutation { scena_acceptForecast(alertKey: "${key}", byPostId: "DG") { ok user_errors { code } } }`)
    expect(wrongBy.data?.scena_acceptForecast).toMatchObject({ ok: false })
    expect(controlState(store).deployments.length).toBe(before)
  })

  it('organizatorul acceptă o prognoză: acțiunea normală, cu decizie înregistrată', async () => {
    const s = controlStore()
    const y = createTwinYoga(s, () => NOW, patternExtractor, undefined, undefined, null, null)
    const go = async (q: string) => (await (await y.handleRequest(new Request('http://twin.test/api/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: q }) }), { access: org })).json()) as { data: Record<string, unknown> }
    const v = (await go('{ scena_control }')).data.scena_control as View
    const alert = v.predictive.find((a) => a.can_accept)!
    const r = await go(`mutation { scena_acceptForecast(alertKey: "${alert.key}") { ok decision_id user_errors { code } } }`)
    expect(r.data.scena_acceptForecast).toMatchObject({ ok: true, decision_id: expect.stringMatching(/^decizie-/) })
    expect(controlState(s).deployments.length).toBeGreaterThan(0)
    expect(s.decisions.size).toBe(1)
  })

  it('citirile cu cursor nu scriu nimic', async () => {
    const s = controlStore()
    let changes = 0
    const orig = s.control.set.bind(s.control)
    s.control.set = (k, v) => {
      changes++
      return orig(k, v)
    }
    const y = createTwinYoga(s, () => NOW, patternExtractor, undefined, undefined, null, null)
    for (const q of [`{ scena_control(at: "${PAST}") }`, '{ scena_control(at: "+45") }', '{ scena_controlDay }'])
      await y.handleRequest(new Request('http://twin.test/api/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: q }) }), { access: OWNER })
    expect(changes).toBe(0)
  })
})
