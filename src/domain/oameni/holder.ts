import type { Store } from '../store'
import { oameniState } from './state'

/**
 * Who holds a post, for a screen: the person the organiser put on it (the newest one who still has access), else the invented holder of the
 * structure. `real` says which, so a screen can keep the „inventat” note for the demo holders only. Reads only.
 */
export function holderName(store: Store, postId: string): { name: string; real: boolean } {
  const person = oameniState(store).people.find((p) => p.post_id === postId && p.revoked_at === null)
  if (person) return { name: person.name, real: true }
  return { name: store.posts.get(postId)?.holder ?? '', real: false }
}
