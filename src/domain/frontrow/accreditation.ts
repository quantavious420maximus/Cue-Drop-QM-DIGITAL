import { makeAccreditation, revokeAccreditations } from '../acreditari/issue'
import { accreditationsOf } from '../acreditari/lookup'
import type { Accreditation } from '../acreditari/types'
import { knownZone } from '../acreditari/zones'
import { oameniState, patchOameni } from '../oameni/state'
import { recordIntent } from '../platform/outbox'
import type { Store } from '../store'
import { accessKindOf, FRONTROW_ACCESS } from './config'
import { decideRequest, type DecidedRequest, type RequestDecision } from './rewards'
import type { Result } from './result'
import type { Actor, Fan, Reward, RewardRequest } from './state'
import { mutateState } from './store'

const idOf = (id: string): string => `frontrow:${id}`

/** The badge an approved request made, whatever its state now (stopped included): undefined when none was made. */
export const accreditationOfRequest = (store: Store, requestId: string): Accreditation | undefined => accreditationsOf(oameniState(store)).find((a) => a.frontrow?.request_id === requestId)

/** Every Frontrow badge of one fan, by request id. */
export const accreditationsOfFan = (store: Store, fanId: string): Map<string, Accreditation> =>
  new Map(accreditationsOf(oameniState(store)).filter((a) => a.frontrow?.fan_id === fanId).map((a) => [a.frontrow!.request_id, a]))

/** How many Frontrow badges the list holds. */
export const frontrowAccreditationCount = (store: Store): number => accreditationsOf(oameniState(store)).filter((a) => a.frontrow).length

/**
 * Makes the demo badge of an approved ticket, meet and greet or backstage request, through the same function that makes a badge for an invitation.
 * Once per request: asked again (the organiser pressing twice, a retry after a conflict), it returns the badge that exists, even a stopped one, and writes nothing.
 * A request that is not approved, or a reward that is merch, makes nothing. Null also when the list of badges is full.
 */
export function issueForRequest(store: Store, request: RewardRequest, reward: Reward | undefined, fan: Fan | undefined, now: Date): Accreditation | null {
  const access = reward ? accessKindOf(reward.kind) : null
  if (!reward || !access || !fan || request.status !== 'aprobata' || request.fanId !== fan.id) return null
  const have = accreditationOfRequest(store, request.id)
  if (have) return have
  const rule = FRONTROW_ACCESS[access]
  const made = makeAccreditation(
    store,
    oameniState(store),
    { person_id: idOf(fan.id), post_id: '', invitation_id: idOf(request.id), type: 'fan', by: 'frontrow', zones: rule.zones.filter((z) => knownZone(store, z)), hours: rule.hours, frontrow: { fan_id: fan.id, request_id: request.id, fan_name: fan.name, reward: access } },
    now,
  )
  if (!made) return null
  patchOameni(store, { accreditations: [...accreditationsOf(oameniState(store)), made] })
  return made
}

/** Stops one Frontrow badge: the gate then refuses it and the fan's panel says so. Only a Frontrow badge can be stopped this way; a second call changes nothing. */
export function revokeFrontrowAccreditation(store: Store, accreditationId: string, by: string, now: Date): boolean {
  const state = oameniState(store)
  const target = accreditationsOf(state).find((a) => a.id === accreditationId)
  if (!target?.frontrow) return false
  if (target.revoked_at !== null) return true
  patchOameni(store, { accreditations: revokeAccreditations(store, state, (a) => a.id === accreditationId, by, 'frontrow', now) })
  return true
}

/**
 * The organiser decides a request in the store: one write for the points and the request, and, on an approval of a ticket, a meet and greet or a backstage access,
 * the demo badge in Scena's list. An approval that was already given (a second press, a retry after a conflict) finds the badge that exists, or makes the one that is missing.
 * A refusal changes only the request, and merch never makes a badge. An approved ticket also writes one `grant_ticket` intent in the outbox (once per request).
 */
export async function decideRequestInStore(store: Store, requestId: string, decision: RequestDecision, actor: Actor | null, now: Date): Promise<Result<DecidedRequest>> {
  const out = await mutateState(store, (s) => decideRequest(s, requestId, decision, actor, now))
  if (out.ok && decision.kind === 'approve') {
    const { state, request } = out.value
    const reward = state.rewards.find((w) => w.id === request.rewardId)
    issueForRequest(store, request, reward, state.fans.find((f) => f.id === request.fanId), now)
    // a festival ticket is something only the platform can issue: Scena writes down that it would ask for one (nothing is sent; see `domain/platform/outbox.ts`)
    if (reward?.kind === 'bilet') recordIntent(store, { type: 'grant_ticket', ref: request.id, detail: reward.id }, now)
  }
  return out
}
