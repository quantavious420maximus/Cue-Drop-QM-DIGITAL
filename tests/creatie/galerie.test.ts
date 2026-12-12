import { beforeEach, describe, expect, it } from 'vitest'
import { MAX_SAVE_FAILS } from '../../src/domain/creatie/runs'
import { getRun } from '../../src/domain/creatie/store'
import { creatieViewer } from '../../src/domain/creatie/viewer'
import type { CreatieViewer } from '../../src/domain/creatie/types'
import { createMemoryStore, type Store } from '../../src/domain/store'
import { CREATIE_BASE, forgetPod, forgetSweep, handleCreatie, type CreatieDeps } from '../../src/lib/creatie'
import { sweep } from '../../src/lib/creatie-galerie'
import { POD_NAME, visitorCookie } from '../../src/lib/creatie-pod'
import { memoryBlobStore } from '../../src/lib/studio-blob'
import { ORGANIZER, postAccess, roleAccess, world } from '../oameni/helpers'

const ENV = { RUNPOD_API_KEY: 'rk', CREATIE_POD_KEY: 'pass', CREATIE_VOLUME_ID: 'vol' }
const T0 = Date.parse('2026-12-06T10:00:00Z')

/** A RunPod with one pod whose studio keeps runs per visitor, as Freefield does. */
function fakeRunpod() {
  const pod = { exists: true, deleted: 0 }
  const runs = new Map<string, { owner: string; entry: Record<string, unknown> }>()
  const asked: string[] = []
  let n = 0
  const fetcher = (async (url: string, init: RequestInit = {}) => {
    const u = String(url)
    const method = init.method ?? 'GET'
    asked.push(`${method} ${u}`)
    const cookie = String(((init.headers ?? {}) as Record<string, string>).cookie ?? '')
    const vid = /ff_vid=([0-9a-f]+)/.exec(cookie)?.[1] ?? ''
    if (u.endsWith('/v2/pods') && method === 'GET') return Response.json({ pods: pod.exists ? [{ id: 'pod-1', name: POD_NAME, status: 'RUNNING', gpu: { id: 'NVIDIA A40' }, cost: 0.86, startedAt: new Date(T0).toISOString() }] : [] })
    if (u.includes('/v2/pods/pod-1') && method === 'DELETE') { pod.exists = false; pod.deleted++; return new Response(null, { status: 204 }) }
    if (u.includes('/v2/catalog/gpus')) return Response.json({ gpus: [{ id: 'NVIDIA A40', manufacturer: 'NVIDIA', memory: 48, availability: 'HIGH', price: { secure: 0.86 } }] })
    if (u.endsWith('.proxy.runpod.net/api/gpu')) return Response.json({ configured: true, warm: true })
    const run = /\/api\/apps\/([a-z0-9-]+)\/run$/.exec(u)
    if (run && method === 'POST') {
      const id = `r${++n}`
      const entry = { id, app: run[1], status: 'starting', outputs: [] }
      runs.set(id, { owner: vid, entry })
      return Response.json(entry)
    }
    const file = /\/api\/history\/([^/]+)\/files\/([^/?]+)$/.exec(u)
    if (file) {
      const r = runs.get(file[1])
      if (!r || r.owner !== vid) return Response.json({ error: 'not found' }, { status: 404 })
      return new Response(new Uint8Array([1, 2, 3]), { headers: { 'content-type': 'image/png' } })
    }
    const one = /\/api\/history\/([^/?]+)$/.exec(u)
    if (one) {
      const r = runs.get(one[1])
      if (!r || r.owner !== vid) return Response.json({ error: 'not found' }, { status: 404 })
      return Response.json(r.entry)
    }
    return new Response('?', { status: 404 })
  }) as typeof fetch
  const finish = (id: string, extra: Record<string, unknown> = {}) => {
    const r = runs.get(id)!
    r.entry = { ...r.entry, status: 'succeeded', seconds: 40, total: 300, finished: new Date(clock.now).toISOString(), outputs: [{ file: 'out.png', type: 'image', name: 'out', node: '9' }], ...extra }
  }
  return { fetcher, pod, runs, asked, finish }
}

const clock = { now: T0 }
let store: Store
let rp: ReturnType<typeof fakeRunpod>
let blobs: ReturnType<typeof memoryBlobStore>

function depsFor(viewer: CreatieViewer, canManage = false): CreatieDeps {
  return {
    env: ENV, fetcher: rp.fetcher, canManage, who: viewer.who,
    galerie: { env: ENV, fetcher: rp.fetcher, run: async (job) => job(store), blobs, now: () => new Date(clock.now), viewer },
  }
}
const call = (path: string, viewer: CreatieViewer, method = 'GET', body?: unknown, canManage = false) =>
  handleCreatie(new Request(`http://local${CREATIE_BASE}/${path}`, { method, body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body), headers: body && !(body instanceof FormData) ? { 'content-type': 'application/json' } : {} }),
    path.split('?')[0].split('/'), depsFor(viewer, canManage))

const w = world()
const fanV = () => creatieViewer(roleAccess({ role: 'client', sub: 'buyer-1' }), store)
const org = () => creatieViewer(ORGANIZER, store)

beforeEach(() => {
  forgetPod()
  forgetSweep()
  clock.now = T0
  store = world().store
  rp = fakeRunpod()
  blobs = memoryBlobStore('secret-secret-secret')
})

describe('Creație: fiecare generare ajunge în galerie', () => {
  it('rularea se notează, iar când e gata fișierul se copiază în galeria fanului și se poate deschide', async () => {
    const fan = fanV()
    const started = await (await call('apps/effects/run', fan, 'POST', new FormData())).json()
    expect(getRun(store, started.id)).toMatchObject({ gallery: 'personal:client:buyer-1', state: 'activ', podId: 'pod-1', gpuId: 'NVIDIA A40' })
    rp.finish(started.id)
    clock.now += 5 * 60_000
    await call(`history/${started.id}`, fan)
    expect(getRun(store, started.id)?.savedAt).not.toBeNull()
    const list = await (await call('galerie', fan)).json()
    expect(list.items).toHaveLength(1)
    expect(list.items[0]).toMatchObject({ kind: 'image', mime: 'image/png', bytes: 3, tool: 'effects', mine: true })
    expect(blobs.get(`creatie/personal_client_buyer-1/${started.id}/out.png`)?.bytes).toEqual(new Uint8Array([1, 2, 3]))
    const open = await call(`galerie/${encodeURIComponent(list.items[0].id)}`, fan)
    expect(open.status).toBe(302)
    expect(open.headers.get('location')).toMatch(/^\/api\/studio\/blob\//)
    // another fan sees nothing and cannot open it
    const other = creatieViewer(roleAccess({ role: 'client', sub: 'buyer-2' }), store)
    expect((await (await call('galerie', other)).json()).items).toEqual([])
    expect((await call(`galerie/${encodeURIComponent(list.items[0].id)}`, other)).status).toBe(404)
    // the organiser sees it; the fan deletes it
    expect((await (await call('galerie', org())).json()).items).toHaveLength(1)
    expect((await call(`galerie/${encodeURIComponent(list.items[0].id)}`, other, 'DELETE')).status).toBe(403)
    expect((await call(`galerie/${encodeURIComponent(list.items[0].id)}`, fan, 'DELETE')).status).toBe(200)
    expect((await (await call('galerie', fan)).json()).items).toEqual([])
  })

  it('un vizitator nu poate genera; un post de departament nu poate rula uneltele de schimbat fața și nu le vede', async () => {
    const anon = creatieViewer(null, store)
    expect((await call('apps/effects/run', anon, 'POST', new FormData())).status).toBe(403)
    rp.pod.exists = false
    const post = creatieViewer(postAccess(w.own[0].id), store)
    expect((await call('apps/face-swap/run', post, 'POST', new FormData())).status).toBe(403)
    const apps = await (await call('apps', post)).json()
    expect(apps.apps.some((a: { id: string }) => a.id === 'face-swap')).toBe(false)
    expect((await (await call('apps', org(), 'GET', undefined, true)).json()).apps.some((a: { id: string }) => a.id === 'face-swap')).toBe(true)
    expect(rp.asked.some((a) => a.includes('/run'))).toBe(false)
  })

  it('rularea unui post merge în galeria departamentului, pe care o vede șeful, nu alt departament', async () => {
    const post = creatieViewer(postAccess(w.own[0].id), store)
    const r = await (await call('apps/effects/run', post, 'POST', new FormData())).json()
    rp.finish(r.id)
    await call(`history/${r.id}`, post)
    const head = await (await call('galerie', creatieViewer(postAccess(w.head.id), store))).json()
    expect(head.items).toHaveLength(1)
    expect(head.galleries[0]).toMatchObject({ id: `dept:${w.head.department_id}`, count: 1 })
    expect((await (await call('galerie', creatieViewer(postAccess(w.other[0].id), store))).json()).items).toEqual([])
  })
})

describe('Creație: placa se oprește singură', () => {
  it('verificarea programată salvează ce s-a terminat cu tabul închis și oprește placa după 10 minute fără activitate', async () => {
    const fan = fanV()
    const r = await (await call('apps/effects/run', fan, 'POST', new FormData())).json()
    const deps = { env: ENV, fetcher: rp.fetcher, run: async <T,>(job: (s: Store) => T) => job(store), blobs, now: () => new Date(clock.now) }
    clock.now += 30 * 60_000
    expect((await sweep(deps)).stopped).toBe(false)
    rp.finish(r.id)
    let s = await sweep(deps)
    expect(s).toMatchObject({ saved: 1, stopped: false })
    expect(rp.runs.get(r.id)?.owner).toBe(visitorCookie('pass', fan.who).split('=')[1])
    clock.now += 10 * 60_000
    s = await sweep(deps)
    expect(s.stopped).toBe(true)
    expect(rp.pod.deleted).toBe(1)
  })

  it('o salvare care eșuează ține placa pornită cât încearcă (o dată pe minut, MAX_SAVE_FAILS ori), apoi o oprește', async () => {
    const fan = fanV()
    const r = await (await call('apps/effects/run', fan, 'POST', new FormData())).json()
    rp.finish(r.id)
    blobs.upload = async () => { throw new Error('prea mare') }
    const deps = { env: ENV, fetcher: rp.fetcher, run: async <T,>(job: (s: Store) => T) => job(store), blobs, now: () => new Date(clock.now) }
    clock.now += 60 * 60_000
    for (let i = 0; i < MAX_SAVE_FAILS - 1; i++) expect((await sweep(deps)).stopped).toBe(false)
    expect((await sweep(deps)).stopped).toBe(true)
    expect(MAX_SAVE_FAILS).toBeGreaterThanOrEqual(30)
    expect(getRun(store, r.id)).toMatchObject({ saveFails: MAX_SAVE_FAILS, saveError: 'prea mare', savedAt: null })
  })

  it('butonul de oprire: refuză cât rulează o generare, oprește cu „fortat”, și doar cine are dreptul', async () => {
    const fan = fanV()
    await call('apps/effects/run', fan, 'POST', new FormData())
    expect((await call('pod', fan, 'DELETE')).status).toBe(403)
    const busy = await call('pod', org(), 'DELETE', undefined, true)
    expect(busy.status).toBe(409)
    expect((await busy.json()).holds).toBe('activ')
    expect((await call('pod?fortat=1', org(), 'DELETE', undefined, true)).status).toBe(200)
    expect(rp.pod.deleted).toBe(1)
  })

  it('butonul arată când se oprește singură și cât a costat până acum', async () => {
    clock.now = T0 + 4 * 60_000
    const body = await (await call('pod', org(), 'GET', undefined, true)).json()
    expect(body.pod.status).toBe('ready')
    expect(body.stopsAt).toBe(new Date(T0 + 10 * 60_000).toISOString())
    expect(body.costSoFar).toBe(0.06)
  })
})

describe('Creație: cererile de pornire și estimările', () => {
  it('cu placa oprită, un post vede plăcile cu estimări, cere pornirea, iar șeful lui vede cererea și pornește', async () => {
    rp.pod.exists = false
    const post = creatieViewer(postAccess(w.own[0].id), store)
    const before = await (await call('pod?unealta=effects', post)).json()
    expect(before).toMatchObject({ canManage: false, canRequest: true, pod: null })
    expect(before.gpus.map((g: { id: string }) => g.id)).toEqual(['NVIDIA A40'])
    expect(before.estimates).toEqual([{ gpuId: 'NVIDIA A40', minutes: null, cost: null, samples: 0, warm: false }])
    expect((await call('pod', post, 'POST', { gpuId: 'NVIDIA A40' })).status).toBe(403)
    expect((await call('cerere', post, 'POST', { tool: 'effects' })).status).toBe(200)
    expect((await (await call('pod', post)).json()).myRequest).not.toBeNull()
    const head = creatieViewer(postAccess(w.head.id), store)
    const seen = await (await call('pod', head)).json()
    expect(seen.canManage).toBe(true)
    expect(seen.requests).toHaveLength(1)
    expect(seen.delegate.options.length).toBeGreaterThan(0)
  })

  it('șeful alege un responsabil; acela poate porni placa', async () => {
    const head = creatieViewer(postAccess(w.head.id), store)
    expect((await call('delegat', head, 'POST', { postId: w.own[0].id })).status).toBe(200)
    expect(creatieViewer(postAccess(w.own[0].id), store).canStart).toBe(true)
    expect((await call('delegat', creatieViewer(postAccess(w.own[0].id), store), 'POST', { postId: w.own[0].id })).status).toBe(403)
    expect((await call('delegat', head, 'POST', { postId: w.other[0].id })).status).toBe(400)
  })
})

describe('Creație: fără galerie totul merge ca înainte', () => {
  it('rutele noi nu există fără ea', async () => {
    const res = await handleCreatie(new Request(`http://local${CREATIE_BASE}/galerie`), ['galerie'], { env: ENV, fetcher: rp.fetcher, canManage: true, who: 'owner' })
    expect(res.status).toBe(404)
    expect(createMemoryStore().creatie.size).toBe(0)
  })
})
