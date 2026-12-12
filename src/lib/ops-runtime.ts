import { flagsOf, qmLangOf } from '../domain/ops/switches'
import { DEFAULT_QM_LANG, type Flags, type QmLang } from '../domain/ops/types'
import type { Store } from '../domain/store'

/**
 * What this server instance knows about its own health and about the switches, kept in memory (on `globalThis`, so every route bundle shares it).
 * The switches themselves live in the store; this holds the copy of them as of the last request that read the store, which is how code that has
 * no store at hand (the model client, the voice route) can still obey them at once. Nothing here is secret: no key, no payload, no person.
 */
export type ServiceId = 'store' | 'anthropic' | 'elevenlabs' | 'heygen' | 'runpod'
export type ErrorClass = 'timeout' | 'network' | 'rate_limit' | 'auth' | 'server' | 'bad_request' | 'refused' | 'switched_off' | 'conflict' | 'other'

export interface ServiceHealth {
  last_ok_at: string | null
  last_fail_at: string | null
  error_class: ErrorClass | null
}

export interface ModelCall {
  at: number
  ok: boolean
  /** The call was not made or failed and the keyless variant answered. */
  fallback: boolean
}

interface Runtime {
  flags: Flags
  flags_at: string | null
  qm_lang: QmLang
  services: Record<ServiceId, ServiceHealth>
  /** The table the oldest journal events are moved to (not a service the stage depends on: when it fails the journal simply stays in the row). */
  journal: ServiceHealth
  calls: ModelCall[]
  last_write_at: string | null
  started_at: string
}

const KEY = Symbol.for('scena.ops.runtime')
type WithRuntime = typeof globalThis & { [KEY]?: Runtime }

const NO_FLAGS: Flags = { ai_off: false, voice_off: false, emitter_off: false, clock_paused: false, read_only: false }
const blank = (): ServiceHealth => ({ last_ok_at: null, last_fail_at: null, error_class: null })

export function runtime(): Runtime {
  const g = globalThis as WithRuntime
  g[KEY] ??= { flags: { ...NO_FLAGS }, flags_at: null, qm_lang: DEFAULT_QM_LANG, services: { store: blank(), anthropic: blank(), elevenlabs: blank(), heygen: blank(), runpod: blank() }, journal: blank(), calls: [], last_write_at: null, started_at: new Date().toISOString() }
  g[KEY].services.heygen ??= blank()
  g[KEY].services.runpod ??= blank()
  return g[KEY]
}

/** Forgets everything (for tests). */
export function resetRuntime(): void {
  delete (globalThis as WithRuntime)[KEY]
}

/** The language QM replies in, as of the last request that read the store. */
export const currentQmLang = (): QmLang => runtime().qm_lang

/** The switches as of the last request that read the store. */
export const currentFlags = (): Flags => runtime().flags

/** Copies the switches of a store that was just read. Called by every read of the store. */
export function syncFlags(store: Store, now: Date = new Date()): Flags {
  const r = runtime()
  r.flags = flagsOf(store)
  r.qm_lang = qmLangOf(store)
  r.flags_at = now.toISOString()
  return r.flags
}

export function recordOk(service: ServiceId, now: Date = new Date()): void {
  runtime().services[service].last_ok_at = now.toISOString()
}

export function recordFail(service: ServiceId, errorClass: ErrorClass, now: Date = new Date()): void {
  const s = runtime().services[service]
  s.last_fail_at = now.toISOString()
  s.error_class = errorClass
}

export function recordJournal(outcome: { ok: true } | { ok: false; errorClass: ErrorClass }, now: Date = new Date()): void {
  const j = runtime().journal
  if (outcome.ok) j.last_ok_at = now.toISOString()
  else {
    j.last_fail_at = now.toISOString()
    j.error_class = outcome.errorClass
  }
}

export function recordWrite(now: Date = new Date()): void {
  runtime().last_write_at = now.toISOString()
}

const HOUR = 3_600_000
const KEEP = 2000

export function recordModelCall(call: ModelCall): void {
  const r = runtime()
  r.calls.push(call)
  if (r.calls.length > KEEP) r.calls.splice(0, r.calls.length - KEEP)
}

/** The model calls of the last hour on this instance. */
export function modelCallsLastHour(nowMs: number = Date.now()): { total: number; failed: number; fallback: number } {
  const recent = runtime().calls.filter((c) => nowMs - c.at < HOUR)
  return { total: recent.length, failed: recent.filter((c) => !c.ok).length, fallback: recent.filter((c) => c.fallback).length }
}

/** The class of an error, for the status page and the log: never its message, which may carry what was sent. */
export function errorClassOf(error: unknown): ErrorClass {
  if (typeof error !== 'object' || error === null) return 'other'
  const e = error as { name?: unknown; status?: unknown; kind?: unknown }
  if (typeof e.kind === 'string' && ['timeout', 'network', 'rate_limit', 'auth', 'server', 'bad_request', 'refused', 'switched_off', 'conflict'].includes(e.kind)) return e.kind as ErrorClass
  const name = String(e.name ?? '')
  if (/timeout|abort/i.test(name)) return 'timeout'
  if (/connection|fetch|network/i.test(name)) return 'network'
  if (/conflict/i.test(name)) return 'conflict'
  const status = typeof e.status === 'number' ? e.status : null
  if (status === 429) return 'rate_limit'
  if (status === 401 || status === 403) return 'auth'
  if (status !== null && status >= 500) return 'server'
  if (status !== null && status >= 400) return 'bad_request'
  return 'other'
}
