import { AttemptLimiter } from './limiter'

/**
 * How often one session may make something that reaches the model. One counter per feature, in memory on `globalThis` (each server instance counts for
 * itself, as every limit in the app does). The owner's session is counted too: the point is the credit, not the role.
 */
export const MODEL_LIMITS = {
  /** „Întreabă” on a ticket, and the same question through GraphQL. */
  ask: { max: 10, windowMs: 10 * 60_000 },
  /** A document read for rules (Juridic, a launch's regulation). */
  extract: { max: 6, windowMs: 10 * 60_000 },
  /** The offers' reasons and the network summaries over GraphQL. */
  write: { max: 20, windowMs: 10 * 60_000 },
} as const

export type LimitedFeature = keyof typeof MODEL_LIMITS

const KEY = Symbol.for('scena.model.limiters')
type WithLimiters = typeof globalThis & { [KEY]?: Map<LimitedFeature, AttemptLimiter> }

const limiterOf = (feature: LimitedFeature): AttemptLimiter => {
  const g = globalThis as WithLimiters
  const all = (g[KEY] ??= new Map())
  let l = all.get(feature)
  if (!l) all.set(feature, (l = new AttemptLimiter(MODEL_LIMITS[feature].max, MODEL_LIMITS[feature].windowMs)))
  return l
}

/** Counts one request of `key` (a session, and the ticket if there is one) for the feature; false when it has used its allowance in the window. */
export function takeModelRequest(feature: LimitedFeature, key: string, nowMs: number = Date.now()): boolean {
  const l = limiterOf(feature)
  if (l.isLimited(key, nowMs)) return false
  l.recordFailure(key, nowMs)
  return true
}

/** Forgets every count (tests). */
export function resetModelLimits(): void {
  delete (globalThis as WithLimiters)[KEY]
}

/** What a person is told when the allowance is used up. */
export const LIMIT_TEXT = {
  ro: 'Prea multe întrebări într-un timp scurt. Mai așteaptă câteva minute.',
  en: 'Too many questions in a short time. Wait a few minutes.',
} as const
