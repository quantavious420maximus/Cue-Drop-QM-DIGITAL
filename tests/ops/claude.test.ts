import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createClaude, EXTRACT_TIMEOUT_MS, INTERACTIVE_RETRIES, INTERACTIVE_TIMEOUT_MS, ModelError, modelEnabled, modelKeyOf, modelNote, withModelTrace, type SdkFactory } from '../../src/lib/claude'
import { errorClassOf, modelCallsLastHour, resetRuntime, runtime } from '../../src/lib/ops-runtime'
import { runHoldingStore } from '../../src/lib/store-lock'
import { setSwitch } from '../../src/domain/ops/switches'
import { syncFlags } from '../../src/lib/ops-runtime'
import { fullStore } from '../integration/helpers'
import { claudeSummaryWriter, clearSummaryCache, daySummaryOf } from '../../src/domain/consola/summary'
import { claudeClassifier } from '../../src/domain/suport/classifier'

beforeEach(() => resetRuntime())
afterEach(() => resetRuntime())

const REPLY = { content: [{ type: 'text', text: 'ok' }], stop_reason: 'end_turn' }
const BODY = { model: 'm', max_tokens: 10, messages: [{ role: 'user', content: 'x' }] } as never

/** A fake SDK that remembers how it was made. */
function fakeSdk(behaviour: () => Promise<unknown>) {
  const made: { apiKey: string; timeout: number; maxRetries: number }[] = []
  let calls = 0
  const factory: SdkFactory = (options) => {
    made.push(options)
    return { messages: { create: () => (calls++, behaviour()) } }
  }
  return { factory, made, calls: () => calls }
}

describe('constructorul unic al clientului de model', () => {
  it('pune timpul limită și reîncercările: 20 s și o reîncercare pentru ce așteaptă un om, 40 s pentru citirea documentelor, QM își ține bugetul scurt', async () => {
    const a = fakeSdk(async () => REPLY)
    await createClaude('k', { feature: 'support' }, a.factory).messages.create(BODY)
    expect(a.made).toEqual([{ apiKey: 'k', timeout: INTERACTIVE_TIMEOUT_MS, maxRetries: INTERACTIVE_RETRIES }])
    expect(INTERACTIVE_TIMEOUT_MS).toBe(20_000)
    const b = fakeSdk(async () => REPLY)
    await createClaude('k', { feature: 'extract', timeoutMs: EXTRACT_TIMEOUT_MS }, b.factory).messages.create(BODY)
    expect(b.made[0].timeout).toBe(40_000)
    const c = fakeSdk(async () => REPLY)
    await createClaude('k', { feature: 'qm', timeoutMs: 8000, maxRetries: 0 }, c.factory).messages.create(BODY)
    expect(c.made[0]).toEqual({ apiKey: 'k', timeout: 8000, maxRetries: 0 })
  })

  it('numără apelurile reușite și pe cele căzute, și ține ultima reușită și ultima cădere pe clase de eroare', async () => {
    const ok = createClaude('k', { feature: 'summary' }, fakeSdk(async () => REPLY).factory)
    await ok.messages.create(BODY)
    const timeout = Object.assign(new Error('Request timed out. a secret prompt text'), { name: 'APIConnectionTimeoutError' })
    const bad = createClaude('k', { feature: 'summary' }, fakeSdk(async () => Promise.reject(timeout)).factory)
    await expect(bad.messages.create(BODY)).rejects.toBe(timeout)
    expect(modelCallsLastHour()).toEqual({ total: 2, failed: 1, fallback: 1 })
    const svc = runtime().services.anthropic
    expect(svc.last_ok_at).not.toBeNull()
    expect(svc.last_fail_at).not.toBeNull()
    expect(svc.error_class).toBe('timeout')
    // the state keeps a class, never the message
    expect(JSON.stringify(runtime())).not.toContain('secret prompt')
  })

  it('clasele de eroare: timp depășit, cheie respinsă, prea multe cereri, serviciu căzut', () => {
    expect(errorClassOf(Object.assign(new Error('x'), { name: 'APIConnectionTimeoutError' }))).toBe('timeout')
    expect(errorClassOf(Object.assign(new Error('x'), { name: 'TimeoutError' }))).toBe('timeout')
    expect(errorClassOf(Object.assign(new Error('x'), { status: 401 }))).toBe('auth')
    expect(errorClassOf(Object.assign(new Error('x'), { status: 429 }))).toBe('rate_limit')
    expect(errorClassOf(Object.assign(new Error('x'), { status: 529 }))).toBe('server')
    expect(errorClassOf(new Error('x'))).toBe('other')
  })

  it('comutatorul „fără model”: nu se face niciun apel, iar cine a cerut primește o eroare pe care o prinde și cade pe varianta fără model', async () => {
    const store = fullStore()
    setSwitch(store, 'ai_off', true, 'owner', new Date())
    syncFlags(store)
    const sdk = fakeSdk(async () => REPLY)
    const client = createClaude('k', { feature: 'support' }, sdk.factory)
    await expect(client.messages.create(BODY)).rejects.toBeInstanceOf(ModelError)
    expect(sdk.calls()).toBe(0)
    expect(modelKeyOf({ ANTHROPIC_API_KEY: 'k' })).toBe('')
    expect(modelEnabled({ ANTHROPIC_API_KEY: 'k' })).toBe(false)
    // the next request sees the switch off again at once
    setSwitch(store, 'ai_off', false, 'owner', new Date())
    syncFlags(store)
    expect(modelKeyOf({ ANTHROPIC_API_KEY: ' k ' })).toBe('k')
    await expect(client.messages.create(BODY)).resolves.toBeDefined()
  })

  it('nu rulează cât magazia e ținută: un apel de model într-un job de magazie e refuzat și nu pleacă nimic', async () => {
    const sdk = fakeSdk(async () => REPLY)
    const client = createClaude('k', { feature: 'support' }, sdk.factory)
    await expect(runHoldingStore(() => client.messages.create(BODY))).rejects.toBeInstanceOf(ModelError)
    expect(sdk.calls()).toBe(0)
    // outside a job it runs
    await expect(client.messages.create(BODY)).resolves.toBeDefined()
  })

  it('urma muncii spune ce a făcut modelul: nimic, a răspuns, a căzut (cu motivul), era oprit', async () => {
    const good = createClaude('k', { feature: 'support' }, fakeSdk(async () => REPLY).factory)
    const late = createClaude('k', { feature: 'support' }, fakeSdk(async () => Promise.reject(Object.assign(new Error('t'), { name: 'APIConnectionTimeoutError' }))).factory)
    expect((await withModelTrace(async () => good.messages.create(BODY))).trace).toEqual({ asked: 1, failed: null })
    const failed = await withModelTrace(async () => late.messages.create(BODY).catch(() => null))
    expect(failed.trace).toEqual({ asked: 1, failed: 'timeout' })
    expect((await withModelTrace(async () => 1)).trace).toEqual({ asked: 0, failed: null })
  })

  it('mesajul de la timp depășit e clar și tradus, fără textul erorii', () => {
    expect(modelNote('ro', 'timeout')).toMatch(/nu a răspuns la timp.*fără model/)
    expect(modelNote('en', 'timeout')).toMatch(/did not answer in time.*without the model/)
    expect(modelNote('ro', 'switched_off')).toMatch(/oprite/)
    expect(modelNote('en', 'switched_off')).toMatch(/switched off/)
    for (const lang of ['ro', 'en'] as const) for (const k of ['timeout', 'switched_off', 'rate_limit', 'server', 'other'] as const) expect(modelNote(lang, k)).not.toMatch(/[\u2014\u2013]/)
  })

  it('un clasificator care așteaptă modelul și nu primește răspuns cade pe cuvintele-cheie, iar un rezumat la fel, cu motivul în urmă', async () => {
    const timeout = Object.assign(new Error('t'), { name: 'APIConnectionTimeoutError' })
    const client = createClaude('k', { feature: 'classify' }, fakeSdk(async () => Promise.reject(timeout)).factory)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const classify = claudeClassifier(client as any)
    const out = await withModelTrace(() => classify.classify('Unde pot schimba numele de pe bilet?'))
    expect(out.value).toBe('personalize_deadline')
    expect(out.trace.failed).toBe('timeout')

    clearSummaryCache()
    const store = fullStore()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const writer = claudeSummaryWriter(createClaude('k', { feature: 'summary' }, fakeSdk(async () => Promise.reject(timeout)).factory) as any)
    const now = new Date('2026-11-26T12:00:00Z')
    const first = await daySummaryOf(store, now, writer)
    expect(first.failed).toBe('timeout')
    expect(first.text.length).toBeGreaterThan(0)
  })
})
