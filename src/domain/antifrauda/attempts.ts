import { createHmac } from 'node:crypto'
import { append } from '../journal'
import { getFan, upsertFan } from '../spine/fans'
import type { Store } from '../store'
import type { FanProfile } from '../types'
import { moveToSlowQueue } from './queue'
import { scoreAttempt } from './score'
import { queueSecret } from './token'
import type { Attempt, AttemptRecord, Result } from './types'

type Err = { code: string; message: string }
const fail = <T>(...errors: Err[]): Result<T> => ({ ok: false, errors })

/** A score counts toward a fan's risk for a day. */
export const RECENT_MS = 24 * 60 * 60 * 1000

/** The six digits of the simulated extra step. Derived from the cart, so the same cart always shows the same code. Never a real code. */
export function verificationCode(cartId: string): string {
  const n = Number.parseInt(createHmac('sha256', queueSecret()).update(`verification|${cartId}`).digest('hex').slice(0, 8), 16)
  return String(n % 1_000_000).padStart(6, '0')
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/** The highest score among the fan's recent attempts that no human has cleared. */
export function recentRisk(store: Store, email: string, now: Date): number {
  let top = 0
  for (const r of store.attempts.values()) {
    if (r.cleared || !same(r.attempt.email, email)) continue
    if (now.getTime() - Date.parse(r.scored_at) > RECENT_MS) continue
    top = Math.max(top, r.score)
  }
  return top
}

/**
 * Scores the attempt, keeps it, writes `risk.scored`, raises the fan's `risk_score` to the highest recent one and,
 * for the slow-queue decision, moves the session to the slow queue. The extra step of `verificare` is a simulated
 * 6-digit code the shop shows on screen.
 */
export function recordAttempt(store: Store, attempt: Attempt, now: Date, opts: { simulated?: boolean } = {}): AttemptRecord {
  const simulated = opts.simulated ?? false
  const scored = scoreAttempt(store, attempt, now)
  const record: AttemptRecord = {
    attempt,
    ...scored,
    scored_at: now.toISOString(),
    verification_code: scored.decision === 'verificare' ? verificationCode(attempt.cart_id) : null,
    verified: false,
    cleared: false,
    synthetic: true,
    simulated,
  }
  store.attempts.set(attempt.cart_id, record)
  append(
    store,
    {
      type: 'risk.scored',
      actor: null,
      subject: `cart:${attempt.cart_id}`,
      data: { session_id: attempt.session_id, score: scored.score, decision: scored.decision, reasons: scored.reasons, simulated },
      synthetic: true,
    },
    now,
  )
  const existing = getFan(store, attempt.email)
  upsertFan(store, { email: attempt.email, ...(existing ? {} : { display_name: attempt.name }), risk_score: recentRisk(store, attempt.email, now) })
  if (scored.decision === 'coada_lenta') moveToSlowQueue(store, attempt.session_id, now, { synthetic: simulated })
  return record
}

/** The code to show on screen while the cart waits for its extra step; null when there is no such step. */
export function pendingVerification(store: Store, cartId: string): { code: string } | null {
  const r = store.attempts.get(cartId)
  return r && r.decision === 'verificare' && !r.verified && !r.cleared && r.verification_code ? { code: r.verification_code } : null
}

export function confirmVerification(store: Store, cartId: string, code: string, now: Date): Result<AttemptRecord> {
  const r = store.attempts.get(cartId)
  if (!r || r.decision !== 'verificare') return fail({ code: 'NO_VERIFICATION', message: 'Coșul acesta nu are de făcut un pas de verificare.' })
  if (r.verified) return { ok: true, value: r }
  if (r.verification_code === null || code.trim() !== r.verification_code) {
    return fail({ code: 'VERIFICATION_REQUIRED', message: 'Codul nu este cel afișat în pagină. Încearcă din nou.' })
  }
  const next: AttemptRecord = { ...r, verified: true }
  store.attempts.set(cartId, next)
  append(store, { type: 'risk.verified', actor: r.attempt.email, subject: `cart:${cartId}`, data: { simulated: r.simulated }, synthetic: true }, now)
  return { ok: true, value: next }
}

/**
 * A human clears a fan: the risk score goes back to 0 and the fan's earlier attempts stop counting, so the fan gets
 * offers and a place in the leaderboard again. Nobody stays blocked by an automatic decision.
 */
export function clearRisk(store: Store, fanId: string, by: string, now: Date): Result<FanProfile> {
  const fan = getFan(store, fanId)
  if (!fan) return fail({ code: 'FAN_NOT_FOUND', message: `Fanul ${fanId} nu există.` })
  for (const [key, r] of [...store.attempts.entries()]) {
    if (!r.cleared && same(r.attempt.email, fan.email)) store.attempts.set(key, { ...r, cleared: true })
  }
  const next = upsertFan(store, { email: fan.email, risk_score: 0 })
  append(store, { type: 'risk.cleared', actor: by, subject: fan.id, data: { previous_score: fan.risk_score }, synthetic: true }, now)
  return { ok: true, value: next }
}
