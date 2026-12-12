import { describe, expect, it } from 'vitest'
import { gpuChoices, podBody, podCookie, podUrl, rewriteApiPaths, podStatus, startPod, stopPod, POD_NAME, type PodEnv } from '../../src/lib/creatie-pod'

const ENV: PodEnv = { RUNPOD_API_KEY: 'rk', CREATIE_POD_KEY: 'passcode-123', CREATIE_VOLUME_ID: 'vol-1', HF_TOKEN: 'hf' }
const CATALOG = {
  gpus: [
    { id: 'NVIDIA RTX A6000', manufacturer: 'NVIDIA', memory: 48, availability: 'LOW', price: { secure: 0.69 }, dataCenters: [{ id: 'CA-MTL-1', availability: 'LOW' }] },
    { id: 'NVIDIA A40', manufacturer: 'NVIDIA', memory: 48, availability: 'MEDIUM', price: { secure: 0.59 }, dataCenters: [{ id: 'EU-SE-1', availability: 'MEDIUM' }] },
    { id: 'NVIDIA GeForce RTX 4090', manufacturer: 'NVIDIA', memory: 24, availability: 'MEDIUM', price: { secure: 0.89 }, dataCenters: [{ id: 'CA-MTL-1', availability: 'MEDIUM' }] },
    { id: 'NVIDIA H100 80GB HBM3', manufacturer: 'NVIDIA', memory: 80, availability: 'HIGH', price: { secure: 4.39 }, dataCenters: [{ id: 'CA-MTL-1', availability: 'HIGH' }, { id: 'US-CA-2', availability: 'LOW' }] },
    { id: 'NVIDIA RTX A4000', manufacturer: 'NVIDIA', memory: 16, availability: 'HIGH', price: { secure: 0.25 } },
    { id: 'NVIDIA L40S', manufacturer: 'NVIDIA', memory: 48, availability: 'NONE', price: { secure: 1.09 } },
    { id: 'NVIDIA RTX PRO 6000 Blackwell Server Edition MIG 1g.24gb', manufacturer: 'NVIDIA', memory: 24, availability: 'HIGH', price: { secure: 0.69 } },
    { id: 'AMD Instinct MI300X OAM', manufacturer: 'AMD', memory: 192, availability: 'HIGH', price: { secure: 2.39 } },
  ],
}

/** A RunPod that answers from memory and records what it was asked. */
function fakeRunpod(pods: Record<string, unknown>[] = [], podAnswers = true) {
  const calls: { method: string; url: string; body?: unknown; headers?: Record<string, string> }[] = []
  const fetcher = async (url: string | URL | Request, init: RequestInit = {}) => {
    const u = String(url)
    const method = init.method ?? 'GET'
    calls.push({ method, url: u, body: init.body ? JSON.parse(String(init.body)) : undefined, headers: init.headers as Record<string, string> })
    if (u.includes('/v2/catalog/gpus')) return Response.json(CATALOG)
    if (u.endsWith('/v2/pods') && method === 'GET') return Response.json({ pods })
    if (u.endsWith('/v2/pods') && method === 'POST') return Response.json({ id: 'pod-new', name: POD_NAME, status: 'PROVISIONING', gpu: { id: 'NVIDIA RTX A6000', count: 1 }, cost: 0.69, createdAt: '2026-12-05T20:00:00Z' })
    if (/\/v2\/pods\/[\w-]+$/.test(u) && method === 'DELETE') return new Response(null, { status: 204 })
    if (u.includes('.proxy.runpod.net/api/gpu')) return podAnswers ? Response.json({ configured: true }) : new Response('starting', { status: 502 })
    return new Response('?', { status: 404 })
  }
  return { fetcher: fetcher as typeof fetch, calls }
}

const RUNNING = { id: 'pod-1', name: POD_NAME, status: 'RUNNING', gpu: { id: 'NVIDIA RTX A6000', count: 1 }, cost: 0.69, createdAt: '2026-12-05T20:00:00Z' }

describe('Creație: the RunPod GPU behind the studio', () => {
  it('lists only NVIDIA cards of 24 GB or more that can start now anywhere, whole cards, cheapest first, with readable names', () => {
    const list = gpuChoices(CATALOG)
    expect(list.map((g) => g.id)).toEqual(['NVIDIA A40', 'NVIDIA RTX A6000', 'NVIDIA GeForce RTX 4090', 'NVIDIA H100 80GB HBM3'])
    expect(list[1]).toEqual({ id: 'NVIDIA RTX A6000', name: 'RTX A6000', memory: 48, price: 0.69, availability: 'LOW' })
    expect(list[2].name).toBe('RTX 4090')
    // with a network volume instead, only the cards free in its data center
    expect(gpuChoices(CATALOG, 'CA-MTL-1').map((g) => g.id)).toEqual(['NVIDIA RTX A6000', 'NVIDIA GeForce RTX 4090', 'NVIDIA H100 80GB HBM3'])
  })

  it('a new pod runs the studio image on the chosen card, anywhere, with the global models volume mounted where the apps look and the passcode set', () => {
    const body = podBody('NVIDIA RTX A6000', ENV) as { name: string; image: string; gpu: unknown; ports: string[]; mounts: unknown; dataCenterIds: string[]; env: Record<string, string> }
    expect(body.name).toBe(POD_NAME)
    expect(body.image).toBe('ghcr.io/neuregex/freefield:latest')
    expect(body.gpu).toMatchObject({ id: 'NVIDIA RTX A6000', count: 1, minCudaVersion: '13.0' })
    expect(body.ports).toContain('3000/http')
    expect(body.mounts).toEqual({ global: [{ volumeId: 'vol-1', path: '/workspace/freefield/models' }] })
    expect(body.dataCenterIds).toBeUndefined()
    expect(body.env).toMatchObject({ FREEFIELD_PASSCODE: 'passcode-123', HF_TOKEN: 'hf', FREEFIELD_PACKS: 'all' })
  })

  it('talks to the pod through its RunPod address with the passcode cookie, never the passcode itself', () => {
    expect(podUrl('abc')).toBe('https://abc-3000.proxy.runpod.net')
    const cookie = podCookie('passcode-123')
    expect(cookie.startsWith('ff_key=')).toBe(true)
    expect(cookie).not.toContain('passcode-123')
    expect(cookie).toMatch(/^ff_key=[0-9a-f]{64}$/)
  })

  it('the pod answers paths on its own /api/: they come back pointing at our route', () => {
    expect(rewriteApiPaths('{"url":"/api/history/1/files/a.png","x":"/apix"}')).toBe('{"url":"/api/studio/creatie/history/1/files/a.png","x":"/apix"}')
  })

  it('no pod: nothing connected; a running pod that answers is ready; one that does not answer yet is starting', async () => {
    expect((await podStatus(ENV, fakeRunpod([]).fetcher)).pod).toBeNull()
    const ready = await podStatus(ENV, fakeRunpod([RUNNING]).fetcher)
    expect(ready.pod).toMatchObject({ id: 'pod-1', gpuName: 'RTX A6000', status: 'ready', pricePerHour: 0.69, since: '2026-12-05T20:00:00Z' })
    expect((await podStatus(ENV, fakeRunpod([RUNNING], false).fetcher)).pod?.status).toBe('starting')
    expect((await podStatus(ENV, fakeRunpod([{ ...RUNNING, name: 'someone-else' }]).fetcher)).pod).toBeNull()
  })

  it('does not mistake an exited pod for a running GPU or delete its disk', async () => {
    const exited = { ...RUNNING, id: 'old', status: 'EXITED' }
    const rp = fakeRunpod([exited])
    expect((await podStatus(ENV, rp.fetcher)).pod).toBeNull()
    await stopPod(ENV, rp.fetcher)
    expect(rp.calls.some(c => c.method === 'DELETE')).toBe(false)
    expect((await podStatus(ENV, fakeRunpod([exited, RUNNING]).fetcher)).pod?.id).toBe(RUNNING.id)
    expect((await startPod(ENV, rp.fetcher, 'NVIDIA RTX A6000')).id).toBe('pod-new')
  })

  it('connecting starts one pod on a card from the list, and refuses a second one or a card not on the list', async () => {
    const rp = fakeRunpod([])
    const pod = await startPod(ENV, rp.fetcher, 'NVIDIA RTX A6000')
    expect(pod).toMatchObject({ id: 'pod-new', status: 'starting' })
    const post = rp.calls.find((c) => c.method === 'POST')
    expect(post?.url).toBe('https://api.runpod.io/v2/pods')
    expect(post?.headers?.Authorization).toBe('Bearer rk')
    await expect(startPod(ENV, fakeRunpod([RUNNING]).fetcher, 'NVIDIA RTX A6000')).rejects.toThrow(/deja conectată/i)
    await expect(startPod(ENV, fakeRunpod([]).fetcher, 'NVIDIA L40S')).rejects.toThrow(/nu e liberă/i)
  })

  it('disconnecting deletes our pod (and only ours)', async () => {
    const rp = fakeRunpod([{ ...RUNNING, id: 'other', name: 'not-ours' }, RUNNING])
    await stopPod(ENV, rp.fetcher)
    expect(rp.calls.filter((c) => c.method === 'DELETE').map((c) => c.url)).toEqual(['https://api.runpod.io/v2/pods/pod-1'])
  })

  it('without a RunPod key nothing is asked of RunPod', async () => {
    const rp = fakeRunpod([RUNNING])
    expect((await podStatus({}, rp.fetcher)).pod).toBeNull()
    expect(rp.calls).toEqual([])
  })
})
