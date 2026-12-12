import Anthropic from '@anthropic-ai/sdk'
import { AsyncLocalStorage } from 'node:async_hooks'
import type { Lang } from './i18n/lang'
import { currentFlags, errorClassOf, recordFail, recordModelCall, recordOk, type ErrorClass } from './ops-runtime'
import { isHoldingStore } from './store-lock'

/**
 * The one place an Anthropic client is made. Every model-backed feature of the app gets its client here, so every call has a time limit, a bounded
 * number of retries, a count on the status page, an answer to the „model calls off” switch, and a refusal to run while the store is held.
 */

/** QM keeps its own, shorter budget (it answers a person who is talking); every other interactive call may take up to this long. */
export const INTERACTIVE_TIMEOUT_MS = 20_000
/** Reading a whole regulation and writing its rules out takes longer than a sentence does. */
export const EXTRACT_TIMEOUT_MS = 40_000
export const QM_TIMEOUT_MS = 8_000
/** A timed-out generation may already have been billed. */
export const INTERACTIVE_RETRIES = 0

/** Which feature asks, for the count on the status page. */
export type ModelFeature = 'qm' | 'support' | 'classify' | 'offers' | 'summary' | 'network' | 'extract' | 'jackpot' | 'brief' | 'report'

export interface ModelOptions {
  feature: ModelFeature
  timeoutMs?: number
  maxRetries?: number
}

/** The slice of the SDK the wrapper uses; the tests give a fake. */
export interface SdkLike {
  messages: {
    create(body: never, options?: never): Promise<unknown>
    stream?(body: Anthropic.MessageCreateParamsNonStreaming, options?: { signal?: AbortSignal }): { finalMessage(): Promise<Anthropic.Message> }
  }
}
export type SdkFactory = (options: { apiKey: string; timeout: number; maxRetries: number }) => SdkLike

const realSdk: SdkFactory = (options) => new Anthropic(options) as unknown as SdkLike

/** The model could not be asked: it is switched off, or the call was about to be made inside a store job. */
export class ModelError extends Error {
  constructor(
    readonly kind: ErrorClass,
    message: string,
  ) {
    super(message)
    this.name = 'ModelError'
  }
}

/** What the person is told when the model did not answer, by the reason. Plain, in both languages; never the error's own text. */
const NOTE = {
  timeout: { ro: 'Modelul nu a răspuns la timp, așa că răspunsul vine din reguli, fără model.', en: 'The model did not answer in time, so this answer comes from the rules, without the model.' },
  switched_off: { ro: 'Apelurile către model sunt oprite de organizator, așa că răspunsul vine din reguli, fără model.', en: 'Model calls are switched off by the organiser, so this answer comes from the rules, without the model.' },
  rate_limit: { ro: 'Modelul e aglomerat acum, așa că răspunsul vine din reguli, fără model.', en: 'The model is busy right now, so this answer comes from the rules, without the model.' },
  other: { ro: 'Modelul nu a putut răspunde, așa că răspunsul vine din reguli, fără model.', en: 'The model could not answer, so this answer comes from the rules, without the model.' },
} as const

/** The sentence that says an answer came without the model, and why. */
export function modelNote(lang: Lang, kind: ErrorClass): string {
  const n = kind === 'timeout' ? NOTE.timeout : kind === 'switched_off' ? NOTE.switched_off : kind === 'rate_limit' ? NOTE.rate_limit : NOTE.other
  return n[lang]
}

/** What the model did during one piece of work: nothing asked, answered, or fell back (with the first reason). */
export interface ModelTrace {
  asked: number
  failed: ErrorClass | null
}
const traces = new AsyncLocalStorage<ModelTrace>()

/** Runs `job` and says what the model did meanwhile (every client made here reports to the trace of the work it runs in). */
export async function withModelTrace<T>(job: () => Promise<T>): Promise<{ value: T; trace: ModelTrace }> {
  const trace: ModelTrace = { asked: 0, failed: null }
  const value = await traces.run(trace, job)
  return { value, trace }
}

/** A trace entry for a model that was not asked at all (the switch is on): the work still says it did without it. */
export function noteSwitchedOff(): void {
  const t = traces.getStore()
  if (t && t.failed === null) t.failed = 'switched_off'
}

const note = (kind: ErrorClass | null): void => {
  const t = traces.getStore()
  if (!t) return
  t.asked++
  if (kind && t.failed === null) t.failed = kind
}

/** The key to use, or '' when none is set or the model is switched off: the callers read this where they used to read the key. */
export function modelKeyOf(env: { ANTHROPIC_API_KEY?: string }): string {
  if (currentFlags().ai_off) {
    noteSwitchedOff() // the work in progress, if it keeps a trace, says it was done without the model
    return ''
  }
  return (env.ANTHROPIC_API_KEY ?? '').trim()
}

/** True when a key is set and the switch is not on. */
export const modelEnabled = (env: { ANTHROPIC_API_KEY?: string }): boolean => modelKeyOf(env) !== ''

export interface ModelClient {
  messages: { create(body: Anthropic.MessageCreateParamsNonStreaming, options?: { signal?: AbortSignal }): Promise<Anthropic.Message> }
}

/**
 * A client for one feature. The wrapped call: refuses when the model is switched off (the caller falls back as it does for a failure) and when a store
 * job is held (a bug, never a normal case), has the timeout and retries set here, and counts what happens. A failure is rethrown as it was, so each caller
 * keeps its own way of falling back.
 */
export function createClaude(apiKey: string, options: ModelOptions, sdkFactory: SdkFactory = realSdk): ModelClient {
  const timeout = options.timeoutMs ?? INTERACTIVE_TIMEOUT_MS
  const maxRetries = options.maxRetries ?? INTERACTIVE_RETRIES
  let sdk: SdkLike | null = null
  return {
    messages: {
      async create(body, callOptions) {
        if (currentFlags().ai_off) {
          recordModelCall({ at: Date.now(), ok: false, fallback: true })
          note('switched_off')
          throw new ModelError('switched_off', 'Apelurile către model sunt oprite.')
        }
        if (isHoldingStore()) throw new ModelError('other', 'A model call was made while the store was held.')
        sdk ??= sdkFactory({ apiKey, timeout, maxRetries })
        try {
          const res = options.feature === 'jackpot' && sdk.messages.stream
            ? await sdk.messages.stream(body, callOptions).finalMessage()
            : (await (sdk.messages.create as (b: unknown, o?: unknown) => Promise<unknown>)(body, callOptions)) as Anthropic.Message
          recordOk('anthropic')
          recordModelCall({ at: Date.now(), ok: true, fallback: false })
          note(null)
          return res
        } catch (e) {
          const kind = errorClassOf(e)
          recordFail('anthropic', kind)
          recordModelCall({ at: Date.now(), ok: false, fallback: true })
          note(kind)
          // one structured line, never the message of the error or anything that was sent
          console.error(JSON.stringify({ scena: 'model_failure', feature: options.feature, error_class: kind }))
          throw e
        }
      },
    },
  }
}
