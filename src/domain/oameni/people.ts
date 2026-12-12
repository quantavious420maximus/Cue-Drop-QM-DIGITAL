import { append } from '../journal'
import type { Store } from '../store'
import type { Post } from '../structura/types'
import { revokeLink } from '../teren/links'
import { revokeAccreditations } from '../acreditari/issue'
import { ERROR_TEXT, type ErrorCode } from './errors'
import { allowsPerson, allowsPost, type PeopleScope } from './scope'
import { oameniState, patchOameni } from './state'
import { fail, type Invitation, type OameniState, type Person, type PersonStatus, type Result } from './types'

export const refuse = <T>(code: ErrorCode): Result<T> => fail(code, ERROR_TEXT[code])

/** `{ kind: 'ok' }` posts only: the codes and names a person may be put on. */
export type PostMatch = { kind: 'none' } | { kind: 'ok'; post: Post } | { kind: 'unknown' } | { kind: 'out' } | { kind: 'ambiguous'; candidates: Post[] }

/** Text compared without case, diacritics and runs of blanks: „Șef  poartă” is „sef poarta”. */
export const fold = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()

export type PostIndex = Map<string, Post[]>

/** The posts by their folded title, built once for a whole import. */
export function postIndex(store: Store): PostIndex {
  const index: PostIndex = new Map()
  for (const p of store.posts.values()) {
    const key = fold(p.title)
    const list = index.get(key)
    if (list) list.push(p)
    else index.set(key, [p])
  }
  return index
}

/** The post with exactly this id (the code in the structure, like `47a.1.1.1`), when the scope may use it. */
export function matchCode(store: Store, scope: PeopleScope, ref: string): PostMatch {
  const text = ref.trim()
  if (text === '') return { kind: 'none' }
  const post = store.posts.get(text) ?? store.posts.get(text.toLowerCase())
  if (!post) return { kind: 'unknown' }
  return allowsPost(store, scope, post.id) ? { kind: 'ok', post } : { kind: 'out' }
}

/** A code first, else a title: one post when exactly one post of the scope has it, ambiguous when several do. A title that exists only outside the scope is outside the scope. */
export function matchName(store: Store, scope: PeopleScope, index: PostIndex, ref: string): PostMatch {
  const text = ref.trim()
  if (text === '') return { kind: 'none' }
  const byId = store.posts.get(text) ?? store.posts.get(text.toLowerCase())
  if (byId) return allowsPost(store, scope, byId.id) ? { kind: 'ok', post: byId } : { kind: 'out' }
  const found = index.get(fold(text)) ?? []
  if (found.length === 0) return { kind: 'unknown' }
  const mine = found.filter((p) => allowsPost(store, scope, p.id))
  if (mine.length === 0) return { kind: 'out' }
  return mine.length === 1 ? { kind: 'ok', post: mine[0] } : { kind: 'ambiguous', candidates: mine }
}

/** Who holds a post: the person put on it who still has access. The invented holder of the structure is not a person and does not count. */
export const holderOf = (state: OameniState, postId: string): Person | undefined => state.people.find((p) => p.post_id === postId && p.revoked_at === null)

export const occupiedPosts = (state: OameniState): Set<string> => new Set(state.people.filter((p) => p.post_id !== null && p.revoked_at === null).map((p) => p.post_id as string))

/** The newest invitation of a person that was not stopped. */
export function liveInvitation(state: OameniState, personId: string): Invitation | undefined {
  return [...state.invitations].reverse().find((i) => i.person_id === personId && i.revoked_at === null)
}

export function statusOf(state: OameniState, person: Person, now: Date): PersonStatus {
  if (person.revoked_at !== null) return 'revocat'
  if (person.post_id === null) return 'fara_post'
  const inv = liveInvitation(state, person.id)
  if (!inv) return 'pe_post'
  if (inv.accepted_at !== null) return 'activ'
  return Date.parse(inv.expires_at) > now.getTime() ? 'invitat' : 'pe_post'
}

export const personById = (state: OameniState, id: string): Person | undefined => state.people.find((p) => p.id === id)

/** The person, when the scope may touch them; a person out of reach is answered as if they did not exist. */
export function reachable(store: Store, scope: PeopleScope, id: string): Person | undefined {
  const p = personById(oameniState(store), id)
  return p && allowsPerson(store, scope, p) ? p : undefined
}

/** Stops the invitations of a person that are still standing (and their phone links), and says why. */
function stopInvitations(store: Store, state: OameniState, personId: string, by: string, reason: Invitation['revoke_reason'], now: Date): OameniState['invitations'] {
  return state.invitations.map((i) => {
    if (i.person_id !== personId || i.revoked_at !== null) return i
    revokeLink(store, i.link_id, by, now)
    return { ...i, revoked_at: now.toISOString(), revoked_by: by, revoke_reason: reason }
  })
}

/**
 * Puts a person on a free post, or moves them to one. Refused when the post is taken, when it is outside the reach of whoever does it, or when the
 * person is not theirs to move. A move stops the invitations of the old post: the phone page of the old post must not stay open for the new one.
 */
export function assignPerson(store: Store, scope: PeopleScope, personId: string, postId: string, now: Date): Result<{ person: Person; from: string | null }> {
  const state = oameniState(store)
  const person = reachable(store, scope, personId)
  if (!person) return refuse('PERSON_NOT_FOUND')
  if (person.revoked_at !== null) return refuse('PERSON_REVOKED')
  const post = store.posts.get(postId)
  if (!post) return refuse('POST_UNKNOWN')
  if (!allowsPost(store, scope, postId)) return refuse('POST_OUT_OF_SCOPE')
  if (person.post_id === postId) return refuse('SAME_POST')
  if (holderOf(state, postId)) return refuse('POST_TAKEN')
  const from = person.post_id
  const next: Person = { ...person, post_id: postId, department_id: post.department_id ?? person.department_id }
  const invitations = stopInvitations(store, state, person.id, scope.by, 'moved', now)
  const accreditations = revokeAccreditations(store, state, (a) => a.person_id === person.id, scope.by, 'moved', now)
  patchOameni(store, { people: state.people.map((p) => (p.id === person.id ? next : p)), invitations, accreditations })
  append(store, { type: from ? 'oameni.person_moved' : 'oameni.person_assigned', actor: null, subject: `person:${person.id}`, data: { person_id: person.id, from, to: postId, by: scope.by }, synthetic: true }, now)
  return { ok: true, value: { person: next, from } }
}

/** Withdraws a person's access for good: their invitations stop, their post is free again, and they stay on the list as „revocat”. */
export function revokePerson(store: Store, scope: PeopleScope, personId: string, now: Date): Result<Person> {
  const state = oameniState(store)
  const person = reachable(store, scope, personId)
  if (!person) return refuse('PERSON_NOT_FOUND')
  if (person.revoked_at !== null) return refuse('ALREADY_REVOKED')
  const next: Person = { ...person, post_id: null, revoked_at: now.toISOString(), revoked_by: scope.by }
  const invitations = stopInvitations(store, state, person.id, scope.by, 'person', now)
  const accreditations = revokeAccreditations(store, state, (a) => a.person_id === person.id, scope.by, 'person', now)
  patchOameni(store, { people: state.people.map((p) => (p.id === person.id ? next : p)), invitations, accreditations })
  append(store, { type: 'oameni.person_revoked', actor: null, subject: `person:${person.id}`, data: { person_id: person.id, post_id: person.post_id, by: scope.by }, synthetic: true }, now)
  return { ok: true, value: next }
}

export { stopInvitations }
