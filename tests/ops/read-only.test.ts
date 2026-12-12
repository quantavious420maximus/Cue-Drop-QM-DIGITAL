import { beforeEach, describe, expect, it, vi } from 'vitest'
import { signRoleSession } from '../../src/domain/acces/token'
import { createSeededStore, seedEverything } from '../../src/domain/demo-data'
import { ReadOnlyError } from '../../src/domain/ops/read-only'
import { setSwitch } from '../../src/domain/ops/switches'
import { RemoteStore } from '../../src/domain/remote-store'
import type { Store } from '../../src/domain/store'
import { signSession } from '../../src/lib/gate'
import { resetRuntime } from '../../src/lib/ops-runtime'

const jar = vi.hoisted(() => ({ cookies: new Map<string, string>() }))
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: (n: string) => (jar.cookies.has(n) ? { name: n, value: jar.cookies.get(n) } : undefined) }),
  headers: async () => new Headers(),
}))
vi.mock('next/cache', () => ({ revalidatePath: () => undefined }))
vi.mock('next/server', () => ({ after: () => undefined }))

import { getTwinStore } from '../../src/twin/context'
import { readStoreOn, storeErrorResponse, withStoreOn } from '../../src/twin/request'
import { fakeSupabase } from '../domain/fake-supabase'

const SECRET = 'secret-de-test-cu-peste-16-caractere'
const exp = Math.floor(Date.now() / 1000) + 3600
const NOW = new Date('2026-12-12T16:00:00Z')

async function as(who: 'owner' | 'organizator' | 'client' | 'post' | 'artist' | 'echipa' | 'marketing') {
  jar.cookies.clear()
  if (who === 'owner') jar.cookies.set('scena_acces', await signSession(SECRET, exp))
  else jar.cookies.set('scena_rol', await signRoleSession(SECRET, { role: who, sub: who === 'post' || who === 'artist' ? 'x' : '-' }, exp))
}

beforeEach(() => {
  vi.stubEnv('SCENA_PASSWORD', 'parola')
  vi.stubEnv('SCENA_SESSION_SECRET', SECRET)
  resetRuntime()
})

const WRITERS = ['organizator', 'client', 'post', 'artist', 'echipa', 'marketing'] as const

describe('modul doar-citire, pe magazia locală', () => {
  it('fiecare rol care încearcă să scrie e oprit și ce a scris nu rămâne; citirea merge; proprietarul scrie', async () => {
    const store = getTwinStore()
    setSwitch(store, 'read_only', true, 'owner', NOW)
    for (const who of WRITERS) {
      await as(who)
      await expect(withStoreOn(null, (s) => s.coupons.set(`SCRIS-${who}`, 'fan:1')), who).rejects.toBeInstanceOf(ReadOnlyError)
      expect(store.coupons.has(`SCRIS-${who}`), who).toBe(false)
      // a request that only reads goes through
      await expect(withStoreOn(null, (s) => s.products.size), who).resolves.toBeGreaterThan(0)
    }
    await as('owner')
    await withStoreOn(null, (s) => s.coupons.set('SCRIS-PROPRIETAR', 'fan:1'))
    expect(store.coupons.has('SCRIS-PROPRIETAR')).toBe(true)
    // the switch itself stayed on through the rollbacks
    expect(store.ops.get('switch:read_only')?.on).toBe(true)
  })

  it('un job întrerupt nu expune scrieri și nu pierde datele proprietarului', async () => {
    const store = getTwinStore()
    setSwitch(store, 'read_only', true, 'owner', NOW)
    await as('marketing')
    let visible = false
    await expect(withStoreOn(null, async (view) => {
      view.coupons.set('TEMP', 'role')
      await Promise.resolve()
      visible = store.coupons.has('TEMP')
      store.coupons.set('CONCURRENT', 'owner')
      throw new Error('interrupted')
    })).rejects.toThrow()
    expect(visible).toBe(false)
    expect(store.coupons.has('TEMP')).toBe(false)
    expect(store.coupons.get('CONCURRENT')).toBe('owner')
  })

  it('o pagină în mod doar-citire nu modifică magazia partajată', async () => {
    const store = getTwinStore()
    setSwitch(store, 'read_only', true, 'owner', NOW)
    await as('client')
    const view = await readStoreOn(null)
    view.coupons.set('PAGE', 'role')
    expect(store.coupons.has('PAGE')).toBe(false)
    await as('owner')
    expect(await readStoreOn(null)).toBe(store)
  })

  it('GraphQL răspunde 423 și păstrează ceasul și jurnalul', async () => {
    const store = getTwinStore()
    setSwitch(store, 'read_only', true, 'owner', NOW)
    await as('organizator')
    const { POST } = await import('../../src/app/api/graphql/route')
    const before = store.journal.all().length
    const clock = store.control.get('state')?.clock_offset_min
    const response = await POST(new Request('https://scena.test/api/graphql', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie: 'scena_rol=' + jar.cookies.get('scena_rol') },
      body: JSON.stringify({ query: 'mutation { scena_setDemoClock(day: "2026-07-11", minute: 1530) { ok } }' }),
    }))
    expect(response.status).toBe(423)
    expect(await response.json()).toMatchObject({ errors: [{ extensions: { code: 'READ_ONLY' } }] })
    expect(store.journal.all()).toHaveLength(before)
    expect(store.control.get('state')?.clock_offset_min).toBe(clock)
  })

  it('cu comutatorul oprit, rolurile scriu ca înainte', async () => {
    const store = getTwinStore()
    setSwitch(store, 'read_only', false, 'owner', NOW)
    await as('organizator')
    await withStoreOn(null, (s) => s.coupons.set('LIBER1', 'fan:1'))
    expect(store.coupons.has('LIBER1')).toBe(true)
  })

  it('răspunsul pentru API e 423, cu un mesaj clar', () => {
    const res = storeErrorResponse(new ReadOnlyError())
    expect(res?.status).toBe(423)
  })
})

describe('modul doar-citire, pe Supabase', () => {
  const seed = (s: Store, now: Date) => {
    createSeededStore(s, now)
    seedEverything(s, now)
  }
  it('schimbarea unui rol nu ajunge în rând, a proprietarului da', async () => {
    const api = fakeSupabase()
    const remote = new RemoteStore({ url: 'https://proiect.supabase.co', key: 'cheie-de-proba', fetch: api.fetch }, seed, () => NOW)
    await as('owner')
    await withStoreOn(remote, (s) => setSwitch(s, 'read_only', true, 'owner', NOW))
    const version = api.row?.version
    await as('organizator')
    const page = await readStoreOn(remote)
    page.coupons.set('PAGE-REMOTE', 'role')
    expect(remote.store.coupons.has('PAGE-REMOTE')).toBe(false)
    await expect(withStoreOn(remote, (s) => s.coupons.set('ZZ', 'fan:1'))).rejects.toBeInstanceOf(ReadOnlyError)
    expect(api.row?.version).toBe(version)
    // the copy was dropped: the next read does not see it
    expect(await withStoreOn(remote, (s) => s.coupons.has('ZZ'))).toBe(false)
    await as('owner')
    await withStoreOn(remote, (s) => s.coupons.set('PROPRIETAR', 'fan:1'))
    expect(api.row?.version).toBe((version ?? 0) + 1)
    // and a second instance, which has never seen the switch, learns it from the row at its next request
    const other = new RemoteStore({ url: 'https://proiect.supabase.co', key: 'cheie-de-proba', fetch: api.fetch }, seed, () => NOW)
    await as('organizator')
    await expect(withStoreOn(other, (s) => s.coupons.set('ALTA', 'fan:1'))).rejects.toBeInstanceOf(ReadOnlyError)
  })
})
