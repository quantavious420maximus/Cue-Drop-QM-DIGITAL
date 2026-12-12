import type { Store } from '../store'
import type { Result } from './result'
import { emptyState, type Artist, type Binding, type Fan, type FeedPost, type FeedReply, type FrontrowRecord, type FrontrowState, type SocialLink, type JournalEntry, type Mission, type Reaction, type Referral, type Reward, type RewardRequest, type Submission } from './state'

/**
 * The seam between the pure functions of Frontrow and Scena's one store. The functions work on a `FrontrowState` (plain arrays);
 * the store keeps one row per record in the `frontrow` collection, so the reset can count them and a snapshot carries them.
 * `readState` gathers the rows; `writeState` writes back only the records that changed, by id. Nothing is ever deleted: a record
 * is added or replaced, the points journal only grows.
 */

const META = 'meta'
const keyOf = (kind: Exclude<FrontrowRecord['kind'], 'meta'>, id: string): string => `${kind}:${id}`

export function readState(store: Store): FrontrowState {
  const meta = store.frontrow.get(META)
  const state: FrontrowState = { ...emptyState(new Date(0)), seededAt: meta?.kind === 'meta' ? meta.value.seededAt : '' }
  if (meta?.kind === 'meta') state.entryAttempts = meta.value.entryAttempts
  const artists: Artist[] = []
  const fans: Fan[] = []
  const missions: Mission[] = []
  const submissions: Submission[] = []
  const journal: JournalEntry[] = []
  const reactions: Reaction[] = []
  const feedPosts: FeedPost[] = []
  const socialLinks: SocialLink[] = []
  const replies: FeedReply[] = []
  const rewards: Reward[] = []
  const requests: RewardRequest[] = []
  const referrals: Referral[] = []
  const bindings: Binding[] = []
  for (const row of store.frontrow.values()) {
    if (row.kind === 'artist') artists.push(row.value)
    else if (row.kind === 'fan') fans.push(row.value)
    else if (row.kind === 'mission') missions.push(row.value)
    else if (row.kind === 'submission') submissions.push(row.value)
    else if (row.kind === 'journal') journal.push(row.value)
    else if (row.kind === 'reaction') reactions.push(row.value)
    else if (row.kind === 'feedpost') feedPosts.push(row.value)
    else if (row.kind === 'sociallink') socialLinks.push(row.value)
    else if (row.kind === 'reply') replies.push(row.value)
    else if (row.kind === 'reward') rewards.push(row.value)
    else if (row.kind === 'request') requests.push(row.value)
    else if (row.kind === 'referral') referrals.push(row.value)
    else if (row.kind === 'binding') bindings.push(row.value)
  }
  journal.sort((a, b) => a.seq - b.seq)
  feedPosts.sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))
  return { ...state, artists, fans, missions, submissions, journal, reactions, feedPosts, socialLinks, replies, rewards, requests, referrals, bindings }
}

type Keyed = { id: string }

/** Writes the records of `next` that are not the very same object as in `prev` (a function that changes a record builds a new one; the rest are reused). */
function writeKind<T extends object>(store: Store, kind: Exclude<FrontrowRecord['kind'], 'meta'>, prev: readonly T[], next: readonly T[], wrap: (value: T) => FrontrowRecord, idOf: (r: T) => string = (r) => (r as T & Keyed).id): void {
  const before = new Map(prev.map((r) => [idOf(r), r]))
  for (const record of next) if (before.get(idOf(record)) !== record) store.frontrow.set(keyOf(kind, idOf(record)), wrap(record))
}

export function writeState(store: Store, prev: FrontrowState, next: FrontrowState): void {
  if (prev === next) return
  writeKind(store, 'artist', prev.artists, next.artists, (value) => ({ kind: 'artist', value }))
  writeKind(store, 'fan', prev.fans, next.fans, (value) => ({ kind: 'fan', value }))
  writeKind(store, 'mission', prev.missions, next.missions, (value) => ({ kind: 'mission', value }))
  writeKind(store, 'submission', prev.submissions, next.submissions, (value) => ({ kind: 'submission', value }))
  writeKind(store, 'journal', prev.journal, next.journal, (value) => ({ kind: 'journal', value }))
  writeKind(store, 'reaction', prev.reactions, next.reactions, (value) => ({ kind: 'reaction', value }))
  writeKind(store, 'feedpost', prev.feedPosts, next.feedPosts, (value) => ({ kind: 'feedpost', value }))
  writeKind(store, 'sociallink', prev.socialLinks, next.socialLinks, (value) => ({ kind: 'sociallink', value }))
  writeKind(store, 'reply', prev.replies, next.replies, (value) => ({ kind: 'reply', value }))
  writeKind(store, 'reward', prev.rewards, next.rewards, (value) => ({ kind: 'reward', value }))
  writeKind(store, 'request', prev.requests, next.requests, (value) => ({ kind: 'request', value }))
  writeKind(store, 'referral', prev.referrals, next.referrals, (value) => ({ kind: 'referral', value }))
  writeKind(store, 'binding', prev.bindings, next.bindings, (value) => ({ kind: 'binding', value }), (b) => b.fanId)
  if (prev.entryAttempts !== next.entryAttempts || prev.seededAt !== next.seededAt) store.frontrow.set(META, { kind: 'meta', value: { seededAt: next.seededAt, entryAttempts: next.entryAttempts } })
}

/** Puts a whole state into the collection (the seed). */
export function loadState(store: Store, state: FrontrowState): void {
  const none: FrontrowState = { ...emptyState(new Date(0)), seededAt: state.seededAt, entryAttempts: state.entryAttempts }
  writeState(store, none, state)
  store.frontrow.set(META, { kind: 'meta', value: { seededAt: state.seededAt, entryAttempts: state.entryAttempts } })
}

/** Runs one pure function on the stored state and writes the next state when it succeeds. The caller holds the store lock (see `withFrontrow`). */
export async function mutateState<V extends { state: FrontrowState }>(store: Store, job: (state: FrontrowState) => Result<V> | Promise<Result<V>>): Promise<Result<V>> {
  const prev = readState(store)
  const result = await job(prev)
  if (result.ok) writeState(store, prev, result.value.state)
  return result
}
