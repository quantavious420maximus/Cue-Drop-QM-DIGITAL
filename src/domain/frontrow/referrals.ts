import { REFERRAL_POINTS } from './config'
import { appendPoints } from './journal'
import { fail, ok, type Result } from './result'
import type { Fan, FrontrowState, Referral } from './state'

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function hash(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/**
 * The code of a fan's personal link `/frontrow/r/<code>`: seven letters and digits worked out from the fan's id and entry time, so every fan
 * (the seed too) has one and nothing more has to be stored. It is not a secret: it only says who invited.
 */
export function refCodeOf(fan: Pick<Fan, 'id' | 'createdAt'>): string {
  let h = hash(`frontrow-ref-v1|${fan.id}|${fan.createdAt}`)
  let out = ''
  for (let i = 0; i < 7; i++) {
    out += ALPHABET[h & 31]
    h = i === 3 ? hash(`${out}|${fan.id}`) : h >>> 5
  }
  return out
}

export const normaliseRefCode = (typed: string): string => typed.toUpperCase().replace(/[^A-Z0-9]/g, '')

export const fanByRefCode = (state: FrontrowState, typed: string): Fan | undefined => {
  const code = normaliseRefCode(typed)
  return code.length === 7 ? state.fans.find((f) => refCodeOf(f) === code) : undefined
}

/**
 * A new fan came in through the link of `code`. It is kept when the code belongs to somebody else, the friend has no inviter yet (the first one
 * stays, a second link changes nothing) and has no approved post yet. Nothing is paid here.
 */
export function registerReferral(state: FrontrowState, friendId: string, code: string, now: Date): Result<{ state: FrontrowState; referral: Referral }> {
  const friend = state.fans.find((f) => f.id === friendId)
  if (!friend) return fail('fan_missing', 'Enter first.')
  const inviter = fanByRefCode(state, code)
  if (!inviter) return fail('ref_unknown', 'This invitation link does not exist.')
  if (inviter.id === friend.id) return fail('ref_self', 'You cannot invite yourself.')
  if (state.referrals.some((r) => r.id === friend.id)) return fail('ref_already', 'This friend already has an inviter.')
  if (state.submissions.some((s) => s.fanId === friend.id && s.status === 'aprobata')) return fail('ref_not_new', 'Only a new fan can be invited.')
  const referral: Referral = { id: friend.id, inviterId: inviter.id, at: now.toISOString(), paidAt: null }
  return ok({ state: { ...state, referrals: [...state.referrals, referral] }, referral })
}

/**
 * Called when a post of `friendId` was just approved: if this is the friend's first approved post and the friend came through a link, the inviter
 * gets the points, once (the journal refuses a second line for the same friend, and the referral is marked paid).
 */
export function payReferral(state: FrontrowState, friendId: string, now: Date): FrontrowState {
  const referral = state.referrals.find((r) => r.id === friendId)
  if (!referral || referral.paidAt !== null) return state
  if (referral.inviterId === friendId || !state.fans.some((f) => f.id === referral.inviterId)) return state
  if (state.submissions.filter((s) => s.fanId === friendId && s.status === 'aprobata').length !== 1) return state
  const w = appendPoints(state.journal, { fanId: referral.inviterId, delta: REFERRAL_POINTS, reason: 'referral', ref: friendId }, now)
  if (!w.ok) return state
  const paid: Referral = { ...referral, paidAt: now.toISOString() }
  return { ...state, journal: w.value.journal, referrals: state.referrals.map((r) => (r.id === friendId ? paid : r)) }
}

export interface ReferralSummary {
  code: string
  /** Friends who came in through the link. */
  friends: number
  /** Friends whose first approved post has paid. */
  paid: number
  points: number
}

export function referralSummary(state: FrontrowState, fanId: string): ReferralSummary | null {
  const fan = state.fans.find((f) => f.id === fanId)
  if (!fan) return null
  const mine = state.referrals.filter((r) => r.inviterId === fanId)
  const paid = mine.filter((r) => r.paidAt !== null)
  return { code: refCodeOf(fan), friends: mine.length, paid: paid.length, points: state.journal.filter(e => e.reason === 'referral' && e.fanId === fanId).reduce((sum,e) => sum + e.delta,0) }
}
