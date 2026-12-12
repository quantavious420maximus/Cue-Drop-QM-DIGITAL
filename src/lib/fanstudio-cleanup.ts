import type { Store } from '../domain/store'
import { expiredKeys, markRemoved } from '../domain/fanstudio/submissions'
import type { BlobStore } from './studio-blob'

/** Deletes these files; returns the keys that really went (a failure is tried again on the next run). */
export async function removeKeys(blobs: BlobStore, keys: readonly string[]): Promise<string[]> {
  const done: string[] = []
  for (const key of keys) {
    try {
      await blobs.remove(key)
      done.push(key)
    } catch {
      // tried again on the next run
    }
  }
  return done
}

/** The whole clean-up on one store (tests, local): list, delete, note. The cron route does the same in two short store jobs around the deletes. */
export async function removeExpired(store: Store, blobs: BlobStore, now: Date): Promise<number> {
  const done = await removeKeys(blobs, expiredKeys(store, now))
  markRemoved(store, done)
  return done.length
}
