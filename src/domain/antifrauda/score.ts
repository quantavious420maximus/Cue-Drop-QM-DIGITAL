import { activeRulesAt } from '../spine/rules'
import type { Store } from '../store'
import { getRiskRules, getThresholds } from './rules'
import type { Attempt, Decision, Reason, RiskRule, RuleId, Scored } from './types'
import { ticketing } from '../platform'

/** Lower case, no dots in the local part, nothing after a `+`. */
export function normaliseEmail(email: string): string {
  const [local, ...rest] = email.trim().toLowerCase().split('@')
  const domain = rest.join('@')
  const base = local.split('+')[0].replaceAll('.', '')
  return domain === '' ? base : `${base}@${domain}`
}

/** The normalised e-mail without its trailing digits: ana1@x, ana.2@x and ana+z@x are one family. */
export function emailFamily(email: string): string {
  const [local, ...rest] = normaliseEmail(email).split('@')
  const stripped = local.replace(/\d+$/, '')
  return `${stripped === '' ? local : stripped}@${rest.join('@')}`
}

const DEFAULT_LIMIT = 6

/**
 * The ticket limit per person: the smallest confirmed `tickets.limit` valid today, or the default.
 * A limit scoped to certain products (`applies_to_skus`, as the one of another organiser's shop) is not this shop's limit.
 */
export function ticketLimit(store: Store, now: Date, fallback = DEFAULT_LIMIT): number {
  const values = activeRulesAt(store, 'tickets.limit', now)
    .filter((r) => !r.applies_to_skus || r.applies_to_skus.length === 0)
    .map((r) => Number.parseInt(r.value, 10))
    .filter((n) => Number.isInteger(n) && n > 0)
  return values.length > 0 ? Math.min(...values) : fallback
}

const MINUTE = 60_000

interface Context {
  store: Store
  attempt: Attempt
  now: Date
  others: Attempt[]
}

type Check = (rule: RiskRule, c: Context) => boolean

const CHECKS: Record<RuleId, Check> = {
  too_fast: (rule, { attempt }) => Date.parse(attempt.submitted_at) - Date.parse(attempt.started_at) < rule.params.seconds * 1000,

  shared_device: (rule, { attempt, now, others }) => {
    const from = now.getTime() - rule.params.window_minutes * MINUTE
    const carts = new Set([attempt.cart_id])
    for (const o of others) if (o.device_id === attempt.device_id && Date.parse(o.started_at) >= from) carts.add(o.cart_id)
    return carts.size > rule.params.max_carts
  },

  shared_card: (rule, { attempt, others }) => {
    if (!attempt.card_fingerprint) return false
    const emails = new Set([attempt.email.trim().toLowerCase()])
    for (const o of others) if (o.card_fingerprint === attempt.card_fingerprint) emails.add(o.email.trim().toLowerCase())
    return emails.size > rule.params.max_emails
  },

  similar_email: (rule, { store, attempt, others }) => {
    const family = emailFamily(attempt.email)
    const buyers = new Set([attempt.email.trim().toLowerCase()])
    for (const email of [...others.map((o) => o.email), ...ticketing(store).orders().map((o) => o.email)]) {
      if (emailFamily(email) === family) buyers.add(email.trim().toLowerCase())
    }
    return buyers.size > rule.params.max_buyers
  },

  over_limit: (rule, { store, attempt, now }) => {
    const person = normaliseEmail(attempt.email)
    const owned = ticketing(store).tickets().filter((t) => normaliseEmail(t.customer_email) === person).length
    return owned + attempt.quantity > ticketLimit(store, now, rule.params.default_limit)
  },

  own_code: (_rule, { store, attempt }) => {
    if (!attempt.coupon_code) return false
    const owner = ticketing(store).couponOwner(attempt.coupon_code.trim().toUpperCase())
    if (owner === undefined) return false
    const ownerEmail = store.fans.get(owner)?.email ?? (owner.includes('@') ? owner : null)
    return ownerEmail !== null && normaliseEmail(ownerEmail) === normaliseEmail(attempt.email)
  },
}

export function decide(score: number, store: Store): Decision {
  const t = getThresholds(store)
  if (score >= t.coada_lenta) return 'coada_lenta'
  if (score >= t.verificare) return 'verificare'
  return 'trece'
}

/**
 * The score of one attempt: the points of every rule that fires, added up and capped at 100, each with its reason.
 * It reads the store and writes nothing. The attempt itself is left out of "the others" when it is already stored.
 */
export function scoreAttempt(store: Store, attempt: Attempt, now: Date): Scored {
  const others = [...store.attempts.values()].map((r) => r.attempt).filter((a) => a.cart_id !== attempt.cart_id)
  const reasons: Reason[] = []
  for (const rule of getRiskRules(store)) {
    if (rule.points > 0 && CHECKS[rule.id](rule, { store, attempt, now, others })) {
      reasons.push({ rule: rule.id, label: rule.label, points: rule.points })
    }
  }
  const score = Math.min(100, reasons.reduce((n, r) => n + r.points, 0))
  return { score, reasons, decision: decide(score, store) }
}
