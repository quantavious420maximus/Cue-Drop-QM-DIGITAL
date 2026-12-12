import type { Store } from '../../domain/store'
import { withStore } from '../../twin/request'

/**
 * Frontrow's writes go through Scena's one store (`withStore`), one at a time inside this server: a job reads the state, may wait for the
 * hash of a code, and writes back, so two requests must not be between "read" and "write" together. (With the remote store `withStore` also
 * retries on a version conflict.)
 */
const KEY = Symbol.for('scena.frontrow.queue')
type Queued = typeof globalThis & { [KEY]?: Promise<unknown> }

export function withFrontrow<T>(job: (store: Store) => Promise<T> | T): Promise<T> {
  const g = globalThis as Queued
  const run = (g[KEY] ?? Promise.resolve()).then(() => withStore(job))
  g[KEY] = run.catch(() => undefined)
  return run
}
