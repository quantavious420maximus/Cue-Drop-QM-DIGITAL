import { recordFail, recordOk } from './ops-runtime'
import { serviceFetch } from './service-fetch'
import { createHmac } from 'node:crypto'

/**
 * The RunPod GPU behind Creație: which cards can start now, the one pod of ours (by name), starting and deleting it.
 * The pod runs the studio's open-source image (github.com/neuregex/freefield, MIT) with the models volume mounted, and
 * keeps strangers out with a passcode; the browser never talks to it, our route does (`lib/creatie.ts`).
 */
export interface PodEnv {
  RUNPOD_API_KEY?: string
  /** the pod's passcode: only our server knows it */
  CREATIE_POD_KEY?: string
  /** the RunPod global volume that holds the models (any data center) */
  CREATIE_VOLUME_ID?: string
  /** only with a network volume instead: its data center, where every pod must start */
  CREATIE_DATA_CENTER?: string
  /** for the few models whose license asks for a Hugging Face account */
  HF_TOKEN?: string
}

export const POD_NAME = 'cue-drop-creatie'
const API = 'https://api.runpod.io/v2'
const IMAGE = 'ghcr.io/neuregex/freefield:latest'
// the models live on a global volume (object storage, mountable from every data center) where the image looks for them;
// the first load of a model in a session is slow (measured 4-10 MB/s), later runs on the same pod reuse it
const MODELS_PATH = '/workspace/freefield/models'
const DEFAULT_VOLUME = 'cmxarl0h4000007gz1fqw29j2'
const MIN_GB = 24

export interface GpuChoice { id: string; name: string; memory: number; price: number; availability: 'HIGH' | 'MEDIUM' | 'LOW' }
export interface PodView { id: string; gpuId: string; gpuName: string; status: 'starting' | 'ready' | 'stopping'; pricePerHour: number; since: string }

interface CatalogGpu { id: string; manufacturer: string; memory: number; availability?: string; price?: { secure?: number }; dataCenters?: { id: string; availability?: string }[] }
interface RunpodPod { id: string; name: string; status: string; gpu?: { id: string }; cost?: number; createdAt?: string; startedAt?: string | null }

export const gpuName = (id: string): string => id.replace(/^NVIDIA /, '').replace(/^GeForce /, '')

const FREE = ['HIGH', 'MEDIUM', 'LOW']
/** Pods start anywhere with the global volume; only a network volume pins them to its data center. */
export const dataCenterOf = (env: PodEnv): string | undefined => env.CREATIE_DATA_CENTER || undefined

/** NVIDIA cards with room for the apps (24 GB and up), whole cards only (no MIG slices), that RunPod can start now (in the given data center, if any): cheapest first. */
export function gpuChoices(catalog: { gpus: CatalogGpu[] }, dataCenter?: string): GpuChoice[] {
  return catalog.gpus
    .map((g) => ({ g, here: dataCenter ? g.dataCenters?.find((d) => d.id === dataCenter)?.availability : g.availability }))
    .filter(({ g, here }) => g.manufacturer === 'NVIDIA' && g.memory >= MIN_GB && !/\bMIG\b/.test(g.id) && (g.price?.secure ?? 0) > 0 && FREE.includes(here ?? ''))
    .map(({ g, here }) => ({ id: g.id, name: gpuName(g.id), memory: g.memory, price: g.price?.secure as number, availability: here as GpuChoice['availability'] }))
    .sort((a, b) => a.price - b.price || b.memory - a.memory)
}

export function podBody(gpuId: string, env: PodEnv): Record<string, unknown> {
  return {
    name: POD_NAME,
    cloud: 'SECURE',
    image: IMAGE,
    disk: 40,
    ports: ['3000/http'],
    gpu: { id: gpuId, count: 1, minCudaVersion: '13.0' },
    ...(dataCenterOf(env)
      ? { dataCenterIds: [dataCenterOf(env)], mounts: { network: [{ volumeId: env.CREATIE_VOLUME_ID as string, path: '/workspace' }] } }
      : { mounts: { global: [{ volumeId: env.CREATIE_VOLUME_ID || DEFAULT_VOLUME, path: MODELS_PATH }] } }),
    env: {
      FREEFIELD_PASSCODE: env.CREATIE_POD_KEY ?? '',
      // every pack: the volume has them, so a start fetches only what is missing
      FREEFIELD_PACKS: 'all',
      ...(env.HF_TOKEN ? { HF_TOKEN: env.HF_TOKEN } : {}),
    },
  }
}

export const podUrl = (id: string): string => `https://${id}-3000.proxy.runpod.net`
/** The cookie the studio image asks for: a keyed hash of the passcode (server/guard.ts), never the passcode. */
export const podCookie = (passcode: string): string => `ff_key=${createHmac('sha256', passcode).update('freefield-visitor').digest('hex')}`
/** Who is asking, for the pod: its own id per person (server/guard.ts reads `ff_vid`), so each one sees only their runs. Keyed with the passcode, so it cannot be guessed. */
export const visitorCookie = (passcode: string, who: string): string => `ff_vid=${createHmac('sha256', passcode).update(`visitor:${who}`).digest('hex').slice(0, 32)}`
/** Paths the pod writes into its answers (`/api/history/...`) point at our route instead. */
export const rewriteApiPaths = (text: string): string => text.replace(/"\/api\//g, '"/api/studio/creatie/')

const headers = (env: PodEnv) => ({ Authorization: `Bearer ${env.RUNPOD_API_KEY}`, 'Content-Type': 'application/json' })

async function runpod<T>(env: PodEnv, fetcher: typeof fetch, path: string, init: RequestInit = {}): Promise<T> {
  const res = await serviceFetch('runpod', fetcher, `${API}${path}`, { ...init, headers: headers(env), cache: 'no-store' }, 8000)
  if (!res.ok) throw new Error(`RunPod HTTP ${res.status}`)
  try {
    const data = res.status === 204 ? null : await res.json()
    if (path === '/pods' && !init.method && !Array.isArray(data?.pods)) throw new Error('Răspuns RunPod invalid.')
    if (path.startsWith('/catalog/') && !Array.isArray(data?.gpus)) throw new Error('Catalog RunPod invalid.')
    recordOk('runpod')
    return data as T
  } catch (error) {
    recordFail('runpod', 'other')
    throw error
  }
}

async function ourPod(env: PodEnv, fetcher: typeof fetch): Promise<RunpodPod | null> {
  const { pods } = await runpod<{ pods: RunpodPod[] }>(env, fetcher, '/pods')
  // A stopped disk can remain listed indefinitely. Never select it for deletion
  // or let it hide a newer active pod with the same name.
  return pods.find((p) => p.name === POD_NAME && p.status !== 'TERMINATED' && p.status !== 'EXITED') ?? null
}

/** Does the studio on the pod answer yet? (The image takes a few minutes to pull and start.) */
async function answers(id: string, env: PodEnv, fetcher: typeof fetch): Promise<boolean> {
  try {
    const res = await fetcher(`${podUrl(id)}/api/gpu`, { headers: { cookie: podCookie(env.CREATIE_POD_KEY ?? '') }, cache: 'no-store', signal: AbortSignal.timeout(4000) })
    return res.ok && (res.headers.get('content-type') ?? '').includes('json')
  } catch {
    return false
  }
}

const view = (p: RunpodPod, status: PodView['status']): PodView => ({
  id: p.id, gpuId: p.gpu?.id ?? '', gpuName: gpuName(p.gpu?.id ?? 'GPU'), status, pricePerHour: p.cost ?? 0, since: p.startedAt || p.createdAt || new Date(0).toISOString(),
})

export async function podStatus(env: PodEnv, fetcher: typeof fetch = fetch): Promise<{ pod: PodView | null }> {
  if (!env.RUNPOD_API_KEY) return { pod: null }
  const p = await ourPod(env, fetcher)
  if (!p) return { pod: null }
  if (p.status === 'ERROR') return { pod: view(p, 'stopping') }
  return { pod: view(p, p.status === 'RUNNING' && (await answers(p.id, env, fetcher)) ? 'ready' : 'starting') }
}

const gpuCatalog = new WeakMap<typeof fetch, { key: string; until: number; result: Promise<GpuChoice[]> }>()

export async function listGpus(env: PodEnv, fetcher: typeof fetch = fetch): Promise<GpuChoice[]> {
  if (!env.RUNPOD_API_KEY) return []
  const key = createHmac('sha256', env.RUNPOD_API_KEY).update(dataCenterOf(env) ?? '').digest('hex')
  const cached = gpuCatalog.get(fetcher)
  if (cached?.key === key && cached.until > Date.now()) return cached.result
  const result = runpod<{ gpus: CatalogGpu[] }>(env, fetcher, '/catalog/gpus?include=AVAILABILITY&product=POD&minCudaVersion=13')
    .then(catalog => gpuChoices(catalog, dataCenterOf(env)))
  gpuCatalog.set(fetcher, { key, until: Date.now() + 120000, result })
  try { return await result } catch (error) {
    if (gpuCatalog.get(fetcher)?.result === result) gpuCatalog.delete(fetcher)
    throw error
  }
}

export async function startPod(env: PodEnv, fetcher: typeof fetch, gpuId: string): Promise<PodView> {
  if (!env.RUNPOD_API_KEY || !env.CREATIE_POD_KEY) throw new Error('Cheia RunPod sau parola podului nu e setată pe server.')
  if (await ourPod(env, fetcher)) throw new Error('E deja conectată o placă video. Deconecteaz-o întâi.')
  gpuCatalog.delete(fetcher) // Recheck actual capacity before a billable action.
  if (!(await listGpus(env, fetcher)).some((g) => g.id === gpuId)) throw new Error('Placa aceasta nu e liberă acum pe RunPod. Alege alta.')
  const p = await runpod<RunpodPod>(env, fetcher, '/pods', { method: 'POST', body: JSON.stringify(podBody(gpuId, env)) })
  return view(p, 'starting')
}

export async function stopPod(env: PodEnv, fetcher: typeof fetch = fetch): Promise<void> {
  if (!env.RUNPOD_API_KEY) return
  const p = await ourPod(env, fetcher)
  if (p) await runpod(env, fetcher, `/pods/${encodeURIComponent(p.id)}`, { method: 'DELETE' })
}
