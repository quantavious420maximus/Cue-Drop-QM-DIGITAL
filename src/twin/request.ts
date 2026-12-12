import { cache } from 'react'
import { after } from 'next/server'
import { ReadOnlyError } from '../domain/ops/read-only'
import { StoreConflictError, StoreUnavailableError, type RemoteStore } from '../domain/remote-store'
import { isolatedView } from '../domain/snapshot'
import { changesOf, type Store } from '../domain/store'
import { dataSourceOf } from '../domain/ingest/config'
import { loadLiveFeed, setLiveFeed } from '../domain/ingest/feed'
import { currentAccess } from '../lib/session'
import { currentFlags, recordFail, syncFlags } from '../lib/ops-runtime'
import { runHoldingStore } from '../lib/store-lock'
import { getRemoteStore, getTwinStore } from './context'
import { getEventSink } from './ingest-context'

export { ReadOnlyError }

/** Reads the events the live source needs, once per request and only when the live source is chosen (one second of sharing between polls). */
const withFeed = async (store: Store): Promise<Store> => {
  // no clock is read unless the live source is chosen: a page that is prerendered must not call `new Date()`
  if (dataSourceOf(store) === 'live') await loadLiveFeed(store, getEventSink(), new Date(), 1000)
  else setLiveFeed(store, null)
  return store
}

/** Whether the session of this request is one a role holds (an organiser, a post, a client...) and not the owner's password session. Outside a request there is none. */
async function isRoleSession(): Promise<boolean> {
  try {
    return (await currentAccess())?.kind === 'role'
  } catch {
    return false
  }
}

/** True when read-only mode is on and the caller is a role session: the one case in which a request may not change the data. Only asks who calls when the mode is on. */
const writesDenied = async (): Promise<boolean> => currentFlags().read_only && (await isRoleSession())

/**
 * Every server action, GraphQL request and cron call that reads or changes data goes through this one helper.
 * With the file or memory store it is just `job(store)`. With the remote store (SCENA_STORE=supabase) it brings the
 * working copy up to date first, saves it after, and on a version conflict reloads and runs the job once more.
 * The job holds the store: it must not wait on a model, a voice service or any other slow call (the model client refuses to run inside it).
 * In read-only mode a role session's changes are thrown away and `ReadOnlyError` is thrown; the owner's are saved as always.
 */
export async function withStoreOn<T>(remote: RemoteStore | null, job: (store: Store) => Promise<T> | T): Promise<T> {
  const run = (store: Store): Promise<T> =>
    runHoldingStore(async () => {
      syncFlags(store)
      return job(await withFeed(store))
    })
  try {
    if (remote) return await remote.run(run, { denyWrites: writesDenied })
    const store = getTwinStore()
    syncFlags(store)
    if (!(await writesDenied())) return await run(store)
    // Never mutate the shared file-backed store, even briefly: its save microtask can run before the job returns.
    const view = isolatedView(store)
    const changes = changesOf(view)
    const value = await run(view)
    if (changesOf(view) !== changes) throw new ReadOnlyError()
    return value
  } catch (error) {
    if (error instanceof StoreConflictError) recordFail('store', 'conflict')
    throw error
  }
}

export function withStore<T>(job: (store: Store) => Promise<T> | T): Promise<T> {
  return withStoreOn(getRemoteStore(), job)
}

/**
 * The store for a page that mostly reads. With the remote store it is brought up to date; anything the render
 * happens to write (an offer shown for the first time) is saved after the response, except in read-only mode for a role session.
 */
export async function readStoreOn(remote: RemoteStore | null): Promise<Store> {
  const store = remote ? await remote.read() : getTwinStore()
  syncFlags(store)
  if (await writesDenied()) return withFeed(isolatedView(store))
  if (!remote) return withFeed(store)
  await withFeed(store)
  try {
    after(() => remote.flush())
  } catch {
    // not inside a request (a test, a script): nothing to schedule
  }
  return store
}

// React discards this cache after each server render. Writes always use withStore.
export const readStore = cache((): Promise<Store> => readStoreOn(getRemoteStore()))

/** The answer for a failure of the remote store, or null for any other error. */
export function storeErrorResponse(error: unknown): Response | null {
  if (error instanceof ReadOnlyError) return Response.json({ errors: [{ message: error.message, extensions: { code: 'READ_ONLY' } }] }, { status: 423 })
  if (error instanceof StoreConflictError) return Response.json({ errors: [{ message: error.message }] }, { status: 409 })
  if (error instanceof StoreUnavailableError) return Response.json({ errors: [{ message: error.message }] }, { status: 503 })
  return null
}
