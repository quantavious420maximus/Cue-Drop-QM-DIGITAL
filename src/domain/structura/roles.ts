import type { Store } from '../store'
import type { Post } from './types'

/** The first post with exactly this title, at `workPointId` when it is given, else wherever it stands (the command building first). */
export function findPost(store: Store, title: string, workPointId?: string): Post | null {
  let found: Post | null = null
  for (const p of store.posts.values()) {
    if (p.title !== title) continue
    if (workPointId !== undefined) {
      if (p.work_point_id === workPointId) return p
      continue
    }
    if (p.work_point_id === 'central') return p
    found ??= p
  }
  return found
}

/**
 * The id of the post with this title, or `fallback` when the store has no structure (a store of a test, or one not upgraded yet).
 * The fallback is the id the document gives the post, so a record written before the structure arrives still points at the right place.
 */
export const postIdOf = (store: Store, title: string, fallback: string, workPointId?: string): string => findPost(store, title, workPointId)?.id ?? fallback
