import { accessKindOf, REWARD_LIMITS, type Level } from './config'
import { may } from './access'
import { appendPoints, balanceOf, lifetimeOf } from './journal'
import { LEVEL_ORDER, levelOf } from './levels'
import { nextId } from './missions'
import { fail, ok, type Result } from './result'
import type { Actor, Fan, FrontrowState, Reward, RewardRequest } from './state'

const NOT_ALLOWED = fail('not_allowed', 'Your role may not do this.')

/** Points that are promised to a request that waits for an organiser: they stay in the balance but cannot be spent twice. */
export const heldOf = (state: FrontrowState, fanId: string): number =>
  state.requests.filter((r) => r.fanId === fanId && r.status === 'in_asteptare').reduce((n, r) => n + r.cost, 0)

/** What a fan can spend now: the balance less the held points. Never below zero. */
export const availableOf = (state: FrontrowState, fanId: string): number => Math.max(0, balanceOf(state.journal, fanId) - heldOf(state, fanId))

/** Units of a reward not yet taken: every request that is waiting or approved holds one; a refused one gives it back. Never below zero. */
export const stockLeft = (state: FrontrowState, rewardId: string): number => {
  const reward = state.rewards.find((r) => r.id === rewardId)
  if (!reward) return 0
  return Math.max(0, reward.stock - state.requests.filter((r) => r.rewardId === rewardId && r.status !== 'refuzata').length)
}

export const discount = (level: Level) => ({ fan: 0, superfan: 10, crew: 20 })[level]
const price = (state: FrontrowState, reward: Reward, fanId: string) =>
  Math.ceil(reward.cost * (100 - discount(levelOf(lifetimeOf(state.journal, fanId)))) / 100)

const levelAtLeast = (have: Level, need: Level): boolean => LEVEL_ORDER.indexOf(have) >= LEVEL_ORDER.indexOf(need)

export type Blocker = 'out_of_stock' | 'ticket_required' | 'level_too_low' | 'already_pending' | 'not_enough_points'

/** What the store says about the fan beyond Frontrow's own records. It is worked out from the orders (see `holder.ts`), never taken from the fan. A call that does not say holds none. */
export interface FanContext {
  ticketHolder: boolean
}
const NO_TICKET: FanContext = { ticketHolder: false }

/** Why a fan cannot ask for a reward right now, in the order the interface shows it; null when they can. */
export function blockerFor(state: FrontrowState, reward: Reward, fanId: string, ctx: FanContext = NO_TICKET): Blocker | null {
  if (stockLeft(state, reward.id) <= 0) return 'out_of_stock'
  if (reward.ticketOnly && !ctx.ticketHolder) return 'ticket_required'
  if (reward.minLevel && !levelAtLeast(levelOf(lifetimeOf(state.journal, fanId)), reward.minLevel)) return 'level_too_low'
  if (state.requests.some((r) => r.fanId === fanId && r.rewardId === reward.id && r.status === 'in_asteptare')) return 'already_pending'
  if (availableOf(state, fanId) < price(state, reward, fanId)) return 'not_enough_points'
  return null
}

export interface Requested {
  state: FrontrowState
  request: RewardRequest
}

/**
 * A fan takes a reward. A reward of mode `auto` (merch) is given at once and the points leave the journal at once. Any other is a request:
 * the points are held, the unit is held, and an organiser decides. Nothing is ever taken below zero points or below zero stock: both are checked
 * here, inside the one serialised write, so two requests for the last unit cannot both pass.
 */
export function requestReward(state: FrontrowState, rewardId: string, actor: Actor | null, now: Date, ctx: FanContext = NO_TICKET): Result<Requested> {
  if (!may(actor, 'reward.request') || !actor?.fanId) return NOT_ALLOWED
  const fanId = actor.fanId
  if (!state.fans.some((f) => f.id === fanId)) return fail('fan_missing', 'Enter first.')
  const reward = state.rewards.find((r) => r.id === rewardId)
  if (!reward) return fail('reward_missing', 'This reward does not exist.')
  const blocked = blockerFor(state, reward, fanId, ctx)
  if (blocked) return fail(blocked, 'You cannot take this reward now.')
  const id = nextId('q', state.requests.map((r) => r.id))
  const auto = reward.mode === 'auto'
  const request: RewardRequest = { id, rewardId, fanId, cost: price(state, reward, fanId), status: auto ? 'aprobata' : 'in_asteptare', auto, createdAt: now.toISOString(), decidedAt: auto ? now.toISOString() : null, reason: null }
  let journal = state.journal
  if (auto) {
    const w = appendPoints(journal, { fanId, delta: -request.cost, reason: 'reward_spent', ref: id }, now)
    if (!w.ok) return w
    journal = w.value.journal
  }
  return ok({ state: { ...state, journal, requests: [...state.requests, request] }, request })
}

export type RequestDecision = { kind: 'approve' } | { kind: 'refuse'; reason: string }

export interface DecidedRequest {
  state: FrontrowState
  request: RewardRequest
  alreadyApproved: boolean
}

/** The organiser decides a waiting request. Approving takes the held points out of the balance, once; refusing releases them (and the unit) with a reason the fan can read. */
export function decideRequest(state: FrontrowState, requestId: string, decision: RequestDecision, actor: Actor | null, now: Date): Result<DecidedRequest> {
  if (!may(actor, 'reward.decide')) return NOT_ALLOWED
  const found = state.requests.find((r) => r.id === requestId)
  if (!found) return fail('request_missing', 'This request does not exist.')
  if (decision.kind === 'approve') {
    if (found.status === 'aprobata') return ok({ state, request: found, alreadyApproved: true })
    if (found.status === 'refuzata') return fail('already_decided', 'This request was already refused.')
    if (balanceOf(state.journal, found.fanId) < found.cost) return fail('not_enough_points', 'The fan no longer has the points.')
    const w = appendPoints(state.journal, { fanId: found.fanId, delta: -found.cost, reason: 'reward_spent', ref: found.id }, now)
    if (!w.ok) return w
    const request: RewardRequest = { ...found, status: 'aprobata', decidedAt: now.toISOString(), reason: null }
    return ok({ state: { ...state, journal: w.value.journal, requests: state.requests.map((r) => (r.id === found.id ? request : r)) }, request, alreadyApproved: false })
  }
  if (found.status !== 'in_asteptare') return fail('already_decided', found.status === 'aprobata' ? 'This request was already approved.' : 'This request was already refused.')
  const reason = decision.reason.trim()
  if (reason.length < REWARD_LIMITS.reasonMin) return fail('reject_reason', 'Write the reason, so the fan can read it.')
  if (reason.length > REWARD_LIMITS.reasonMax) return fail('reject_reason_long', 'The reason is too long.')
  const request: RewardRequest = { ...found, status: 'refuzata', decidedAt: now.toISOString(), reason }
  return ok({ state: { ...state, requests: state.requests.map((r) => (r.id === found.id ? request : r)) }, request, alreadyApproved: false })
}

export interface RewardRow {
  reward: Reward
  left: number
  blocker: Blocker | null
}

/** The shop: every reward with what is left and, for a fan, what stops them (null when they can take it). */
export function shopRows(state: FrontrowState, fanId: string | null, ctx: FanContext = NO_TICKET): RewardRow[] {
  return state.rewards.map((reward) => ({ reward: fanId ? { ...reward, cost: price(state, reward, fanId) } : reward, left: stockLeft(state, reward.id), blocker: fanId ? blockerFor(state, reward, fanId, ctx) : null }))
}

/**
 * The organiser's switch on one reward: only holders of a ticket may take it. Off by default. Changing it touches nothing else: points, price, stock and the requests
 * already made stay as they are (a request already waiting is not cancelled when the switch goes on).
 */
export function setTicketOnly(state: FrontrowState, rewardId: string, on: boolean, actor: Actor | null): Result<{ state: FrontrowState; reward: Reward }> {
  if (!may(actor, 'reward.decide')) return NOT_ALLOWED
  const found = state.rewards.find((r) => r.id === rewardId)
  if (!found) return fail('reward_missing', 'This reward does not exist.')
  if (!!found.ticketOnly === on) return ok({ state, reward: found })
  const reward: Reward = { ...found, ticketOnly: on }
  return ok({ state: { ...state, rewards: state.rewards.map((r) => (r.id === found.id ? reward : r)) }, reward })
}

export interface RequestRow {
  request: RewardRequest
  reward: Reward | undefined
  fan: Fan | undefined
  /** An approved ticket, meet and greet or backstage request has a demo accreditation in Scena (made when it was approved). Nothing real is issued. */
  demoAccreditation: boolean
}

const rowOf = (state: FrontrowState, request: RewardRequest): RequestRow => {
  const reward = state.rewards.find((r) => r.id === request.rewardId)
  return { request, reward, fan: state.fans.find((f) => f.id === request.fanId), demoAccreditation: !!reward && accessKindOf(reward.kind) !== null && request.status === 'aprobata' }
}

/** A fan's requests, newest first. */
export const requestsOf = (state: FrontrowState, fanId: string): RequestRow[] =>
  state.requests.filter((r) => r.fanId === fanId).sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id)).map((r) => rowOf(state, r))

/** The requests waiting for an organiser, oldest first. */
export const requestQueue = (state: FrontrowState): RequestRow[] =>
  state.requests.filter((r) => r.status === 'in_asteptare').sort((a, b) => a.createdAt.localeCompare(b.createdAt)).map((r) => rowOf(state, r))

/** The last decided requests, newest first, for the organiser's overview. */
export const decidedRequests = (state: FrontrowState, limit = 10): RequestRow[] =>
  state.requests.filter((r) => r.status !== 'in_asteptare' && !r.auto).sort((a, b) => (b.decidedAt ?? '').localeCompare(a.decidedAt ?? '')).slice(0, limit).map((r) => rowOf(state, r))
