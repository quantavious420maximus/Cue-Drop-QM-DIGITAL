import { getFan } from '../spine/fans'
import type { Store } from '../store'
import { confirmVerification, recordAttempt } from './attempts'
import { launchActive } from './launch'
import { verifyToken } from './token'
import type { Attempt, AttemptRecord } from './types'
import { ticketing } from '../platform'

type Err = { code: string; message: string }

/** What the shop (or a caller of the twin) says about who is buying. Nothing here is a card number. */
export interface PurchaseContext {
  session_id?: string | null
  device_id?: string | null
  /** An invented opaque string, never a card number. */
  card_fingerprint?: string | null
  queue_token?: string | null
  verification_code?: string | null
}

export const QUEUE_REQUIRED: Err = { code: 'QUEUE_REQUIRED', message: 'Lansarea e în desfășurare. Intră întâi în sala de așteptare și revino când îți vine rândul.' }
const VERIFICATION_REQUIRED: Err = { code: 'VERIFICATION_REQUIRED', message: 'Mai avem nevoie de un pas de verificare. Introdu codul de 6 cifre din pagina de plată.' }
const SLOW_QUEUE: Err = { code: 'SLOW_QUEUE', message: 'Comanda ta e în coada de verificare. Nu trebuie să faci nimic acum: te lăsăm să mergi mai departe imediat ce îți vine rândul.' }

/** Adding to the cart needs a valid admission token, but only while a launch is on. */
export function checkAddToCart(store: Store, ctx: PurchaseContext | null | undefined, now: Date): Err[] {
  if (!launchActive(store)) return []
  return verifyToken(ctx?.queue_token, ctx?.session_id, now) ? [] : [QUEUE_REQUIRED]
}

/** The moment the cart was created, from the journal; null when the journal has no such event. */
export function cartStartedAt(store: Store, cartId: string): string | null {
  const events = store.journal.all()
  for (let i = events.length - 1; i >= 0; i--) {
    if (events[i].type === 'cart.created' && events[i].subject === `cart:${cartId}`) return events[i].at
  }
  return null
}

/** The attempt as the rules see it, built from the cart and the context. Null when the cart has no e-mail yet. */
export function attemptFromCart(store: Store, cartId: string, ctx: PurchaseContext, now: Date): Attempt | null {
  const cart = ticketing(store).cart(cartId)
  if (!cart || !cart.email) return null
  const session = ctx.session_id ?? ''
  const fan = getFan(store, cart.email)
  return {
    session_id: session,
    device_id: ctx.device_id ?? `fara-dispozitiv:${session}`,
    card_fingerprint: ctx.card_fingerprint ?? null,
    email: cart.email,
    name: fan?.display_name ?? cart.email.split('@')[0],
    cart_id: cart.id,
    started_at: cartStartedAt(store, cartId) ?? now.toISOString(),
    submitted_at: now.toISOString(),
    quantity: cart.items.reduce((n, i) => n + (ticketing(store).product(i.sku)?.ticket_group === 'tickets' ? i.quantity : 0), 0),
    coupon_code: cart.applied_coupons[0] ?? null,
  }
}

function slowReleased(store: Store, sessionId: string): boolean {
  const entry = store.queue.get(sessionId)
  return entry !== undefined && entry.lane === 'slow' && entry.admitted_at !== null
}

/** A calm attempt is scored again when the cart changed since; one waiting for its extra step or for the slow queue is not. */
function current(store: Store, cartId: string, attempt: Attempt, now: Date, simulated: boolean): AttemptRecord {
  const kept = store.attempts.get(cartId)
  if (kept) {
    const a = kept.attempt
    const unchanged = a.quantity === attempt.quantity && a.email === attempt.email && a.coupon_code === attempt.coupon_code
    if (kept.decision !== 'trece' || unchanged) return kept
  }
  return recordAttempt(store, attempt, now, { simulated })
}

/**
 * Before the order is placed. While no launch is on this says nothing (empty list). During a launch it asks for a
 * valid token, scores the attempt and answers with the one step the shop must show: the queue, the simulated
 * verification, or the calm slow-queue message. A human who cleared the fan lets the order through.
 */
export function checkPlaceOrder(store: Store, cartId: string, ctx: PurchaseContext | null | undefined, now: Date, opts: { simulated?: boolean } = {}): Err[] {
  if (!launchActive(store)) return []
  const c = ctx ?? {}
  const cart = ticketing(store).cart(cartId)
  if (!cart || cart.order_number) return [] // the order itself answers for a missing or already placed cart
  if (!verifyToken(c.queue_token, c.session_id, now)) return [QUEUE_REQUIRED]
  const attempt = attemptFromCart(store, cartId, c, now)
  if (!attempt) return []
  const record = current(store, cartId, attempt, now, opts.simulated ?? false)
  if (record.cleared || record.decision === 'trece') return []
  if (record.decision === 'verificare') {
    if (record.verified) return []
    if (c.verification_code && c.verification_code.trim() !== '') {
      const r = confirmVerification(store, cartId, c.verification_code, now)
      return r.ok ? [] : r.errors
    }
    return [VERIFICATION_REQUIRED]
  }
  return slowReleased(store, attempt.session_id) ? [] : [SLOW_QUEUE]
}
