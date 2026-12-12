import { prepareHardEvening } from '../domain/scenarii/seara-grea'
import { dataSourceOf } from '../domain/ingest/config'
import { isOn } from '../domain/ops/switches'
import { join } from 'node:path'
import { listProducts } from '../domain/catalog'
import { createSeededStore, seedEverything } from '../domain/demo-data'
import { createFileStore } from '../domain/file-store'
import { seedJuridic } from '../domain/juridic/seed'
import { FileBackups, MemoryBackups, type BackupStore } from '../domain/ops/backup'
import { RemoteStore, remoteConfigFromEnv } from '../domain/remote-store'
import { recordFail, recordJournal, recordOk, recordWrite } from '../lib/ops-runtime'
import type { Store } from '../domain/store'
import { seedProgramme } from '../domain/control/programme'
import { seedStructura } from '../domain/structura/seed'
import { seedFinanciar } from '../domain/financiar/seed'
import { seedMesaje } from '../domain/mesaje/seed'
import { seedFrontrow } from '../domain/frontrow/seed'
import { ticketing } from '../domain/platform'

export { createSeededStore, DEMO_COUPON, DEMO_FAN_ID } from '../domain/demo-data'

const KEY = Symbol.for('scena.twin.store')
const REMOTE = Symbol.for('scena.twin.remote')
type WithStore = typeof globalThis & { [KEY]?: Store; [REMOTE]?: RemoteStore }

/**
 * The remote store (SCENA_STORE=supabase), or null for the file and memory stores. One per server process.
 * Nothing but `withStore` and `readStore` (in request.ts) should use it directly: they keep it up to date and save it.
 */
export function getRemoteStore(): RemoteStore | null {
  const g = globalThis as WithStore
  if (g[REMOTE]) return g[REMOTE]
  const config = remoteConfigFromEnv(process.env)
  if (!config) return null
  g[REMOTE] = new RemoteStore(
    { ...config, observe: { ok: () => recordOk('store'), fail: (c) => recordFail('store', c), wrote: () => recordWrite(), journal: (o) => recordJournal(o) } },
    (store, now) => {
      createSeededStore(store, now)
      seedEverything(store, now)
      startPeakDemo(store, now)
    },
    () => new Date(),
    (store, now) => {
      seedStructura(store, now) // a row saved before this structure gets it (and loses the old one) when it is read
      seedProgramme(store) // and the real programme, when it is older than this version
      seedFinanciar(store) // and the contractors, contracts, invoices and budgets, when they are older than this version
      seedMesaje(store) // and the conversations and handoffs, when they are older than this version
      seedFrontrow(store, now) // and Frontrow, when the row was saved before it existed
    },
  )
  return g[REMOTE]
}

const BACKUPS = Symbol.for('scena.twin.backups')
type WithBackups = typeof globalThis & { [BACKUPS]?: BackupStore }

/**
 * The folder of the file store and of its copies: `.data` of the working folder, or the folder named by `SCENA_DATA_DIR` (plan B on the laptop keeps its own
 * copy of the data in a folder of its own, so the developer's `.data/store.json` is never read or written by it).
 */
export const dataDir = (env: Record<string, string | undefined> = process.env): string => ((env.SCENA_DATA_DIR ?? '').trim() !== '' ? (env.SCENA_DATA_DIR as string).trim() : join(process.cwd(), '.data'))

/** Whether this server keeps its store in a file (the laptop's plan B) and not only in memory (a test, the e2e run, SCENA_PERSIST=0). */
export const persistsToFile = (): boolean => process.env.NODE_ENV !== 'test' && process.env.SCENA_PERSIST !== '0'

/**
 * Where the copy made before a reset is kept: as rows of the same table with the remote store, as files next to `.data/store.json` with the file store,
 * in memory otherwise. The newest three, wherever.
 */
export function getBackups(): BackupStore {
  const remote = getRemoteStore()
  if (remote) return remote.backups
  const g = globalThis as WithBackups
  g[BACKUPS] ??= persistsToFile() ? new FileBackups(join(dataDir(), 'backups')) : new MemoryBackups()
  return g[BACKUPS]
}

/** What kind of store this server has and which row it uses, for the status page. */
export function storeBackend(): { backend: 'supabase' | 'file' | 'memory'; row: string } {
  const remote = getRemoteStore()
  if (remote) return { backend: 'supabase', row: remote.rowName }
  return { backend: persistsToFile() ? 'file' : 'memory', row: '-' }
}

/**
 * One seeded store per server process (kept on globalThis so dev reloads and route bundles share it).
 * With the remote store this is its working copy: pages and routes must reach it through `readStore` / `withStore`,
 * which bring it up to date first and save it after.
 */
export function getTwinStore(): Store {
  const remote = getRemoteStore()
  if (remote) return remote.store
  const g = globalThis as WithStore
  g[KEY] ??= openTwinStore()
  startPeakDemo(g[KEY], new Date())
  return g[KEY]
}

/** Persisted at app/.data/store.json (or in SCENA_DATA_DIR), except in tests or when SCENA_PERSIST=0. An empty or unreadable file is seeded afresh. Demo buyers are added at first start. */
export function openTwinStore(): Store {
  const store = openBaseStore()
  const now = new Date()
  seedEverything(store, now)
  return store
}

// Start once per untouched demo, never reset a shared session when another viewer arrives.
export function startPeakDemo(store: Store, now: Date) {
  if (store.control.size || store.teren.size || dataSourceOf(store) !== 'simulator' ||
      isOn(store, 'clock_paused') || isOn(store, 'read_only')) return
  prepareHardEvening(store, now)
}

function openBaseStore(): Store {
  if (process.env.NODE_ENV === 'test' || process.env.SCENA_PERSIST === '0') return createSeededStore()
  const store = createFileStore(join(dataDir(), 'store.json'))
  if (ticketing(store).productCount() === 0) return createSeededStore(store)
  seedJuridic(store, new Date()) // a store saved before Juridic existed gets the two invented documents
  return store
}

export function productCount(store: Store): number {
  return listProducts(store).length
}
