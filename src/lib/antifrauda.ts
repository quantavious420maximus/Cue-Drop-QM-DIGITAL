import { launchActive } from '../domain/antifrauda/launch'
import type { PurchaseContext } from '../domain/antifrauda/gate'
import { joinQueue, queueStatus, tickIfDue } from '../domain/antifrauda/queue'
import { verifyToken } from '../domain/antifrauda/token'
import type { Store } from '../domain/store'
import { DEVICE_COOKIE, QUEUE_SESSION_COOKIE, TOKEN_COOKIE } from './launch-cookies'

export { DEVICE_COOKIE, QUEUE_SESSION_COOKIE, TOKEN_COOKIE }

export interface CookieReader {
  get(name: string): { value: string } | undefined
}

/**
 * Who is buying, from the cookies. There is no card field in the shop, so no fingerprint is sent.
 * `verification_code` is the simulated code from the payment form.
 */
export function buyerContext(c: CookieReader, verificationCode?: string | null): PurchaseContext {
  return {
    session_id: c.get(QUEUE_SESSION_COOKIE)?.value ?? null,
    device_id: c.get(DEVICE_COOKIE)?.value ?? null,
    card_fingerprint: null,
    queue_token: c.get(TOKEN_COOKIE)?.value ?? null,
    verification_code: verificationCode && verificationCode.trim() !== '' ? verificationCode.trim() : null,
  }
}

const SESSION_ID = /^[A-Za-z0-9_-]{8,100}$/

export function validSessionId(id: unknown): id is string {
  return typeof id === 'string' && SESSION_ID.test(id)
}

export type WaitingRoomView =
  | { active: false }
  | { active: true; state: 'waiting' | 'admitted'; position: number; ahead: number; admitted: boolean; token: string | null; slow: boolean }
  | { active: true; state: 'invalid'; position: 0; ahead: 0; admitted: false; token: null; slow: false }

/**
 * What the waiting-room page shows for a session: it joins on the first call, rejoins when an admission ran out, and the
 * queue moves by itself every 3 seconds. Without a launch there is nothing to wait for.
 */
export function waitingRoom(store: Store, sessionId: unknown, now: Date): WaitingRoomView {
  if (!launchActive(store)) return { active: false }
  if (!validSessionId(sessionId)) return { active: true, state: 'invalid', position: 0, ahead: 0, admitted: false, token: null, slow: false }
  tickIfDue(store, now)
  let status = queueStatus(store, sessionId, now)
  if (status.state === 'absent' || status.state === 'expired') status = joinQueue(store, sessionId, now)
  return {
    active: true,
    state: status.admitted ? 'admitted' : 'waiting',
    position: status.position,
    ahead: status.ahead,
    admitted: status.admitted,
    token: status.token,
    slow: status.lane === 'slow',
  }
}

/** True when a launch is on and this visitor has no valid admission: the shop shows the link to the waiting room. */
export function needsWaitingRoom(store: Store, c: CookieReader, now: Date): boolean {
  if (!launchActive(store)) return false
  return !verifyToken(c.get(TOKEN_COOKIE)?.value, c.get(QUEUE_SESSION_COOKIE)?.value, now)
}

export { noticeOf, type Notice } from './launch-notice'
