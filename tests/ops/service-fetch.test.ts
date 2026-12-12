import { expect, it, vi } from 'vitest'
import { serviceFetch } from '../../src/lib/service-fetch'
import { runtime } from '../../src/lib/ops-runtime'
import { listGpus, startPod } from '../../src/lib/creatie-pod'

it.each([400, 401, 429, 503])('limits retries for HTTP %i', async status => {
  for (const method of ['GET', 'POST']) {
    const transport = vi.fn().mockResolvedValueOnce(new Response(null, { status })).mockResolvedValue(new Response())
    const response = await serviceFetch('heygen', transport, 'https://example.invalid', { method }, 1000)
    const retry = method === 'GET' && status >= 429
    expect(response.status).toBe(retry ? 200 : status)
    expect(transport).toHaveBeenCalledTimes(retry ? 2 : 1)
    expect(runtime().services.heygen.error_class).toBe(({400:'bad_request',401:'auth',429:'rate_limit',503:'server'} as Record<number,string>)[status])
  }
})

it('bounds retries on timeout', async () => {
  const transport = vi.fn().mockRejectedValue(new DOMException('timeout', 'TimeoutError'))
  await expect(serviceFetch('runpod', transport, 'https://example.invalid', {}, 10)).rejects.toThrow()
  expect(transport).toHaveBeenCalledTimes(2)
  expect(runtime().services.runpod.error_class).toBe('timeout')
})

it('shares a catalog read but refreshes capacity before provisioning', async () => {
  const env = { RUNPOD_API_KEY: 'test', CREATIE_POD_KEY: 'test' }
  const transport = vi.fn(async (url: string | URL | Request) => Response.json(String(url).endsWith('/pods') ? {pods:[]} : {gpus:[]}))
  await Promise.all([listGpus(env, transport), listGpus(env, transport)])
  expect(transport).toHaveBeenCalledTimes(1)
  await expect(startPod(env, transport, 'missing')).rejects.toThrow('liberă')
  expect(transport).toHaveBeenCalledTimes(3)
})
