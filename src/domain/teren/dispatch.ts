import { append } from '../journal'
import { travelMs } from '../control/deployments'
import { EFFECTS } from '../control/effects'
import { ALL_SCOPE, type Scope } from '../control/scope'
import { controlClock, controlState, nextControlId, prune, writeControl } from '../control/state'
import { actAs } from '../mesaje/views'
import { sendMessageToPost } from '../mesaje/messages'
import { alleyDistance } from '../qm/alleys'
import { answerDelaySeconds, pickNearestFree, type Sendable } from '../qm/dispatch'
import type { Store } from '../store'
import { peopleOnGround } from '../structura/duty'
import type { Result } from '../structura/types'
import { presenceLive } from './presence'
import { HOUR, MIN, nextTerenId, patchTeren, plain, terenState } from './state'
import { isRefusalReason, type DispatchRequest, type DispatchState, type RefusalReason } from './types'

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

/** How long a real person has to answer. `SCENA_DISPATCH_TIMEOUT_SECONDS` shortens it (a demo or a check), between 5 and 300. */
export function answerWindowMs(env: Record<string, string | undefined> = process.env): number {
  const n = Number(env.SCENA_DISPATCH_TIMEOUT_SECONDS)
  return (Number.isFinite(n) && n >= 5 && n <= 300 ? Math.round(n) : 60) * 1000
}

/** The short moment between „Am primit” and the first step, in which the chip says „Primit”. */
export const PRIMIT_MS = 4000
export const TEXT_MAX = 140

export interface PersonRef {
  post_id: string
  from_work_point_id: string
}

export interface NewRequests {
  people: readonly PersonRef[]
  to_work_point_id: string
  issue_key?: string
  by_post_id: string | null
  by_label: string
  minutes?: number
  chain_id?: string
}

function startDeployment(store: Store, r: DispatchRequest, at: Date): DispatchRequest {
  const started = at.toISOString()
  const id = nextControlId(store, 'trimitere')
  const state = prune(controlState(store), at)
  writeControl(store, {
    ...state,
    deployments: [...state.deployments, { id, from_work_point_id: r.from_work_point_id, to_work_point_id: r.to_work_point_id, post_ids: [r.post_id], started_at: started, until: new Date(at.getTime() + r.minutes * MIN).toISOString(), ...(r.issue_key ? { issue_key: r.issue_key } : {}) }],
  })
  return { ...r, deployment_id: id }
}

/**
 * Makes one request for each person. A post with `/eu` open in the last 90 s gets a real request that waits for its answer; any other
 * answers by the clock after 2 to 4 s, marked simulated, and walks from that moment. The walk of a real one starts at its „Am primit”.
 */
export function createRequests(store: Store, input: NewRequests, now: Date): DispatchRequest[] {
  const out: DispatchRequest[] = []
  const minutes = input.minutes ?? EFFECTS.deployment.minutes
  for (const p of input.people) {
    const id = nextTerenId(store, 'cerere')
    const real = presenceLive(store, p.post_id, now)
    let r: DispatchRequest = {
      id,
      chain_id: input.chain_id ?? id,
      post_id: p.post_id,
      from_work_point_id: p.from_work_point_id,
      to_work_point_id: input.to_work_point_id,
      ...(input.issue_key ? { issue_key: input.issue_key } : {}),
      created_at: now.toISOString(),
      expires_at: new Date(now.getTime() + (real ? answerWindowMs() : answerDelaySeconds(p.post_id) * 1000)).toISOString(),
      mode: real ? 'real' : 'simulat',
      by_post_id: input.by_post_id,
      by_label: input.by_label,
      minutes,
      answer: null,
      arrived_at: null,
      deployment_id: null,
      replaced_by: null,
      escalated: false,
    }
    if (!real) {
      r = { ...r, answer: { at: r.expires_at, kind: 'primit' } }
      r = startDeployment(store, r, new Date(r.expires_at))
    }
    out.push(r)
  }
  const state = terenState(store)
  patchTeren(store, { requests: pruneRequests([...state.requests, ...out], now) })
  return out
}

function pruneRequests(list: DispatchRequest[], now: Date): DispatchRequest[] {
  return list.filter((r) => now.getTime() - Date.parse(r.created_at) < r.minutes * MIN + 2 * HOUR).slice(-120)
}

/** Where a request stands at `now`: the person's answer, or the clock's. Pure. */
export function requestState(store: Store, r: DispatchRequest, now: Date): DispatchState {
  const t = now.getTime()
  if (!r.answer) return t >= Date.parse(r.expires_at) ? 'fara_raspuns' : 'cerut'
  if (r.answer.kind === 'refuzat') return r.answer.reason === 'fara_raspuns' ? 'fara_raspuns' : 'refuzat'
  const at = Date.parse(r.answer.at)
  if (t < at) return 'cerut'
  if (t >= at + r.minutes * MIN) return 'incheiat'
  if (r.arrived_at && t >= Date.parse(r.arrived_at)) return 'ajuns'
  if (t < at + PRIMIT_MS) return 'primit'
  return t < at + travelMs(store, r.from_work_point_id, r.to_work_point_id) ? 'pe_drum' : 'ajuns'
}

export const isMiss = (s: DispatchState): boolean => s === 'refuzat' || s === 'fara_raspuns'
const isOpen = (s: DispatchState): boolean => s === 'cerut' || s === 'primit' || s === 'pe_drum'

/** The posts that have a request in flight (asked, walking): they are not free for another one. */
export function pendingPosts(store: Store, now: Date): Set<string> {
  return new Set(terenState(store).requests.filter((r) => isOpen(requestState(store, r, now))).map((r) => r.post_id))
}

/** The request waiting for this post's answer now (real, not yet answered, not yet expired). */
export function waitingFor(store: Store, postId: string, now: Date): DispatchRequest | null {
  return terenState(store).requests.find((r) => r.post_id === postId && r.mode === 'real' && !r.answer && requestState(store, r, now) === 'cerut') ?? null
}

/** The request this post is walking to or standing at, or the last one that was answered with a yes. */
export function activeFor(store: Store, postId: string, now: Date): DispatchRequest | null {
  const mine = terenState(store).requests.filter((r) => r.post_id === postId)
  return mine.find((r) => ['primit', 'pe_drum', 'ajuns'].includes(requestState(store, r, now))) ?? null
}

function mine(store: Store, postId: string, id: string): DispatchRequest | null {
  const r = terenState(store).requests.find((x) => x.id === id)
  return r && r.post_id === postId ? r : null
}

const replace = (store: Store, next: DispatchRequest): void => void patchTeren(store, { requests: terenState(store).requests.map((r) => (r.id === next.id ? next : r)) })

/** What a post answers to a request made to it: „Am primit, plec” or „Nu pot”, with a reason from the list. Only the post it was made to, only once, only while it waits. */
export function answerRequest(store: Store, postId: string, requestId: string, answer: { kind: 'primit' } | { kind: 'refuzat'; reason: string; text?: string }, now: Date): Result<DispatchRequest> {
  const r = mine(store, postId, requestId)
  if (!r) return fail('NOT_FOUND', 'Cererea nu există.')
  if (r.mode !== 'real') return fail('SIMULATED', 'Cererea aceasta primește răspuns simulat.')
  if (r.answer) return fail('ALREADY_ANSWERED', 'Ai răspuns deja.')
  if (requestState(store, r, now) !== 'cerut') return fail('EXPIRED', 'Cererea a expirat fără răspuns.')
  let next: DispatchRequest
  if (answer.kind === 'primit') {
    next = startDeployment(store, { ...r, answer: { at: now.toISOString(), kind: 'primit' } }, now)
  } else {
    if (!isRefusalReason(answer.reason)) return fail('BAD_REASON', 'Alege un motiv din listă.')
    const text = plain(answer.text).slice(0, TEXT_MAX)
    next = { ...r, answer: { at: now.toISOString(), kind: 'refuzat', reason: answer.reason as RefusalReason, ...(text ? { text } : {}) } }
  }
  replace(store, next)
  // the journal says who answered and how, never why
  append(store, { type: 'teren.request_answered', actor: postId, subject: `cerere:${r.id}`, data: { request_id: r.id, answer: answer.kind, work_point_id: r.to_work_point_id, work_point_ids: [r.to_work_point_id], ...(r.issue_key ? { issue_key: r.issue_key } : {}) }, synthetic: true }, now)
  if (answer.kind === 'refuzat') escalateIfNeeded(store, next, now)
  return { ok: true, value: next }
}

/** „Am ajuns”, or a check-in at the destination: the person is there. Only for the request the post is walking on. */
export function arriveRequest(store: Store, postId: string, now: Date, requestId?: string): Result<DispatchRequest> {
  const r = requestId ? mine(store, postId, requestId) : activeFor(store, postId, now)
  if (!r) return fail('NOT_FOUND', 'Nu ai nicio cerere pe drum.')
  const s = requestState(store, r, now)
  if (s !== 'primit' && s !== 'pe_drum') return fail('NOT_WALKING', s === 'ajuns' ? 'Ai ajuns deja.' : 'Cererea nu e pe drum.')
  const way = travelMs(store, r.from_work_point_id, r.to_work_point_id)
  const next = { ...r, arrived_at: now.toISOString() }
  replace(store, next)
  // so that the figure on the map is at its place now and not a few seconds later
  const state = controlState(store)
  const answered = Date.parse(r.answer?.at ?? now.toISOString())
  writeControl(store, { ...state, deployments: state.deployments.map((d) => (d.id === r.deployment_id && now.getTime() < Math.max(answered, 0) + way ? { ...d, started_at: new Date(now.getTime() - way).toISOString() } : d)) })
  append(store, { type: 'teren.request_arrived', actor: postId, subject: `cerere:${r.id}`, data: { request_id: r.id, work_point_id: r.to_work_point_id, work_point_ids: [r.to_work_point_id] }, synthetic: true }, now)
  return { ok: true, value: next }
}

/** The chain of a request: the first one and every proposal sent after a miss. */
export const chainOf = (store: Store, r: DispatchRequest): DispatchRequest[] => terenState(store).requests.filter((x) => x.chain_id === r.chain_id)

/** A refusal or a silence is a miss; the second miss of one chain tells the head of the department of the person. Once. */
function escalateIfNeeded(store: Store, r: DispatchRequest, now: Date): void {
  const chain = chainOf(store, r)
  const misses = chain.filter((x) => isMiss(requestState(store, x, now)))
  if (misses.length < 2 || chain.some((x) => x.escalated)) return
  const dep = store.posts.get(r.post_id)?.department_id ?? null
  const head = dep ? [...store.posts.values()].find((p) => p.department_id === dep && p.level === 'sef_departament') : undefined
  const from = r.by_post_id && store.posts.has(r.by_post_id) ? r.by_post_id : actAs(store, ALL_SCOPE)
  patchTeren(store, { requests: terenState(store).requests.map((x) => (x.chain_id === r.chain_id ? { ...x, escalated: true } : x)) })
  if (!head || !from) return
  const place = store.workPoints.get(r.to_work_point_id)?.display_name ?? r.to_work_point_id
  const names = misses.map((m) => store.posts.get(m.post_id)?.holder ?? m.post_id).join(', ')
  sendMessageToPost(store, ALL_SCOPE, { from_post_id: from, post_id: head.id, text: `Două cereri de trimitere la ${place} au rămas fără om (${names}: refuz sau fără răspuns). Te rog să preiei tu.` }, now)
}

/**
 * Written by the screen when it sees a request go unanswered (never by a poll): the silence becomes a miss and, on the second miss of a
 * chain, the head of the department is told. Returns how many requests were newly settled.
 */
export function settleRequests(store: Store, now: Date): number {
  let n = 0
  for (const r of terenState(store).requests) {
    if (!r.answer && requestState(store, r, now) === 'fara_raspuns') {
      append(store, { type: 'teren.request_missed', actor: r.post_id, subject: `cerere:${r.id}`, data: { request_id: r.id, work_point_id: r.to_work_point_id, work_point_ids: [r.to_work_point_id] }, synthetic: true }, now)
      replace(store, { ...r, answer: { at: now.toISOString(), kind: 'refuzat', reason: 'fara_raspuns' } })
      n++
      escalateIfNeeded(store, { ...r, answer: { at: now.toISOString(), kind: 'refuzat', reason: 'fara_raspuns' } }, now)
    }
  }
  return n
}

export interface Proposal {
  post_id: string
  title: string
  holder: string
  from_work_point_id: string
  from: string
  walk_seconds: number
}

/** Whether a request is a miss still waiting for the next person: it missed and nobody was sent after it. */
const needsProposal = (store: Store, r: DispatchRequest, now: Date): boolean => isMiss(requestState(store, r, now)) && !r.replaced_by

/** The next nearest free person for one request that missed, never one in `taken` (people already proposed for another open request). */
function proposeFor(store: Store, r: DispatchRequest, now: Date, taken: ReadonlySet<string>): Proposal | null {
  // nobody asked for this place lately is asked again: not the ones of this chain, nor those that missed or are still being asked in another
  const asked = new Set(terenState(store).requests.filter((x) => x.chain_id === r.chain_id || (x.to_work_point_id === r.to_work_point_id && now.getTime() - Date.parse(x.created_at) < 30 * MIN)).map((x) => x.post_id))
  const ground = peopleOnGround(store, controlClock(store, now), { real_now: now })
  const busy = new Set([...asked, ...taken, ...pendingPosts(store, now), ...ground.filter((p) => p.moving_from).map((p) => p.post.id)])
  const dep = store.posts.get(r.post_id)?.department_id ?? null
  const people: Sendable[] = ground.map((g) => ({ post_id: g.post.id, department_id: g.post.department_id, title: g.post.title, level: g.post.level, at_work_point_id: g.work_point_id }))
  const picked = pickNearestFree({ people, busy, target_id: r.to_work_point_id, count: 1, department_id: dep, distance: alleyDistance(store) }).chosen[0]
  if (!picked) return null
  return { post_id: picked.post_id, title: picked.title, holder: store.posts.get(picked.post_id)?.holder ?? '', from_work_point_id: picked.at_work_point_id, from: store.workPoints.get(picked.at_work_point_id)?.display_name ?? picked.at_work_point_id, walk_seconds: Math.ceil(travelMs(store, picked.at_work_point_id, r.to_work_point_id) / 1000) }
}

/**
 * The proposals of every open miss at once, in the order the requests were made: each takes the nearest person nobody else's proposal
 * has taken, so two chains that missed never propose the same free person. A request with nobody left maps to null.
 */
export function proposalsAll(store: Store, now: Date): Map<string, Proposal | null> {
  const out = new Map<string, Proposal | null>()
  const taken = new Set<string>()
  const open = terenState(store).requests.filter((r) => needsProposal(store, r, now)).sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id))
  for (const r of open) {
    const p = proposeFor(store, r, now, taken)
    if (p) taken.add(p.post_id)
    out.set(r.id, p)
  }
  return out
}

/** The next nearest free person for a request that missed, from the same department, never one already asked in the chain nor proposed for another open request. Null when nobody is free or it did not miss. */
export function proposalFor(store: Store, r: DispatchRequest, now: Date): Proposal | null {
  return needsProposal(store, r, now) ? (proposalsAll(store, now).get(r.id) ?? null) : null
}

/** One tap on a proposal: the request to the next person, chained to the one that missed. Never done by itself. */
export function sendProposal(store: Store, requestId: string, scope: Scope | null, byPostId: string | null, byLabel: string, now: Date): Result<DispatchRequest> {
  if (!scope) return fail('NEAUTORIZAT', 'Nu ești autentificat.')
  const r = terenState(store).requests.find((x) => x.id === requestId)
  if (!r) return fail('NOT_FOUND', 'Cererea nu există.')
  const allowed = scope.kind === 'all' || scope.work_point_ids.has(r.to_work_point_id) || (!!r.by_post_id && scope.post_ids.has(r.by_post_id))
  if (!allowed) return fail('NEAUTORIZAT', 'Cererea aceasta nu ține de partea ta.')
  const p = proposalFor(store, r, now)
  if (!p) return fail('NO_PROPOSAL', 'Nu mai e nimeni liber de propus.')
  const [made] = createRequests(store, { people: [{ post_id: p.post_id, from_work_point_id: p.from_work_point_id }], to_work_point_id: r.to_work_point_id, ...(r.issue_key ? { issue_key: r.issue_key } : {}), by_post_id: byPostId ?? r.by_post_id, by_label: byLabel, minutes: r.minutes, chain_id: r.chain_id }, now)
  replace(store, { ...terenState(store).requests.find((x) => x.id === r.id)!, replaced_by: made.id })
  append(store, { type: 'teren.proposal_sent', actor: byPostId, subject: `cerere:${made.id}`, data: { request_id: made.id, after: r.id, work_point_id: r.to_work_point_id, work_point_ids: [r.to_work_point_id] }, synthetic: true }, now)
  return { ok: true, value: made }
}

/** One person of a request as the organiser's screen draws it. The reason of a refusal is shown to the scope that may see the request, never written elsewhere. */
export interface DispatchRow {
  id: string
  post_id: string
  holder: string
  title: string
  to_work_point_id: string
  from_work_point_id: string
  issue_key: string | null
  state: DispatchState
  simulated: boolean
  created_at: string
  expires_at: string
  reason: string | null
  text: string | null
  proposal: Proposal | null
  escalated: boolean
}

const REASON_TEXT: Record<string, string> = { ocupat: 'Sunt ocupat cu altceva', incident: 'Sunt la un incident', pauza: 'Sunt în pauză', departe: 'Sunt prea departe', alt: 'Alt motiv', fara_raspuns: '' }

/** The requests of the last hours that the scope may see: those to its places, or made by its posts. Pure read. */
export function dispatchRows(store: Store, scope: Scope, now: Date): DispatchRow[] {
  const proposals = proposalsAll(store, now)
  return terenState(store).requests
    .filter((r) => scope.kind === 'all' || scope.work_point_ids.has(r.to_work_point_id) || scope.post_ids.has(r.post_id) || (!!r.by_post_id && scope.post_ids.has(r.by_post_id)))
    .map((r): DispatchRow => {
      const state = requestState(store, r, now)
      const post = store.posts.get(r.post_id)
      return { id: r.id, post_id: r.post_id, holder: post?.holder ?? r.post_id, title: post?.title ?? '', to_work_point_id: r.to_work_point_id, from_work_point_id: r.from_work_point_id, issue_key: r.issue_key ?? null, state, simulated: r.mode === 'simulat', created_at: r.created_at, expires_at: r.expires_at, reason: r.answer?.kind === 'refuzat' && r.answer.reason ? (REASON_TEXT[r.answer.reason] ?? null) || null : null, text: r.answer?.text ?? null, proposal: isMiss(state) && !r.replaced_by ? (proposals.get(r.id) ?? null) : null, escalated: r.escalated }
    })
    .filter((row) => row.state !== 'incheiat' || now.getTime() - Date.parse(row.created_at) < 15 * MIN)
}
