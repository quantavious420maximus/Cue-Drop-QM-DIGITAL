import { newLimiters, realClaude, type QmDeps, type QmEnv } from './qm-server'
import { loadRevenueFeed } from '../domain/bani/feed'
import { getEventSink } from '../twin/ingest-context'
import { readStore, withStore } from '../twin/request'

/** A read for QM: the store, with the day's payments when the live source is chosen, so the money tools answer from the same events as the pages. */
async function readForQm() {
  const store = await readStore()
  await loadRevenueFeed(store, getEventSink(), new Date())
  return store
}

const KEY = Symbol.for('scena.qm.limiters')
type WithLimiters = typeof globalThis & { [KEY]?: QmDeps['limiters'] }

/** The real dependencies of the QM routes. The limits live on `globalThis`, so every route bundle of one server instance counts together. */
export function qmDeps(): QmDeps {
  const g = globalThis as WithLimiters
  g[KEY] ??= newLimiters()
  return { env: process.env as QmEnv, now: () => new Date(), withStore, readStore: readForQm, claudeFor: realClaude, fetch, engineFirst: true, limiters: g[KEY] }
}
