import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ingestConfig } from '../../src/domain/ingest/config'
import { setSwitch } from '../../src/domain/ops/switches'
import { signSession } from '../../src/lib/gate'
import { resetRuntime } from '../../src/lib/ops-runtime'

vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => undefined }), headers: async () => new Headers() }))
vi.mock('next/cache', () => ({ revalidatePath: () => undefined }))
vi.mock('next/server', () => ({ after: () => undefined }))

import { getTwinStore } from '../../src/twin/context'
import { handleEmitter } from '../../src/twin/emitter-http'

const SECRET = 'secret-de-test-cu-peste-16-caractere'
const exp = Math.floor(Date.now() / 1000) + 3600

beforeEach(() => {
  vi.stubEnv('SCENA_PASSWORD', 'parola')
  vi.stubEnv('SCENA_SESSION_SECRET', SECRET)
  resetRuntime()
})

const act = async (action: string) =>
  handleEmitter(new Request('http://scena.test/api/regie/emitator', { method: 'POST', headers: { cookie: `scena_acces=${await signSession(SECRET, exp)}`, 'content-type': 'application/json' }, body: JSON.stringify({ action }) }))

describe('comutatorul „fără emițător”', () => {
  it('pornirea și bătaia sunt refuzate cât e activ, cu un mesaj, și merg iar când se scoate', async () => {
    const store = getTwinStore()
    expect((await act('start')).status).toBe(200)
    expect(ingestConfig(store).emitter.running).toBe(true)
    setSwitch(store, 'emitter_off', true, 'owner', new Date())
    // turning it on stops what was running
    expect(ingestConfig(store).emitter.running).toBe(false)
    for (const action of ['start', 'tick']) {
      const res = await act(action)
      expect(res.status, action).toBe(409)
      const body = (await res.json()) as { error: { code: string; message: string } }
      expect(body.error.code).toBe('switched_off')
      expect(body.error.message).toMatch(/oprit de proprietar/)
    }
    expect(ingestConfig(store).emitter.running).toBe(false)
    setSwitch(store, 'emitter_off', false, 'owner', new Date())
    expect((await act('start')).status).toBe(200)
    expect(ingestConfig(store).emitter.running).toBe(true)
  })
})
