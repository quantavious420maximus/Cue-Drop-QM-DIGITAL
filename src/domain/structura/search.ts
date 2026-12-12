import type { Store } from '../store'
import type { Department, Post } from './types'

export const SEARCH_MIN = 2
export const SEARCH_LIMIT = 40

export interface SearchResult {
  /** What was looked for, trimmed. Empty (or too short) finds nothing. */
  text: string
  posts: Post[]
  departments: Department[]
  /** More posts matched than are listed. */
  truncated: boolean
}

/** Lower case, without diacritics: „Cătălin” is found by „catalin”. */
export function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
}

/**
 * Looks over the holder names, the titles of the posts and the departments (by name or by number). A department that is switched off
 * is found but its posts are not listed: they are not on the ground.
 */
export function search(store: Store, text: string): SearchResult {
  const q = fold(String(text ?? '').trim())
  const empty: SearchResult = { text: q, posts: [], departments: [], truncated: false }
  if (q.length < SEARCH_MIN) return empty
  const departments = [...store.departments.values()].filter((d) => fold(`${d.code} ${d.name}`).includes(q))
  const posts: Post[] = []
  let truncated = false
  for (const p of store.posts.values()) {
    if (store.departments.get(p.department_id ?? '')?.enabled === false) continue
    if (!fold(`${p.holder} ${p.title}`).includes(q)) continue
    if (posts.length >= SEARCH_LIMIT) {
      truncated = true
      break
    }
    posts.push(p)
  }
  return { text: q, posts, departments, truncated }
}
