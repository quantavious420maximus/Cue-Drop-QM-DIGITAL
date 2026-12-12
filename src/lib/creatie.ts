import type { ClaudeLike } from '../domain/qm/claude'
import rawCatalog from './creatie-catalog.json'
import { decorateCatalog, pickWithModel, realTools, SWAP_IDS, wordPicks, type ToolApp } from './creatie-tools'
import roSummaries from './creatie-ro.json'
import type { AttemptLimiter } from './limiter'
import { listGpus, podCookie, podStatus, podUrl, rewriteApiPaths, startPod, stopPod, visitorCookie, type GpuChoice, type PodEnv, type PodView } from './creatie-pod'
import { headPostOf } from '../domain/departament/access'
import { estimateFor, toolWarmOn } from '../domain/creatie/estimates'
import { galleriesOf, mayDelete, mayOpen, visibleItems } from '../domain/creatie/gallery'
import { askToStart, closeRequests, myRequest, requestsFor } from '../domain/creatie/requests'
import { allRuns, delegateOf, dropDelegate, dropItem, getItem, putDelegate } from '../domain/creatie/store'
import { MAX_SAVE_FAILS, recordRun, stopDecision, updateRun, type PodEntry } from '../domain/creatie/runs'
import type { CreatieViewer } from '../domain/creatie/types'
import { galleryLabel } from '../domain/creatie/viewer'
import type { Store } from '../domain/store'
import { saveRun, sweep, type GalerieDeps } from './creatie-galerie'

/** Where the Creație studio's web UI is served from and where it asks its questions. */
export const CREATIE_UI = '/studio/creatie/'
export const CREATIE_BASE = '/api/studio/creatie'
/** The catalog with our stage names, the top and the categories on each tool. */
const catalog = decorateCatalog(rawCatalog)
export const CREATIE_APPS: number = catalog.apps.length

type Answer = { status: number; body: unknown }

/** What the studio's backend answers while no GPU is connected (GET /api/gpu on a fresh server). */
const NO_GPU = { configured: false, host: null, warm: false, always_on: false, problem: null, desktop_icon: null, last_contact: null, waking: null, running: 0, demo: null, device: null }
const GPU_OFF = 'Nu e pornită nicio placă video. Alege una din lista din dreapta sus sau cere pornirea.'

/** The answers while no GPU is connected: the catalog, an idle GPU, an empty history. A run is refused out loud (503), never pretended. */
export function offlineAnswer(method: string, path: string[]): Answer {
  const [area, id, sub] = path
  if (method === 'GET' && path.length === 1) {
    if (area === 'apps') return { status: 200, body: catalog }
    if (area === 'gpu') return { status: 200, body: NO_GPU }
    if (area === 'history') return { status: 200, body: { entries: [] } }
    if (area === 'flags') return { status: 200, body: { mediocre: {} } }
  }
  if (method === 'POST' && area === 'apps' && id && sub === 'run' && path.length === 3) return { status: 503, body: { error: GPU_OFF } }
  if (method === 'POST' && area === 'gpu' && id === 'wake') return { status: 503, body: { error: GPU_OFF } }
  if (area === 'models') return { status: 404, body: { error: 'this backend does not download its own models' } }
  return { status: 404, body: { error: 'not found' } }
}

export interface CreatieDeps {
  env: PodEnv
  fetcher: typeof fetch
  /** the organiser and the owner connect and disconnect the GPU; everyone who opens the studio uses it */
  canManage: boolean
  /** who is asking (one id per person): the pod keeps each person's runs apart */
  who: string
  /** the search box's QM; without it the search answers 404 */
  qm?: CreatieQm
  /** the ledger, the gallery, the start requests and the auto-stop; without it Creație works as before (the pod's own history only) */
  galerie?: CreatieWorld
}

/** What the gallery needs per request: the store and storage (GalerieDeps), who is asking, and a way to finish work after the answer. */
export interface CreatieWorld extends GalerieDeps {
  viewer: CreatieViewer
  /** runs a job after the answer is sent (Next's `after`); the tests await it */
  later?: (job: () => Promise<unknown>) => void
}

/** The tools that put a face or a body on another person, out of the catalog of someone who may not use them. */
export function withoutSwaps<T extends { apps?: unknown }>(catalog: T): T {
  if (!Array.isArray(catalog.apps)) return catalog
  return { ...catalog, apps: (catalog.apps as { id: string }[]).filter((a) => !SWAP_IDS.includes(a.id)) }
}

/** What QM in the studio needs: the model (null without a key), the daily count, the person's address and language, and whether they are on the team. */
export interface CreatieQm {
  model: ClaudeLike | null
  limiter: AttemptLimiter
  ip: string
  lang: 'ro' | 'en'
  /** fans never get the tools that put a face or a body on another person */
  team: boolean
}
export const QM_PER_DAY = 30
export const QM_TIMEOUT_MS = 8000
const RO = roSummaries as Record<string, string>
const tools = rawCatalog.apps as ToolApp[]

/**
 * The frame's address: `cine` tells the studio who it shows (fans see Spark only; the team also Synapse), and a known tool id opens that
 * tool directly (the console QM's links). An unknown id, or a swap tool for a fan, is dropped.
 */
export function creatieSrc({ team, tool, swaps = team }: { team: boolean; tool?: string | null; swaps?: boolean }): string {
  const base = `${CREATIE_UI}index.html?cine=${team ? 'echipa' : 'fan'}`
  const known = !!tool && realTools(tools).some((a) => a.id === tool) && (swaps || !SWAP_IDS.includes(tool))
  return known ? `${base}#/app/${tool}` : base
}

/** POST qm {text}: the best tool and up to 2 alternatives. QM when it can, else the plain word search; the answer says which. */
async function qmRoute(request: Request, deps: CreatieDeps): Promise<Response> {
  const qm = deps.qm
  if (!qm) return json({ error: 'not found' }, 404)
  if (request.method !== 'POST') return json({ error: 'POST' }, 405)
  const body = (await request.json().catch(() => ({}))) as { text?: unknown }
  const text = typeof body.text === 'string' ? body.text.trim().slice(0, 500) : ''
  if (!text) return json({ error: qm.lang === 'ro' ? 'Scrie ce vrei să creezi.' : 'Write what you want to make.' }, 400)
  const fan = !qm.team
  const now = Date.now()
  const keys = [deps.who, ...(deps.who === 'owner' ? [] : [`ip:${qm.ip}`])]
  const limited = keys.some((k) => qm.limiter.isLimited(k, now, QM_PER_DAY))
  if (qm.model && !limited) {
    for (const k of keys) qm.limiter.recordFailure(k, now)
    const picks = await pickWithModel(qm.model, tools, text, { fan, lang: qm.lang, signal: AbortSignal.timeout(QM_TIMEOUT_MS) })
    if (picks.length) return json({ picks, source: 'qm' }, 200)
  }
  const ids = wordPicks(tools, text, { fan })
  const picks = ids.map((id) => {
    const a = tools.find((t) => t.id === id)!
    return { id, reason: qm.lang === 'ro' ? RO[id] ?? a.summary : a.summary }
  })
  return json({ picks, source: 'cuvinte', ...(limited && qm.model ? { limited: true } : {}) }, 200)
}

/**
 * What anyone in the studio may ask the pod: the apps, their own runs (the pod scopes them by person) and the files of those runs.
 * Everything else (model downloads, the Hugging Face token, waking the GPU, the example marks) is the organiser's.
 */
export function everyoneMay(method: string, path: string[]): boolean {
  const [area, id, sub] = path
  const n = path.length
  if (method === 'GET') {
    if (n === 1) return area === 'apps' || area === 'gpu' || area === 'flags' || area === 'history'
    if (area === 'apps') return n === 3 && sub === 'workflow'
    if (area === 'history') return n === 2 || (n === 3 && sub === 'preview') || (n === 4 && sub === 'files')
    return false
  }
  if (method === 'POST') return (area === 'apps' && n === 3 && sub === 'run') || (area === 'history' && n === 3 && sub === 'cancel' && !!id)
  if (method === 'DELETE') return area === 'history' && n === 2
  return false
}

// the pod's state is asked of RunPod at most every few seconds, however many questions the UI sends meanwhile
let cached: { at: number; pod: PodView | null } | null = null
const FRESH_MS = 5000
export const forgetPod = () => { cached = null }
async function currentPod(deps: CreatieDeps, fresh = false): Promise<PodView | null> {
  if (!fresh && cached && Date.now() - cached.at < FRESH_MS) return cached.pod
  const { pod } = await podStatus(deps.env, deps.fetcher)
  cached = { at: Date.now(), pod }
  return pod
}

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
const failed = (error: unknown) => json({ error: error instanceof Error ? error.message : 'RunPod nu a răspuns.' }, 502)

// the pod and its runs are looked at when someone opens the GPU button, at most this often per server (the cron does it every minute anyway)
let lastSweep = 0
const SWEEP_EVERY_MS = 20_000
async function maybeSweep(w: CreatieWorld): Promise<void> {
  const now = w.now().getTime()
  if (now - lastSweep < SWEEP_EVERY_MS) return
  lastSweep = now
  try {
    if ((await sweep(w)).stopped) forgetPod()
  } catch { /* the cron tries again */ }
}
export const forgetSweep = () => { lastSweep = 0 }

const usdRound = (n: number) => Math.round(n * 100) / 100

/** What the GPU button shows besides the pod: the countdown, the cost so far, the requests, the estimates for the tool and the delegate. */
function podExtras(store: Store, viewer: CreatieViewer, pod: PodView | null, gpus: GpuChoice[], tool: string | null, now: Date) {
  const decision = pod?.status === 'ready' ? stopDecision(store, pod, now) : null
  const runs = pod ? allRuns(store).filter((r) => r.podId === pod.id) : []
  const hours = pod ? Math.max(0, now.getTime() - Date.parse(pod.since)) / 3_600_000 : 0
  const head = viewer.departmentId ? headPostOf(store, viewer.departmentId) : null
  const isHead = !!head && viewer.author === `post:${head.id}`
  return {
    canRequest: viewer.canRequest,
    canGenerate: !!viewer.gallery,
    stopsAt: decision && !decision.stop ? decision.stopsAt : decision?.stopsAt ?? null,
    holds: decision?.reason === 'activ' ? 'activ' : decision?.reason === 'salvare' ? 'salvare' : null,
    activeRuns: runs.filter((r) => r.state === 'activ').length,
    costSoFar: pod ? usdRound(hours * pod.pricePerHour) : 0,
    notSaved: viewer.seesAll ? allRuns(store).filter((r) => r.state === 'reusit' && !r.savedAt && r.saveFails >= MAX_SAVE_FAILS).map((r) => ({ id: r.id, tool: r.tool, error: r.saveError })) : [],
    requests: viewer.canStart ? requestsFor(store, viewer).map((r) => ({ id: r.id, byLabel: r.byLabel, tool: r.tool, createdAt: r.createdAt })) : [],
    myRequest: myRequest(store, viewer)?.createdAt ?? null,
    estimates: tool
      ? pod ? [estimateFor(store, tool, { id: pod.gpuId, price: pod.pricePerHour }, toolWarmOn(store, pod.id, tool))] : gpus.map((g) => estimateFor(store, tool, g, false))
      : [],
    delegate: isHead && viewer.departmentId
      ? {
          postId: delegateOf(store, viewer.departmentId)?.postId ?? null,
          options: [...store.posts.values()].filter((p) => p.department_id === viewer.departmentId && p.id !== head?.id).map((p) => ({ id: p.id, title: p.title })).sort((a, b) => a.title.localeCompare(b.title, 'ro')),
        }
      : null,
  }
}

/** `/api/studio/creatie/pod`: the GPU button. GET says what is connected (and, to those who may start one or ask for it, what can start); POST connects; DELETE disconnects. */
async function podRoute(request: Request, deps: CreatieDeps): Promise<Response> {
  const w = deps.galerie
  const canStart = w ? w.viewer.canStart : deps.canManage
  try {
    if (request.method === 'GET') {
      if (w) await maybeSweep(w)
      const pod = await currentPod(deps, true)
      const tool = new URL(request.url).searchParams.get('unealta')
      const showList = !pod && (canStart || !!w?.viewer.canRequest)
      const gpus = showList ? await listGpus(deps.env, deps.fetcher) : []
      const extra = w ? await w.run((store) => podExtras(store, w.viewer, pod, gpus, tool && /^[a-z0-9-]{1,60}$/.test(tool) ? tool : null, w.now())) : {}
      return json({ canManage: canStart, pod, gpus, ...extra, ...(canStart && !deps.env.RUNPOD_API_KEY ? { error: 'Cheia RunPod nu e setată pe server.' } : {}) })
    }
    if (!canStart) return json({ error: 'Doar cine are dreptul pornește sau oprește placa video. Poți cere pornirea.' }, 403)
    if (request.method === 'POST') {
      const { gpuId } = (await request.json().catch(() => ({}))) as { gpuId?: unknown }
      if (typeof gpuId !== 'string' || !gpuId) return json({ error: 'Alege o placă video.' }, 400)
      const pod = await startPod(deps.env, deps.fetcher, gpuId)
      forgetPod()
      if (w) await w.run((store) => closeRequests(store, w.now()))
      return json({ canManage: true, pod, gpus: [] })
    }
    if (request.method === 'DELETE') {
      if (w) {
        const force = new URL(request.url).searchParams.get('fortat') === '1'
        const r = await sweep(w, { stopNow: true, force })
        forgetPod()
        if (r.pod && !r.stopped) {
          if (r.decision?.reason === 'activ') return json({ error: 'O generare rulează acum. Oprește placa doar dacă renunți la ea.', holds: 'activ' }, 409)
          if (r.decision?.reason === 'salvare') return json({ error: 'Rezultatele nu s-au putut copia încă în galerie. Placa rămâne pornită ca să nu le pierzi. Încearcă din nou peste un minut.', holds: 'salvare' }, 409)
        }
        return json({ canManage: true, pod: null, gpus: [] })
      }
      await stopPod(deps.env, deps.fetcher)
      forgetPod()
      return json({ canManage: true, pod: null, gpus: [] })
    }
    return json({ error: 'not found' }, 404)
  } catch (error) {
    return failed(error)
  }
}

/** `galerie`, `galerie/<id>`: what the viewer may see, one file (a short-lived signed address), deleting one. */
async function galerieRoute(request: Request, path: string[], w: CreatieWorld): Promise<Response> {
  const id = path[1]
  if (path.length === 1 && request.method === 'GET') {
    const only = new URL(request.url).searchParams.get('g')
    const body = await w.run((store) => ({
      gallery: w.viewer.gallery,
      seesAll: w.viewer.seesAll,
      galleries: galleriesOf(store, w.viewer).map((g) => ({ ...g, label: galleryLabel(store, g.id) })),
      items: visibleItems(store, w.viewer, only).slice(0, 300).map((i) => ({
        id: i.id, gallery: i.gallery, tool: i.tool, name: i.name, kind: i.kind, mime: i.mime, bytes: i.bytes, createdAt: i.createdAt,
        url: `${CREATIE_BASE}/galerie/${encodeURIComponent(i.id)}`, mine: i.author === w.viewer.author || w.viewer.seesAll,
      })),
    }))
    return json(body)
  }
  if (path.length !== 2 || !id) return json({ error: 'not found' }, 404)
  if (request.method === 'GET') {
    const item = await w.run((store) => getItem(store, id))
    if (!item || !mayOpen(w.viewer, item.gallery)) return json({ error: 'not found' }, 404)
    const url = await w.blobs.signRead(item.blobKey, 600)
    return new Response(null, { status: 302, headers: { location: url, 'Cache-Control': 'private, max-age=300' } })
  }
  if (request.method === 'DELETE') {
    const item = await w.run((store) => mayDelete(store, w.viewer, id))
    if (!item) return json({ error: 'Nu poți șterge acest fișier.' }, 403)
    await w.blobs.remove(item.blobKey)
    await w.run((store) => dropItem(store, id))
    return json({ ok: true })
  }
  return json({ error: 'not found' }, 404)
}

/** `cerere`: ask for the GPU to be started. `delegat`: the head of a department picks who else may start it. */
async function cerereRoute(request: Request, path: string[], w: CreatieWorld): Promise<Response> {
  if (request.method !== 'POST') return json({ error: 'POST' }, 405)
  const body = (await request.json().catch(() => ({}))) as { tool?: unknown; postId?: unknown }
  if (path[0] === 'cerere') {
    if (!w.viewer.canRequest) return json({ error: 'Nu poți cere pornirea plăcii.' }, 403)
    const r = await w.run((store) => askToStart(store, w.viewer, typeof body.tool === 'string' ? body.tool : null, w.now()))
    return json({ ok: !!r, createdAt: r?.createdAt ?? null })
  }
  const dep = w.viewer.departmentId
  const done = await w.run((store) => {
    const head = dep ? headPostOf(store, dep) : null
    if (!dep || !head || w.viewer.author !== `post:${head.id}`) return 'refuz'
    if (body.postId === null || body.postId === '') { dropDelegate(store, dep); return 'ok' }
    const post = typeof body.postId === 'string' ? store.posts.get(body.postId) : undefined
    if (!post || post.department_id !== dep || post.id === head.id) return 'post'
    putDelegate(store, { departmentId: dep, postId: post.id, at: w.now().toISOString() })
    return 'ok'
  })
  if (done === 'refuz') return json({ error: 'Doar șeful departamentului alege cine mai pornește placa.' }, 403)
  if (done === 'post') return json({ error: 'Alege un post din departamentul tău.' }, 400)
  return json({ ok: true })
}

const PASS = ['content-type', 'content-length', 'content-range', 'accept-ranges', 'cache-control', 'content-disposition', 'last-modified', 'etag']
/** What a run makes and the page may show inline; anything else from the pod (HTML, SVG, scripts) only downloads. */
const INLINE = /^(image\/(png|jpeg|webp|gif)|video\/(mp4|webm|quicktime)|audio\/(mpeg|mp4|wav|x-wav|ogg|flac|webm))\b/

/** Every other question goes to the pod's studio when it is ready, with the passcode cookie; without a pod, the offline answers. */
export async function handleCreatie(request: Request, path: string[], deps: CreatieDeps): Promise<Response> {
  if (path[0] === 'pod' && path.length === 1) return podRoute(request, deps)
  if (path[0] === 'qm' && path.length === 1) return qmRoute(request, deps)
  const w = deps.galerie
  if (path[0] === 'galerie') return w ? galerieRoute(request, path, w) : json({ error: 'not found' }, 404)
  if ((path[0] === 'cerere' || path[0] === 'delegat') && path.length === 1) return w ? cerereRoute(request, path, w) : json({ error: 'not found' }, 404)
  if (!deps.canManage && !everyoneMay(request.method, path)) return json({ error: 'Doar organizatorul poate face asta.' }, 403)
  const isRun = request.method === 'POST' && path[0] === 'apps' && path[2] === 'run' && path.length === 3
  if (w && isRun) {
    if (!w.viewer.gallery) return json({ error: 'Intră cu contul tău ca să generezi. Rezultatele se salvează în galeria ta.' }, 403)
    if (!w.viewer.swapTools && SWAP_IDS.includes(path[1])) return json({ error: 'Unealta aceasta nu e disponibilă pentru contul tău.' }, 403)
  }
  const noSwaps = !!w && !w.viewer.swapTools
  const pod = await currentPod(deps).catch(() => null)
  if (pod?.status !== 'ready') {
    const r = offlineAnswer(request.method, path)
    const body = noSwaps && path.length === 1 && path[0] === 'apps' && r.status === 200 ? withoutSwaps(r.body as { apps?: unknown }) : r.body
    return Response.json(body, { status: r.status, headers: { 'Cache-Control': r.status === 200 ? 'private, max-age=60' : 'no-store' } })
  }
  const url = new URL(request.url)
  const target = `${podUrl(pod.id)}/api/${path.map(encodeURIComponent).join('/')}${url.search}`
  const passcode = deps.env.CREATIE_POD_KEY ?? ''
  const forward: Record<string, string> = { cookie: `${podCookie(passcode)}; ${visitorCookie(passcode, deps.who)}` }
  for (const h of ['content-type', 'range', 'accept']) {
    const v = request.headers.get(h)
    if (v) forward[h] = v
  }
  const hasBody = request.method !== 'GET' && request.method !== 'HEAD'
  let res: Response
  try {
    res = await deps.fetcher(target, { signal: AbortSignal.any([request.signal, AbortSignal.timeout(120000)]), method: request.method, headers: forward, body: hasBody ? request.body : undefined, cache: 'no-store', ...(hasBody ? { duplex: 'half' } : {}) } as RequestInit)
  } catch (error) {
    return failed(error)
  }
  const out = new Headers()
  for (const h of PASS) {
    const v = res.headers.get(h)
    if (v) out.set(h, v)
  }
  if ((res.headers.get('content-type') ?? '').includes('application/json')) {
    out.delete('content-length')
    const raw = await res.text()
    if (w && res.ok) await noteRun(request.method, path, raw, w, pod)
    let text = rewriteApiPaths(raw)
    // the pod's own catalog gets the same names, top and categories as the offline one
    if (request.method === 'GET' && path.length === 1 && path[0] === 'apps' && res.ok) {
      try {
        const cat = decorateCatalog(JSON.parse(text))
        text = JSON.stringify(noSwaps ? withoutSwaps(cat) : cat)
      } catch { /* not a catalog: passed on as it came */ }
    }
    return new Response(text, { status: res.status, headers: out })
  }
  // a file from the pod is never a page of ours: no sniffing, no scripts, and only media shows inline
  out.set('x-content-type-options', 'nosniff')
  out.set('content-security-policy', "sandbox; default-src 'none'")
  if (!INLINE.test(res.headers.get('content-type') ?? '')) out.set('content-disposition', 'attachment')
  return new Response(res.body, { status: res.status, headers: out })
}

/**
 * The ledger follows what passes through: a run the pod accepted is noted with who made it and where it goes; a run the page asks
 * about is updated, and when it has just finished well its files are copied into the gallery after the answer is sent.
 */
async function noteRun(method: string, path: string[], raw: string, w: CreatieWorld, pod: PodView): Promise<void> {
  const isRun = method === 'POST' && path[0] === 'apps' && path[2] === 'run' && path.length === 3
  const isOne = method === 'GET' && path[0] === 'history' && path.length === 2
  if (!isRun && !isOne) return
  let entry: PodEntry
  try { entry = JSON.parse(raw) as PodEntry } catch { return }
  if (!entry || typeof entry.id !== 'string') return
  const now = w.now()
  const run = await w.run((store) => (isRun
    ? recordRun(store, entry, w.viewer, { podId: pod.id, gpuId: pod.gpuId, pricePerHour: pod.pricePerHour }, now)
    : updateRun(store, entry, now)))
  if (run && run.state === 'reusit' && !run.savedAt && run.saveFails < MAX_SAVE_FAILS) {
    const job = () => saveRun(w, pod, run.id)
    if (w.later) w.later(job)
    else await job()
  }
}
