import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { StoreConflictError, StoreUnavailableError } from '../../src/domain/remote-store'
import { storeErrorResponse, withStoreOn, readStoreOn } from '../../src/twin/request'
import { fakeSupabase, type Row } from '../domain/fake-supabase'

const URL_ = 'https://proiect.supabase.co'
const KEY = 'cheia-service-role-de-proba'
const REMOTE = Symbol.for('scena.twin.remote')

const gql = (query: string) => new Request('https://scena.test/api/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query }) })

/** A fresh server instance: new module state, no working copy, the same table behind it. */
async function freshInstance(api: ReturnType<typeof fakeSupabase>) {
  delete (globalThis as Record<symbol, unknown>)[REMOTE]
  delete (globalThis as Record<symbol, unknown>)[Symbol.for('scena.twin.store')]
  vi.resetModules()
  vi.stubGlobal('fetch', api.fetch)
  return { graphql: await import('../../src/app/api/graphql/route'), cron: await import('../../src/app/api/cron/clipuri/route') }
}

beforeEach(() => {
  vi.stubEnv('SCENA_STORE', 'supabase')
  vi.stubEnv('SUPABASE_URL', URL_)
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', KEY)
  vi.stubEnv('YOUTUBE_API_KEY', '')
  vi.stubEnv('ANTHROPIC_API_KEY', '')
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  delete (globalThis as Record<symbol, unknown>)[REMOTE]
  delete (globalThis as Record<symbol, unknown>)[Symbol.for('scena.twin.store')]
  vi.resetModules()
})

describe('ruta GraphQL cu stocarea la distanță', () => {
  it('o mutație se salvează în rând, iar o instanță nouă o vede', async () => {
    const api = fakeSupabase()
    const a = await freshInstance(api)
    const started = await (await a.graphql.POST(gql('mutation { scena_startLaunch { launch { active } user_errors { code } } }'))).json()
    expect(started).toEqual({ data: { scena_startLaunch: { launch: { active: true }, user_errors: [] } } })
    expect(api.row?.version).toBe(1)

    const b = await freshInstance(api)
    const seen = await (await b.graphql.POST(gql('{ scena_launch { active } }'))).json()
    expect(seen).toEqual({ data: { scena_launch: { active: true } } })
  })

  it('o interogare simplă nu scrie nimic după prima salvare', async () => {
    const api = fakeSupabase()
    const a = await freshInstance(api)
    await a.graphql.POST(gql('{ scena_launch { active } }'))
    const version = api.row?.version
    await a.graphql.POST(gql('{ scena_launch { active } }'))
    await a.graphql.POST(gql('{ scena_campaigns { id } }'))
    expect(api.row?.version).toBe(version)
    expect(api.calls.filter((c) => c.method !== 'GET' && c.url.length > 0).length).toBe(1)
  })

  it('un conflict repetat dă 409 cu mesaj clar, iar rândul rămâne al celuilalt', async () => {
    const api = fakeSupabase()
    const a = await freshInstance(api)
    await a.graphql.POST(gql('{ scena_launch { active } }'))
    api.hooks.beforePatch = () => {
      const row = api.row as Row
      api.row = { ...row, version: row.version + 1 }
    }
    const res = await a.graphql.POST(gql('mutation { scena_startLaunch { launch { active } } }'))
    expect(res.status).toBe(409)
    expect(JSON.stringify(await res.json())).toContain('nu a fost salvată')
    expect(JSON.stringify(api.row?.data)).not.toContain('"active":true')
  })

  it('cu baza de date căzută răspunde 503, fără detalii', async () => {
    const api = fakeSupabase()
    const a = await freshInstance(api)
    api.hooks.failWith = () => new Response(`secret ${KEY}`, { status: 500 })
    const res = await a.graphql.POST(gql('{ scena_launch { active } }'))
    expect(res.status).toBe(503)
    expect(await res.text()).not.toContain(KEY)
  })
})

describe('ruta cron cu stocarea la distanță', () => {
  it('citirea programată se salvează în rând', async () => {
    vi.stubEnv('CRON_SECRET', 'secret-de-proba')
    const api = fakeSupabase()
    const a = await freshInstance(api)
    const res = await a.cron.GET(new Request('https://scena.test/api/cron/clipuri', { headers: { authorization: 'Bearer secret-de-proba' } }))
    expect(res.status).toBe(200)
    expect(((await res.json()) as { snapshots: number }).snapshots).toBeGreaterThan(0)
    expect(api.row?.version).toBe(1)
    const saved = JSON.stringify(api.row?.data)
    expect(saved).toContain('clip.snapshot')
    // without the secret nothing is read and nothing is saved
    const before = api.calls.length
    expect((await a.cron.GET(new Request('https://scena.test/api/cron/clipuri'))).status).toBe(401)
    expect(api.calls.length).toBe(before)
  })
})

describe('ajutorul withStore și readStore', () => {
  it('fără stocare la distanță rulează direct pe stocul din memorie', async () => {
    vi.stubEnv('SCENA_STORE', '')
    const seen = await withStoreOn(null, (store) => store.products.size)
    expect(seen).toBeGreaterThan(20)
    expect((await readStoreOn(null)).products.size).toBe(seen)
  })

  it('erorile stocării au răspunsuri clare, celelalte nu', () => {
    expect(storeErrorResponse(new StoreConflictError())?.status).toBe(409)
    expect(storeErrorResponse(new StoreUnavailableError())?.status).toBe(503)
    expect(storeErrorResponse(new Error('altceva'))).toBeNull()
  })
})

describe('nimeni nu uită ajutorul', () => {
  const files = (dir: string): string[] =>
    readdirSync(dir).flatMap((n) => {
      const p = join(dir, n)
      return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx)$/.test(n) ? [p] : []
    })

  it('nicio pagină, acțiune, componentă sau rută nu citește stocul direct: toate trec prin withStore sau readStore', () => {
    const offenders = [...files('src/app'), ...files('src/components'), ...files('src/lib')].filter((f) => /\bgetTwinStore\b/.test(readFileSync(f, 'utf8')))
    // the GraphQL route builds its handler on the store object once; every request still goes through withStore
    expect(offenders).toEqual(['src/app/api/graphql/route.ts'])
    expect(readFileSync('src/app/api/graphql/route.ts', 'utf8')).toContain('withStore(')
  })
})
