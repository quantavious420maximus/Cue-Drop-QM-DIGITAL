import type { ClaudeLike } from '../domain/qm/claude'
import { timeoutFor } from '../domain/jackpot/generate'
import { createClaude } from './claude'
import { readStore } from '../twin/request'
import { newJackpotLimiter, type JackpotDeps, type JackpotEnv } from './jackpot-server'
import type { AttemptLimiter } from './limiter'

const KEY = Symbol.for('scena.jackpot.limiter')
type WithLimiter = typeof globalThis & { [KEY]?: AttemptLimiter }

const realClaude = (key: string): ClaudeLike => createClaude(key, { feature: 'jackpot', timeoutMs: timeoutFor(6), maxRetries: 0 }) as ClaudeLike

/** The real dependencies of the generation route. The limit lives on `globalThis`, so every route bundle of one server instance counts together. */
export function jackpotDeps(): JackpotDeps {
  const g = globalThis as WithLimiter
  g[KEY] ??= newJackpotLimiter()
  return { env: process.env as JackpotEnv, now: () => new Date(), readStore, claudeFor: realClaude, limiter: g[KEY] }
}
