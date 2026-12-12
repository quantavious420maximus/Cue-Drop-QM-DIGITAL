import { beforeEach, describe, expect, it } from 'vitest'
import { CREATIE_BASE, CREATIE_UI, forgetPod, handleCreatie, offlineAnswer, creatieSrc, type CreatieDeps, type CreatieQm } from '../../src/lib/creatie'
import { AttemptLimiter } from '../../src/lib/limiter'
import { POD_NAME, podCookie, visitorCookie } from '../../src/lib/creatie-pod'
import { roleAllowsPath } from '../../src/domain/acces/paths'

const ENV = { RUNPOD_API_KEY: 'rk', CREATIE_POD_KEY: 'pass', CREATIE_VOLUME_ID: 'vol' }
const READY_POD = { id: 'pod-1', name: POD_NAME, status: 'RUNNING', gpu: { id: 'NVIDIA RTX A6000' }, cost: 0.69, createdAt: '2026-12-05T20:00:00Z' }

function fake(pods: unknown[]) {
  const asked: { url: string; method: string; cookie?: string }[] = []
  const fetcher = (async (url: string, init: RequestInit = {}) => {
    const u = String(url)
    const h = (init.headers ?? {}) as Record<string, string>
    asked.push({ url: u, method: init.method ?? 'GET', cookie: h.cookie })
    if (u.endsWith('/v2/pods')) return Response.json({ pods })
    if (u.includes('/v2/catalog/gpus')) return Response.json({ gpus: [{ id: 'NVIDIA RTX A6000', manufacturer: 'NVIDIA', memory: 48, availability: 'LOW', price: { secure: 0.69 }, dataCenters: [{ id: 'CA-MTL-1', availability: 'LOW' }] }] })
    if (u.endsWith('.proxy.runpod.net/api/gpu')) return Response.json({ configured: true, warm: true })
    if (u.includes('/files/page.html')) return new Response('<script>alert(1)</script>', { headers: { 'content-type': 'text/html' } })
    if (u.includes('/files/out.png')) return new Response('png', { headers: { 'content-type': 'image/png' } })
    if (u.includes('.proxy.runpod.net/api/models')) return Response.json({ ok: true })
    if (u.includes('.proxy.runpod.net/api/history')) return Response.json({ entries: [{ id: 'r1', files: ['/api/history/r1/files/out.png'] }] })
    return new Response('?', { status: 404 })
  }) as typeof fetch
  return { fetcher, asked }
}

const req = (path: string, method = 'GET', body?: unknown) => new Request(`http://local${CREATIE_BASE}/${path}`, { method, body: body ? JSON.stringify(body) : undefined, headers: body ? { 'content-type': 'application/json' } : {} })

beforeEach(forgetPod)

describe('Creație inside the Studio', () => {
  it('without a GPU: the catalog of the apps, an idle GPU, an empty history, and a run that says the GPU is off', () => {
    const apps = offlineAnswer('GET', ['apps']).body as { apps: { id: string }[] }
    expect(apps.apps.length).toBeGreaterThan(100)
    expect(offlineAnswer('GET', ['gpu']).body).toMatchObject({ configured: false, warm: false })
    expect(offlineAnswer('GET', ['history']).body).toEqual({ entries: [] })
    const run = offlineAnswer('POST', ['apps', 'effects', 'run'])
    expect(run.status).toBe(503)
    expect((run.body as { error: string }).error).toMatch(/nicio placă video/i)
    expect(offlineAnswer('GET', ['nimic']).status).toBe(404)
  })

  it('the GPU button: the organiser sees the cards that can start, a fan sees only the state and cannot connect one', async () => {
    const team = await (await handleCreatie(req('pod'), ['pod'], { env: ENV, fetcher: fake([]).fetcher, canManage: true, who: 'owner' })).json()
    expect(team).toMatchObject({ canManage: true, pod: null })
    expect(team.gpus.map((g: { name: string }) => g.name)).toEqual(['RTX A6000'])
    const fan = await (await handleCreatie(req('pod'), ['pod'], { env: ENV, fetcher: fake([]).fetcher, canManage: false, who: 'fan-1' })).json()
    expect(fan).toEqual({ canManage: false, pod: null, gpus: [] })
    const refused = await handleCreatie(req('pod', 'POST', { gpuId: 'NVIDIA RTX A6000' }), ['pod'], { env: ENV, fetcher: fake([]).fetcher, canManage: false, who: 'fan-1' })
    expect(refused.status).toBe(403)
  })

  it('with a GPU ready, every question goes to the pod with the passcode cookie, and its paths come back pointing at our route', async () => {
    const rp = fake([READY_POD])
    const res = await handleCreatie(req('history?app=effects'), ['history'], { env: ENV, fetcher: rp.fetcher, canManage: false, who: 'fan-1' })
    expect(await res.json()).toEqual({ entries: [{ id: 'r1', files: [`${CREATIE_BASE}/history/r1/files/out.png`] }] })
    const toPod = rp.asked.find((a) => a.url.startsWith('https://pod-1-3000.proxy.runpod.net/api/history'))
    expect(toPod?.url).toBe('https://pod-1-3000.proxy.runpod.net/api/history?app=effects')
    expect(toPod?.cookie).toBe(`${podCookie('pass')}; ${visitorCookie('pass', 'fan-1')}`)
  })

  it('each person has their own runs on the pod: the visitor cookie differs per person and never shows the passcode', () => {
    const a = visitorCookie('pass', 'fan-1')
    expect(a).toMatch(/^ff_vid=[0-9a-f]{32}$/)
    expect(a).not.toBe(visitorCookie('pass', 'fan-2'))
    expect(a).toBe(visitorCookie('pass', 'fan-1'))
  })

  it('with a GPU ready, a fan reaches only the apps, the runs and their files; the model downloads and the GPU controls stay the organiser\'s', async () => {
    const fan = { env: ENV, fetcher: fake([READY_POD]).fetcher, canManage: false, who: 'fan-1' }
    expect((await handleCreatie(req('models/download', 'POST', { packs: ['all'] }), ['models', 'download'], fan)).status).toBe(403)
    expect((await handleCreatie(req('models/token', 'PUT', { token: 'x' }), ['models', 'token'], fan)).status).toBe(403)
    expect((await handleCreatie(req('gpu/wake', 'POST', {}), ['gpu', 'wake'], fan)).status).toBe(403)
    expect((await handleCreatie(req('flags', 'POST', {}), ['flags'], fan)).status).toBe(403)
    expect((await handleCreatie(req('history/r1/files/out.png'), ['history', 'r1', 'files', 'out.png'], fan)).status).toBe(200)
    const team = { env: ENV, fetcher: fake([READY_POD]).fetcher, canManage: true, who: 'owner' }
    expect((await handleCreatie(req('models'), ['models'], team)).status).toBe(200)
  })

  it('a file from the pod never runs as a page of ours: no sniffing, a sandbox, and anything but pictures, video and sound is a download', async () => {
    const deps = { env: ENV, fetcher: fake([READY_POD]).fetcher, canManage: false, who: 'fan-1' }
    const html = await handleCreatie(req('history/r1/files/page.html'), ['history', 'r1', 'files', 'page.html'], deps)
    expect(html.headers.get('x-content-type-options')).toBe('nosniff')
    expect(html.headers.get('content-security-policy')).toMatch(/sandbox/)
    expect(html.headers.get('content-disposition')).toMatch(/^attachment/)
    const png = await handleCreatie(req('history/r1/files/out.png'), ['history', 'r1', 'files', 'out.png'], deps)
    expect(png.headers.get('content-disposition')).toBeNull()
    expect(png.headers.get('x-content-type-options')).toBe('nosniff')
  })

  it('the UI and its routes stay behind the gate and open for the fan, the organiser and marketing', () => {
    expect(CREATIE_UI.startsWith('/studio/')).toBe(true)
    for (const role of ['client', 'organizator', 'marketing'] as const) {
      expect(roleAllowsPath({ role, sub: 'x' } as never, `${CREATIE_BASE}/apps`)).toBe(true)
      expect(roleAllowsPath({ role, sub: 'x' } as never, `${CREATIE_UI}index.html`)).toBe(true)
    }
    expect(roleAllowsPath({ role: 'echipa', sub: 'x' } as never, `${CREATIE_BASE}/apps`)).toBe(false)
  })
})

describe('Creație QM: the studio search box asks the server', () => {
  const model = (picks: unknown) => ({ calls: 0, messages: { async create() { this_.calls++; return { stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify({ picks }) }] } as never } } })
  const this_ = { calls: 0 }
  const qmDeps = (over: Partial<CreatieQm> = {}): CreatieDeps => ({
    env: {}, fetcher: fake([]).fetcher, canManage: false, who: 'client:fan-1',
    qm: { model: null, limiter: new AttemptLimiter(30, 86_400_000), ip: '1.2.3.4', lang: 'ro', team: false, ...over },
  })
  beforeEach(() => { this_.calls = 0 })

  it('the catalog the studio reads carries the stage name, the place in the top and the category', async () => {
    const res = await handleCreatie(req('apps'), ['apps'], qmDeps())
    const speak = ((await res.json()) as { apps: { id: string; cd_name: string; cd_cat: string }[] }).apps.find((a) => a.id === 'speak')
    expect(speak).toMatchObject({ cd_name: 'Mic Drop', cd_cat: 'video' })
  })

  it('with the model: its checked picks, marked as QM', async () => {
    const res = await handleCreatie(req('qm', 'POST', { text: 'artistul să le spună ceva fanilor' }), ['qm'], qmDeps({ model: model([{ id: 'speak', reason: 'Poza vorbește' }, { id: 'inventat', reason: 'x' }]) }))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ picks: [{ id: 'speak', reason: 'Poza vorbește' }], source: 'qm' })
  })

  it('without a key the plain word search answers, and says so', async () => {
    const body = (await (await handleCreatie(req('qm', 'POST', { text: 'scoate fundalul' }), ['qm'], qmDeps())).json()) as { picks: { id: string }[]; source: string }
    expect(body.source).toBe('cuvinte')
    expect(body.picks[0].id).toBe('remove-bg')
  })

  it('after 30 questions a day the model is not asked again; the word search still answers', async () => {
    const deps = qmDeps({ model: model([{ id: 'speak', reason: 'r' }]) })
    for (let i = 0; i < 30; i++) await handleCreatie(req('qm', 'POST', { text: 'mesaj' }), ['qm'], deps)
    const body = (await (await handleCreatie(req('qm', 'POST', { text: 'mesaj' }), ['qm'], deps)).json()) as { source: string; limited?: boolean }
    expect(this_.calls).toBe(30)
    expect(body).toMatchObject({ source: 'cuvinte', limited: true })
  })

  it('an empty question is refused, and the search only answers POST', async () => {
    expect((await handleCreatie(req('qm', 'POST', { text: '  ' }), ['qm'], qmDeps())).status).toBe(400)
    expect((await handleCreatie(req('qm'), ['qm'], qmDeps())).status).toBe(405)
  })
})

describe('Creație frame address', () => {
  it('fans get the fan studio; the team the full one; a known tool opens directly, anything else is ignored', () => {
    expect(creatieSrc({ team: false })).toBe(`${CREATIE_UI}index.html?cine=fan`)
    expect(creatieSrc({ team: true, tool: 'speak' })).toBe(`${CREATIE_UI}index.html?cine=echipa#/app/speak`)
    expect(creatieSrc({ team: true, tool: 'nu-exista' })).toBe(`${CREATIE_UI}index.html?cine=echipa`)
    expect(creatieSrc({ team: false, tool: '"><script>' })).toBe(`${CREATIE_UI}index.html?cine=fan`)
    expect(creatieSrc({ team: false, tool: 'face-swap' })).toBe(`${CREATIE_UI}index.html?cine=fan`)
  })
})
