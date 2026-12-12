import { beforeAll, describe, expect, it } from 'vitest'
import { OWNER, type Access } from '../../src/domain/acces/access'
import { postSub } from '../../src/domain/acces/token'
import { dataSourceOf } from '../../src/domain/ingest/config'
import { generateWindow } from '../../src/domain/ingest/emitter'
import { loadLiveFeed, openingMs } from '../../src/domain/ingest/feed'
import { ingestBatch } from '../../src/domain/ingest/ingest'
import { PRODUCERS } from '../../src/domain/ingest/producers'
import { MemorySink } from '../../src/domain/ingest/sink'
import { patternExtractor } from '../../src/domain/juridic/pattern-extractor'
import { createTwinYoga } from '../../src/twin/yoga'
import { at, controlStore } from '../control/helpers'

const NOW = at(21, 0)
const store = controlStore()
const sink = new MemorySink()
const yoga = createTwinYoga(store, () => NOW, patternExtractor, undefined, undefined, null, null)
const org: Access = { kind: 'role', claim: { role: 'organizator', sub: '-' } }
const client: Access = { kind: 'role', claim: { role: 'client', sub: 'x' } }
const post: Access = { kind: 'role', claim: { role: 'post', sub: postSub('F47') } }

async function run(access: Access | null, query: string): Promise<{ data?: Record<string, unknown> | null; errors?: { message: string }[] }> {
  const res = await yoga.handleRequest(new Request('http://twin.test/api/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query }) }), { access })
  return (await res.json()) as never
}

describe('„Sursă date” prin GraphQL', () => {
  beforeAll(async () => {
    let cursor = openingMs(store, NOW)
    for (let i = 0; i < 20; i++) {
      const r = generateWindow(store, NOW, cursor)
      for (let k = 0; k < r.events.length; k += 500) await ingestBatch({ store, sink, producer: PRODUCERS[0], body: { events: r.events.slice(k, k + 500) }, now: NOW })
      cursor = r.coveredUntilMs
      if (!r.more) break
    }
  })

  it('organizatorul și proprietarul pot schimba sursa; un post, un client și cine nu are sesiune nu', async () => {
    // the resolver refuses on its own (the route's access matrix refuses the post and the client before it gets here)
    for (const who of [post, client, null]) expect((await run(who, 'mutation { scena_setDataSource(source: "live") { ok user_errors { code } } }')).data?.scena_setDataSource).toMatchObject({ ok: false, user_errors: [{ code: 'NEAUTORIZAT' }] })
    expect(dataSourceOf(store)).toBe('simulator')
    expect((await run(org, 'mutation { scena_setDataSource(source: "nu") { ok user_errors { code } } }')).data?.scena_setDataSource).toMatchObject({ ok: false })
    expect((await run(org, 'mutation { scena_setDataSource(source: "live") { ok source } }')).data?.scena_setDataSource).toMatchObject({ ok: true, source: 'live' })
    expect(dataSourceOf(store)).toBe('live')
    expect((await run(OWNER, 'mutation { scena_setDataSource(source: "simulator") { ok source } }')).data?.scena_setDataSource).toMatchObject({ ok: true, source: 'simulator' })
    expect(dataSourceOf(store)).toBe('simulator')
  })

  it('răspunsul real scena_control și harta de căldură din date live nu conțin hash-uri, brățări sau persoane', async () => {
    await run(org, 'mutation { scena_setDataSource(source: "live") { ok } }')
    await loadLiveFeed(store, sink, NOW)
    const control = await run(org, '{ scena_control }')
    const loc = await run(org, '{ scena_locOverview(cells: true) }')
    const view = control.data?.scena_control as { data: { source: string; freshness_seconds: number }; counters: { inside: { value: string } } }
    expect(view.data).toMatchObject({ source: 'live', freshness_seconds: 0 })
    expect(Number(view.counters.inside.value)).toBeGreaterThan(1000)
    const overview = loc.data?.scena_locOverview as { simulated: boolean; label: string; cells: { n: number }[] }
    expect(overview).toMatchObject({ simulated: false, label: 'live' })
    expect(overview.cells.length).toBeGreaterThan(0)
    expect(overview.cells.every((c) => c.n >= 20)).toBe(true)
    for (const body of [JSON.stringify(control), JSON.stringify(loc)]) {
      expect(body).not.toMatch(/[0-9a-f]{32,}/i)
      const bad = /"(wristband|consent|device|barcode|email|ticket|customer_email)"\s*:/i.exec(body)
      expect(bad ? body.slice(bad.index - 60, bad.index + 80) : null).toBeNull()
    }
    // the answers of every operation of the view carry only places and numbers: the keys are the same set as in the simulation
    await run(org, 'mutation { scena_setDataSource(source: "simulator") { ok } }')
    await loadLiveFeed(store, sink, NOW)
    const sim = (await run(org, '{ scena_control }')).data?.scena_control as Record<string, unknown>
    expect(Object.keys(view).sort()).toEqual(Object.keys(sim).sort())
  })

  it('un post primește vederea live tăiată pe partea lui', async () => {
    await run(org, 'mutation { scena_setDataSource(source: "live") { ok } }')
    await loadLiveFeed(store, sink, NOW)
    const v = (await run(post, '{ scena_control }')).data?.scena_control as { scope: { kind: string }; data: { source: string } }
    expect(v.scope.kind).toBe('department')
    expect(v.data.source).toBe('live')
    await run(org, 'mutation { scena_setDataSource(source: "simulator") { ok } }')
  })
})
