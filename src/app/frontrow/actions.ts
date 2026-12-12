'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { bindClient, buyerEmailOf, createClientProfile, memberActorOf } from '../../domain/frontrow/binding'
import { fanHoldsTicket } from '../../domain/frontrow/holder'
import { verifyRemembered } from '../../domain/frontrow/remembered'
import { attemptReturn, cryptoBytes, enterFan } from '../../domain/frontrow/fans'
import { confirmReply, linkAccount, reactToFan } from '../../domain/frontrow/feed'
import { showcase } from '../../domain/frontrow/showcase'
import { fail, ok } from '../../domain/frontrow/result'
import { registerReferral } from '../../domain/frontrow/referrals'
import { requestReward } from '../../domain/frontrow/rewards'
import { submitProof } from '../../domain/frontrow/submissions'
import { WAYS, type Way } from '../../domain/frontrow/state'
import { mutateState, readState, writeState } from '../../domain/frontrow/store'
import type { FormState } from '../../lib/frontrow/form-state'
import { text } from '../../lib/frontrow/mission-input'
import { withFrontrow } from '../../lib/frontrow/runtime'
import { clearRef, declineLink, endFan, forgetRemembered, readRef, readTries, rememberedCookie, startFan, writeTries } from '../../lib/frontrow/session'
import { roleSecret } from '../../lib/gate'
import { currentRoleClaim, refuseUnless } from '../../lib/session'

const errors = (...codes: string[]): FormState => ({ codes })
const refresh = () => revalidatePath('/', 'layout')
const refreshFan = () => revalidatePath('/frontrow', 'layout')

/** The fan's own actions. A fan is a `client` session (or the owner, who may try the area): any other role is refused before anything is read. */
export async function enterFanAction(_prev: FormState, fd: FormData): Promise<FormState> {
  if (await refuseUnless('client')) return errors('staff_session')
  // a signed-in buyer uses the account, not a second code, and is never signed out of the shop by entering here
  if (buyerEmailOf(await currentRoleClaim())) return errors('use_account')
  if (!roleSecret(process.env)) return errors('generic')
  const ref = await readRef()
  const r = await withFrontrow((store) =>
    mutateState(store, async (s) => {
      const entered = await enterFan(s, text(fd, 'name'), cryptoBytes, new Date())
      if (!entered.ok || !ref) return entered
      // a friend who came in through a personal link is noted in the same write; a refusal (own link, unknown code) just leaves the fan without an inviter
      const noted = registerReferral(entered.value.state, entered.value.fan.id, ref, new Date())
      return noted.ok ? { ...entered, value: { ...entered.value, state: noted.value.state } } : entered
    }),
  )
  if (!r.ok) return errors(...r.errors.map((e) => e.code))
  if (!(await startFan(r.value.fan))) return errors('generic')
  if (ref) await clearRef()
  refresh()
  return { ok: true, code: r.value.code }
}

/** Coming back with the code, under the limits of the session and of the whole app. The answer to a wrong code is always the same. */
export async function returnFanAction(_prev: FormState, fd: FormData): Promise<FormState> {
  if (await refuseUnless('client')) return errors('staff_session')
  if (buyerEmailOf(await currentRoleClaim())) return errors('use_account')
  const now = new Date()
  const session = await readTries()
  const out = await withFrontrow(async (store) => {
    const prev = readState(store)
    const r = await attemptReturn(prev, text(fd, 'code'), session, now)
    writeState(store, prev, r.state)
    return r
  })
  await writeTries(out.session)
  if (out.blocked) return errors('too_many')
  if (!out.fan) return errors('code_unknown')
  if (!(await startFan(out.fan))) return errors('generic')
  refresh()
  redirect('/frontrow/eu')
}

/**
 * Leaving Frontrow. A fan who came in with a code is signed out of Frontrow. A buyer is not signed out of anything: their profile is tied to the account and is there at the next visit,
 * so they go back to their client page. A staff, artist or organiser session is left as it is.
 */
export async function leaveFanAction(): Promise<void> {
  const ended = await endFan()
  refresh()
  redirect(!ended && buyerEmailOf(await currentRoleClaim()) ? '/demo/client' : '/frontrow')
}

/** The buyer of this request, or null when the session is not a client with a buyer (a code fan, staff, the owner, nobody). */
async function buyerSession(): Promise<string | null> {
  if (await refuseUnless('client')) return null
  return buyerEmailOf(await currentRoleClaim())
}

/** The first step of a buyer: the name shown in the feed and the boards. The profile is made already tied to the account, without a code. Asked again, it changes nothing. */
export async function startProfileAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = await buyerSession()
  if (!email) return errors('client_missing')
  const r = await withFrontrow((store) => mutateState(store, (s) => createClientProfile(s, email, text(fd, 'name'), new Date())))
  if (!r.ok) return errors(...r.errors.map((e) => e.code))
  refresh()
  redirect('/frontrow/eu')
}

/**
 * Ties the points of an old profile to the account of the signed-in buyer, once, by the button. The profile is the one this browser entered as (the signed cookie) or the one whose
 * entry code was typed (under the same limits as coming back). Nothing moves: the profile keeps its journal, posts, rewards, referral and accreditations; only the tie is written.
 * If the account already has a profile, or the profile is tied to another account, it is refused and nothing changes.
 */
export async function linkProfileAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = await buyerSession()
  if (!email) return errors('client_missing')
  const typed = text(fd, 'code').trim()
  const now = new Date()
  if (typed === '') {
    const mem = await rememberedCookie()
    const r = await withFrontrow((store) =>
      mutateState(store, async (s) => {
        const fan = mem ? await verifyRemembered(mem.secret, mem.value, s, Math.floor(now.getTime() / 1000)) : null
        return fan ? bindClient(s, fan.id, email, now) : fail('no_remembered', 'No profile to link.')
      }),
    )
    if (!r.ok) return errors(...r.errors.map((e) => e.code))
  } else {
    const session = await readTries()
    const out = await withFrontrow(async (store) => {
      const prev = readState(store)
      const tried = await attemptReturn(prev, typed, session, now)
      writeState(store, prev, tried.state)
      if (!tried.fan) return { tried, bound: null }
      // the profile of this code, tied in its own write (the state of the failed-tries count is already stored)
      const bound = await mutateState(store, (s) => bindClient(s, tried.fan!.id, email, now))
      return { tried, bound }
    })
    await writeTries(out.tried.session)
    if (out.tried.blocked) return errors('too_many')
    if (!out.bound) return errors('code_unknown')
    if (!out.bound.ok) return errors(...out.bound.errors.map((e) => e.code))
  }
  await forgetRemembered()
  refresh()
  redirect('/frontrow/eu')
}

/** „Nu acum” on the offer to link: the offer is not made again in this browser. The profile stays as it was and can still be linked with its code. */
export async function declineLinkAction(): Promise<void> {
  if (await buyerSession()) await declineLink()
  refresh()
  redirect('/frontrow')
}

export async function submitProofAction(_prev: FormState, fd: FormData): Promise<FormState> {
  if (await refuseUnless('client')) return errors('not_allowed')
  const claim = await currentRoleClaim()
  const way = text(fd, 'way') as Way
  const r = await withFrontrow((store) => mutateState(store, (s) => submitProof(s, { missionId: text(fd, 'mission'), link: text(fd, 'link'), way: WAYS.includes(way) ? way : 'propriu' }, memberActorOf(s, claim), new Date())))
  if (!r.ok) return errors(...r.errors.map((e) => e.code))
  refreshFan()
  return { ok: true, notice: 'fr.miss.sent' }
}

/** "Am răspuns": the fan confirms a reply to a post of the feed. The check is simulated in the demo. The answer says how many points it gave, or that the daily limit took them. */
export async function replyAction(_prev: FormState, fd: FormData): Promise<FormState> {
  if (await refuseUnless('client')) return errors('not_allowed')
  const claim = await currentRoleClaim()
  const r = await withFrontrow((store) => mutateState(store, (s) => confirmReply(s, text(fd, 'post'), memberActorOf(s, claim), new Date())))
  if (!r.ok) return errors(...r.errors.map((e) => e.code))
  refreshFan()
  return r.value.given > 0 ? { ok: true, notice: 'fr.feed.gave', n: r.value.given } : { ok: true, notice: 'fr.feed.gaveZero' }
}

/** "Leagă contul": SIMULATED. Only the shape of the handle is checked; no network is called and nothing is read or stored beyond the name typed. */
export async function linkAccountAction(_prev: FormState, fd: FormData): Promise<FormState> {
  if (await refuseUnless('client')) return errors('not_allowed')
  const claim = await currentRoleClaim()
  const r = await withFrontrow((store) => mutateState(store, (s) => linkAccount(s, { network: text(fd, 'network'), handle: text(fd, 'handle') }, memberActorOf(s, claim), new Date())))
  if (!r.ok) return errors(...r.errors.map((e) => e.code))
  refreshFan()
  return { ok: true, notice: 'fr.link.done', handle: r.value.link.handle }
}

/** Takes a reward (merch, at once) or asks for it (the others: points held, an organiser decides). */
export async function requestRewardAction(_prev: FormState, fd: FormData): Promise<FormState> {
  if (await refuseUnless('client')) return errors('not_allowed')
  const claim = await currentRoleClaim()
  // whether the fan holds a ticket is worked out inside the write, from the orders in the store, on the same state the request is checked against
  const r = await withFrontrow((store) =>
    mutateState(store, (s) => {
      const actor = memberActorOf(s, claim)
      return requestReward(s, text(fd, 'reward'), actor, new Date(), { ticketHolder: !!actor?.fanId && fanHoldsTicket(s, store, actor.fanId) })
    }),
  )
  if (!r.ok) return errors(...r.errors.map((e) => e.code))
  refreshFan()
  return { ok: true, notice: r.value.request.auto ? 'fr.shop.gotAuto' : 'fr.shop.requested' }
}

export async function quickEntry(): Promise<FormState> {
  const claim = await currentRoleClaim()
  if (await refuseUnless('client') || (claim && claim.role !== 'client')) return errors('staff_session')
  const existing = await withFrontrow(store => {
    const state = readState(store)
    if (process.env.NODE_ENV === 'development' || process.env.SCENA_FRONTROW_DEMO === '1') {
      const next = showcase(state, new Date())
      if (next !== state) writeState(store, state, next)
    }
    return memberActorOf(state, claim)?.fanId
  })
  if (existing) {
    refresh()
    return { ok: true }
  }
  if (claim) return errors('use_account')
  const fd = new FormData()
  fd.set('name', 'Fan ' + crypto.randomUUID().slice(0, 6))
  return enterFanAction({}, fd)
}

export async function reactionAction(_prev: FormState, fd: FormData): Promise<FormState> {
  if (await refuseUnless('client')) return errors('not_allowed')
  const claim = await currentRoleClaim()
  const r = await withFrontrow(store => mutateState(store, s =>
    reactToFan(s, text(fd, 'post'), text(fd, 'kind'), text(fd, 'message'), memberActorOf(s, claim), new Date())))
  if (!r.ok) return errors(...r.errors.map(e => e.code))
  refreshFan()
  return { ok: true }
}

export async function followAction(_prev: FormState, fd: FormData): Promise<FormState> {
  if (await refuseUnless('client')) return errors('not_allowed')
  const claim = await currentRoleClaim()
  const id = text(fd, 'artist')
  const result = await withFrontrow(store => mutateState(store, s => {
    const fan = s.fans.find(f => f.id === memberActorOf(s, claim)?.fanId)
    if (!fan || !s.artists.some(a => a.id === id)) return fail('not_allowed', 'Invalid artist or fan.')
    const selected = new Set(fan.following)
    if (text(fd, 'follow') === 'yes') selected.add(id)
    else selected.delete(id)
    return ok({ state: { ...s, fans: s.fans.map(f => f === fan ? { ...fan, following: [...selected] } : f) } })
  }))
  if (!result.ok) return errors('not_allowed')
  refreshFan()
  return { ok: true }
}
