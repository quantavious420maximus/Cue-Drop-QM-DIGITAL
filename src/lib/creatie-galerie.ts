import { galleryItem } from '../domain/creatie/gallery'
import { activeRuns, loseRun, markSaved, markSaveFailed, MAX_SAVE_FAILS, stopDecision, unsavedRuns, updateRun, type PodEntry, type StopDecision } from '../domain/creatie/runs'
import { getRun, putItem, putRun } from '../domain/creatie/store'
import type { CreatieRun, GalleryItem } from '../domain/creatie/types'
import type { StoreRun } from '../domain/store'
import { podCookie, podStatus, podUrl, stopPod, visitorCookie, type PodEnv, type PodView } from './creatie-pod'
import type { BlobStore } from './studio-blob'

/**
 * The gallery's work outside the store: copying a finished run's files from the GPU into storage, and the sweep that keeps the ledger
 * in step with the pod and stops it when it has been idle long enough. The store is held only for short jobs; downloads and uploads
 * happen between them.
 */
export interface GalerieDeps {
  env: PodEnv
  fetcher: typeof fetch
  run: StoreRun
  blobs: BlobStore
  now: () => Date
}

const MIME = /^[a-z]+\/[a-z0-9.+-]+/i
const cookiesFor = (env: PodEnv, who: string) => `${podCookie(env.CREATIE_POD_KEY ?? '')}; ${visitorCookie(env.CREATIE_POD_KEY ?? '', who)}`

/** One run's history entry, asked of the pod as the person who made it; null when the pod no longer has it. */
async function readEntry(deps: GalerieDeps, pod: PodView, run: CreatieRun): Promise<PodEntry | null | 'error'> {
  try {
    const res = await deps.fetcher(`${podUrl(pod.id)}/api/history/${encodeURIComponent(run.id)}`, { headers: { cookie: cookiesFor(deps.env, run.who) }, cache: 'no-store', signal: AbortSignal.timeout(8000) })
    if (res.status === 404) return null
    if (!res.ok) return 'error'
    return (await res.json()) as PodEntry
  } catch {
    return 'error'
  }
}

/** Copies every output of a finished run into storage, then notes the gallery items and the run as saved. Idempotent. Returns the items, or the error. */
export async function saveRun(deps: GalerieDeps, pod: PodView, runId: string): Promise<{ ok: true; items: GalleryItem[] } | { ok: false; error: string }> {
  const run = await deps.run((store) => getRun(store, runId))
  if (!run || run.state !== 'reusit' || run.savedAt) return { ok: true, items: [] }
  const items: GalleryItem[] = []
  try {
    for (const out of run.outputs) {
      const res = await deps.fetcher(`${podUrl(pod.id)}/api/history/${encodeURIComponent(run.id)}/files/${encodeURIComponent(out.file)}`, {
        headers: { cookie: cookiesFor(deps.env, run.who) }, cache: 'no-store', signal: AbortSignal.timeout(60_000),
      })
      if (!res.ok) throw new Error(`Placa a răspuns ${res.status} pentru ${out.file}.`)
      const mime = (res.headers.get('content-type') ?? '').match(MIME)?.[0]?.toLowerCase() ?? 'application/octet-stream'
      const bytes = new Uint8Array(await res.arrayBuffer())
      const item = galleryItem(run, out, { mime, bytes: bytes.length }, deps.now())
      await deps.blobs.upload(item.blobKey, bytes, mime)
      items.push(item)
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Copierea în galerie nu a reușit.'
    await deps.run((store) => markSaveFailed(store, run.id, message))
    return { ok: false, error: message }
  }
  await deps.run((store) => {
    for (const i of items) putItem(store, i)
    markSaved(store, run.id, deps.now())
  })
  return { ok: true, items }
}

export interface SweepResult {
  pod: PodView | null
  decision: StopDecision | null
  saved: number
  failed: number
  stopped: boolean
}

/**
 * The cron's work, also done now and then when someone looks at the GPU button: read every run still going (as its owner), copy what
 * finished, and stop the pod once nothing runs, everything is saved and it has been idle for the set time. With `stopNow` (the stop
 * button) it saves first and stops without waiting for the idle time; a run still going holds it unless `force`.
 */
export async function sweep(deps: GalerieDeps, opts: { stopNow?: boolean; force?: boolean } = {}): Promise<SweepResult> {
  const { pod } = await podStatus(deps.env, deps.fetcher)
  const now = deps.now()
  if (!pod) {
    // no pod: what was going cannot finish, and what was not saved cannot be any more
    await deps.run((store) => {
      for (const r of activeRunsAll(store)) loseRun(store, r.id, now)
      for (const r of unsavedRuns(store)) putRun(store, { ...r, saveFails: MAX_SAVE_FAILS, saveError: 'Placa video a fost oprită înainte de salvare.' })
    })
    return { pod: null, decision: null, saved: 0, failed: 0, stopped: false }
  }
  if (pod.status !== 'ready') return { pod, decision: null, saved: 0, failed: 0, stopped: false }

  const going = await deps.run((store) => activeRuns(store, pod.id))
  for (const run of going) {
    const entry = await readEntry(deps, pod, run)
    if (entry === 'error') continue
    await deps.run((store) => (entry ? updateRun(store, entry, deps.now()) : loseRun(store, run.id, deps.now())))
  }
  const waiting = await deps.run((store) => unsavedRuns(store))
  let saved = 0
  let failed = 0
  for (const run of waiting) {
    if (run.podId !== pod.id) {
      await deps.run((store) => putRun(store, { ...run, saveFails: MAX_SAVE_FAILS, saveError: 'Rularea era pe o placă care nu mai există.' }))
      failed++
      continue
    }
    const r = await saveRun(deps, pod, run.id)
    if (r.ok) saved++
    else failed++
  }
  const decision = await deps.run((store) => stopDecision(store, pod, deps.now()))
  const mayStop = opts.stopNow ? decision.reason !== 'salvare' && (decision.reason !== 'activ' || !!opts.force) : decision.stop
  if (mayStop) {
    await stopPod(deps.env, deps.fetcher)
    if (opts.force) await deps.run((store) => { for (const r of activeRuns(store, pod.id)) loseRun(store, r.id, deps.now()) })
  }
  return { pod, decision, saved, failed, stopped: mayStop }
}

const activeRunsAll = (store: Parameters<typeof unsavedRuns>[0]): CreatieRun[] => {
  const out: CreatieRun[] = []
  for (const r of store.creatie.values()) if (r.kind === 'run' && r.value.state === 'activ') out.push(r.value)
  return out
}
