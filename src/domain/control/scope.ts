import type { Access } from '../acces/access'
import type { ScopeGuard } from '../acces/operations'
import { postIdOf } from '../acces/token'
import type { Store } from '../store'
import type { Post } from '../structura/types'
import { isFinanceIssue } from '../financiar/issues'
import { issuesAt } from './issues'
import { controlState } from './state'
import { telemetryTrace } from './telemetry'
import { mayUseBox, threadVisible } from '../mesaje/access'
import { whoIsPost } from '../studio/roles'
import { claimLive } from '../teren/links'
import { isSafetyHead } from '../siguranta/access'
import type { Issue } from './types'

/** What a session of Event Control is allowed to see: everything, or the part of the structure one post is in charge of. */
export interface Scope {
  kind: 'all' | 'direction' | 'department' | 'team' | 'post'
  /** The post the session is bound to, null for the owner and the organiser. */
  post_id: string | null
  /** A short name for the screen: „toată organizația”, „Crowd management”, „Echipa lui…”. */
  label: string
  /** Directions the session may open whole. Empty for a scope below a director. */
  direction_ids: ReadonlySet<string>
  /** Departments the session may open whole. */
  department_ids: ReadonlySet<string>
  /** Sub-departments (teams) the session may open. */
  subdepartment_ids: ReadonlySet<string>
  post_ids: ReadonlySet<string>
  work_point_ids: ReadonlySet<string>
}

const NONE: ReadonlySet<string> = new Set()

/** The owner and the organiser: no limit at all. */
export const ALL_SCOPE: Scope = { kind: 'all', post_id: null, label: 'toată organizația', direction_ids: NONE, department_ids: NONE, subdepartment_ids: NONE, post_ids: NONE, work_point_ids: NONE }

export const isAll = (scope: Scope): boolean => scope.kind === 'all'

const fromPosts = (store: Store, kind: Scope['kind'], post: Post, label: string, posts: Post[], whole: { directions?: string[]; departments?: string[] }): Scope => ({
  kind,
  post_id: post.id,
  label,
  direction_ids: new Set(whole.directions ?? []),
  department_ids: new Set(whole.departments ?? []),
  subdepartment_ids: new Set(posts.map((p) => p.subdepartment_id).filter((x): x is string => x !== null)),
  post_ids: new Set(posts.map((p) => p.id)),
  work_point_ids: new Set(posts.map((p) => p.work_point_id).filter((id) => store.workPoints.has(id))),
})

/**
 * What the session of a post sees. The general director sees everything; a director of a direction its whole direction; a head of
 * department its department; a team lead its sub-department and the places of its team; an execution post its own work point and its team
 * (the posts under the same lead, and the lead). Null when there is no such post.
 */
export function scopeOf(store: Store, postId: string): Scope | null {
  const post = store.posts.get(postId)
  if (!post) return null
  const all = [...store.posts.values()]
  switch (post.level) {
    case 'directie_generala':
      return { ...ALL_SCOPE, post_id: post.id }
    case 'director_directie': {
      const posts = all.filter((p) => p.direction_id === post.direction_id)
      const departments = [...store.departments.values()].filter((d) => d.direction_id === post.direction_id).map((d) => d.id)
      return fromPosts(store, 'direction', post, store.directions.get(post.direction_id)?.name ?? post.title, posts, { directions: [post.direction_id], departments })
    }
    case 'sef_departament': {
      const posts = all.filter((p) => p.department_id !== null && p.department_id === post.department_id)
      return fromPosts(store, 'department', post, store.departments.get(post.department_id ?? '')?.name ?? post.title, posts, { departments: post.department_id ? [post.department_id] : [] })
    }
    case 'sef_echipa': {
      const posts = all.filter((p) => p.subdepartment_id !== null && p.subdepartment_id === post.subdepartment_id)
      return fromPosts(store, 'team', post, store.subdepartments.get(post.subdepartment_id ?? '')?.name ?? post.title, posts, {})
    }
    case 'executie': {
      const team = all.filter((p) => p.id === post.id || (post.boss_id !== null && (p.id === post.boss_id || p.boss_id === post.boss_id)))
      const scope = fromPosts(store, 'post', post, `${post.title}, ${store.workPoints.get(post.work_point_id)?.display_name ?? post.work_point_id}`, team, {})
      return { ...scope, subdepartment_ids: new Set(), work_point_ids: new Set(store.workPoints.has(post.work_point_id) ? [post.work_point_id] : []) }
    }
  }
}

/** The scope of a session: the owner and the organiser see all, a session bound to a post sees that post's part, anybody else nothing. */
export function scopeForAccess(store: Store, access: Access | null | undefined, now: Date): Scope | null {
  if (!access) return null
  if (access.kind === 'owner') return ALL_SCOPE
  const { role } = access.claim
  if (role === 'organizator') return ALL_SCOPE
  if (role === 'post') {
    if (!claimLive(store, access.claim, now)) return null
    const id = postIdOf(access.claim)
    return id ? scopeOf(store, id) : null
  }
  return null
}

/** `team`: one team lead and the posts under it; it opens when the lead is in the scope. */
export type NodeKind = 'direction' | 'department' | 'subdepartment' | 'workpoint' | 'post' | 'team'
export const NODE_KINDS: readonly NodeKind[] = ['direction', 'department', 'subdepartment', 'workpoint', 'post', 'team']
export const isNodeKind = (v: unknown): v is NodeKind => typeof v === 'string' && (NODE_KINDS as readonly string[]).includes(v)

/**
 * The one rule for „may this session open that part of the organisation”. Used by the pages, the actions and the GraphQL matrix.
 * A place is open when it is one of the scope's own; a post when it is in the scope; a department only when the scope owns it whole.
 */
export function scopeAllows(scope: Scope | null, kind: NodeKind, id: string): boolean {
  if (!scope) return false
  if (isAll(scope)) return true
  switch (kind) {
    case 'direction':
      return scope.direction_ids.has(id)
    case 'department':
      return scope.department_ids.has(id)
    case 'subdepartment':
      return scope.subdepartment_ids.has(id)
    case 'workpoint':
      return scope.work_point_ids.has(id)
    case 'post':
    case 'team':
      return scope.post_ids.has(id)
  }
}

/** The posts that appear anywhere in an issue's chain. */
export function chainPosts(issue: Pick<Issue, 'chain'>): Post[] {
  const c = issue.chain
  return [c.noticed_by, c.first_responder, c.decides, ...c.coordinates_with, ...c.informed].filter((p): p is Post => p !== null)
}

/** Whether an issue is the scope's business: a post of the scope appears anywhere in its chain. */
export const issueInScope = (scope: Scope, issue: Pick<Issue, 'chain'>): boolean => isAll(scope) || chainPosts(issue).some((p) => scope.post_ids.has(p.id))

/** The line shown instead of an issue that is somebody else's but sits at one of the scope's places. No detail. */
export interface MutedIssue {
  key: string
  work_point_id: string
  /** The department that handles it. */
  handled_by: string
  text: string
}

/** Who handles an issue, by department name: the first responder's, else the decider's, else the one that notices it. */
export function handlerName(store: Store, issue: Pick<Issue, 'chain'>): string {
  const post = issue.chain.first_responder ?? issue.chain.decides ?? issue.chain.noticed_by
  const department = post?.department_id ? store.departments.get(post.department_id)?.name : null
  return department ?? (post ? store.directions.get(post.direction_id)?.name : null) ?? 'Event Control'
}

/** The issues split for a scope: the ones it takes part in, and the muted lines for the others at its places. */
export function scopeIssues(store: Store, scope: Scope, issues: Issue[]): { visible: Issue[]; muted: MutedIssue[] } {
  if (isAll(scope)) return { visible: issues, muted: [] }
  const visible: Issue[] = []
  const muted: MutedIssue[] = []
  for (const issue of issues) {
    if (issueInScope(scope, issue)) visible.push(issue)
    // the accounts are not the places' business: a late invoice or an overrun is not even hinted at to a session that is not in its chain
    else if (!isFinanceIssue(issue.kind) && scope.work_point_ids.has(issue.work_point_id)) {
      const by = handlerName(store, issue)
      muted.push({ key: issue.key, work_point_id: issue.work_point_id, handled_by: by, text: `Există o problemă aici. Se ocupă: ${by}` })
    }
  }
  return { visible, muted }
}

/**
 * The one predicate behind every control mutation: may this scope touch the issue with this key? Everybody with the whole scope may.
 * A narrower scope may when the issue is active and a post of the scope is in its chain, or, for an issue already acted on that has
 * since gone, when the decision was taken by a post of the scope. An unknown key is denied. The matrix and the domain both call it.
 */
export function issueAllowed(store: Store, scope: Scope | null, key: string, now: Date): boolean {
  if (!scope) return false
  if (isAll(scope)) return true
  const active = issuesAt(store, now, telemetryTrace(store, now)).find((i) => i.key === key)
  if (active) return issueInScope(scope, active)
  const handled = controlState(store).handled.find((h) => h.key === key)
  return !!handled && scope.post_ids.has(handled.by_post_id)
}

/** The guard the GraphQL matrix uses for a session bound to a post; null for any other session. */
export function scopeGuard(store: Store, access: Access | null | undefined, now: Date): ScopeGuard | null {
  if (!access || access.kind !== 'role' || access.claim.role !== 'post') return null
  const scope = scopeForAccess(store, access, now)
  if (!scope || !scope.post_id) return null
  const threadOf = (id: string) => store.threads.get(id)
  const studio = whoIsPost(store, scope.post_id)
  return {
    studio: { creator: studio.creator, head: studio.head },
    evacuate: isSafetyHead(store, scope.post_id),
    post_id: scope.post_id,
    allows: (kind, id) => scopeAllows(scope, kind, id),
    issue: (key) => issueAllowed(store, scope, key, now),
    thread: (id) => {
      const t = threadOf(id)
      return !!t && threadVisible(store, scope, t)
    },
    box: (kind, id) => (kind === 'department' || kind === 'post') && mayUseBox(store, scope, { kind, id }),
    handoff: (id) => {
      const h = store.handoffs.get(id)
      const t = h ? threadOf(h.thread_id) : undefined
      return !!t && threadVisible(store, scope, t)
    },
  }
}
