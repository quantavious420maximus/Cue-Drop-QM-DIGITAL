import { describe, expect, it } from 'vitest'
import { postSub, ROLE_COOKIE, signRoleSession, type RoleClaim } from '../../src/domain/acces/token'
import { briefFacts, templateBrief } from '../../src/domain/control/brief'
import { BRIEF_MAX_TOKENS, BRIEF_PER_HOUR, BRIEF_TIMEOUT_MS, composeBrief } from '../../src/domain/control/brief-text'
import { ALL_SCOPE, scopeOf } from '../../src/domain/control/scope'
import type { ClaudeLike } from '../../src/domain/qm/claude'
import { ungroundedNumbers } from '../../src/domain/qm/grounding'
import { handleBrief } from '../../src/lib/brief-server'
import { GATE_COOKIE, signSession } from '../../src/lib/gate'
import { newLimiters, type QmDeps, type QmEnv } from '../../src/lib/qm-server'
import { at, controlStore } from './helpers'

const NOW = at(19, 30)
const store = controlStore()
const facts = briefFacts(store, NOW, ALL_SCOPE)

const fake = (text: string, onCall?: (body: unknown, opts: unknown) => void): ClaudeLike => ({
  messages: {
    create: async (body, opts) => {
      onCall?.(body, opts)
      return { stop_reason: 'end_turn', content: [{ type: 'text', text }] } as never
    },
  },
})

describe('faptele brieful de tură', () => {
  it('au ce a fost, ce e deschis, ce urmează și cine intră de tură', () => {
    expect(facts.happened.inside).toBeGreaterThan(0)
    expect(facts.happened.hottest).not.toBeNull()
    expect(facts.open.total).toBeGreaterThanOrEqual(0)
    expect(facts.forecast.alerts.length).toBeGreaterThan(0)
    expect(facts.next_shift.starting_in_two_hours).toBeGreaterThanOrEqual(0)
    expect(facts.hours).toBe(2)
  })

  it('sunt tăiate pe scop: un departament vede locurile și oamenii lui, nu pe ai altora', () => {
    const bars = briefFacts(store, NOW, scopeOf(store, 'F60')!)
    expect(bars.scope).not.toBe(facts.scope)
    expect(bars.happened.hottest).toBeNull()
    expect(bars.forecast.hottest).toBeNull()
    expect(bars.forecast.alerts.every((a) => /stocul/.test(a.headline))).toBe(true)
    expect(bars.next_shift.starting_in_two_hours).toBeLessThanOrEqual(facts.next_shift.starting_in_two_hours)
  })

  it('șablonul local folosește doar cifre din fapte, în orice scop și moment', () => {
    for (const scope of [ALL_SCOPE, scopeOf(store, 'F47')!, scopeOf(store, 'F60')!]) {
      for (const when of [at(15, 0), at(19, 30), at(23, 45), at(26, 0)]) {
        const f = briefFacts(store, when, scope)
        const text = templateBrief(f)
        expect(text.length).toBeGreaterThan(80)
        expect(ungroundedNumbers(text, [f]), text).toEqual([])
        expect(text).not.toMatch(/[—–]/)
      }
    }
  })
})

describe('textul scris de Claude, cu cifrele verificate', () => {
  it('un text cu cifre din fapte trece; cererea e una, mică, cu termen de 20 de secunde', async () => {
    const calls: { body: { max_tokens: number }; opts: { signal?: AbortSignal } }[] = []
    const ok = `Acum sunt ${facts.happened.inside} de oameni în incintă. Estimare: nimic grav în ora următoare.`
    const r = await composeBrief(facts, fake(ok, (body, opts) => calls.push({ body: body as never, opts: opts as never })))
    expect(r.source).toBe('claude')
    expect(r.text).toBe(ok)
    expect(r.model_calls).toBe(1)
    expect(calls).toHaveLength(1)
    expect(calls[0].body.max_tokens).toBe(BRIEF_MAX_TOKENS)
    expect(calls[0].opts.signal).toBeInstanceOf(AbortSignal)
    expect(BRIEF_TIMEOUT_MS).toBe(20_000)
  })

  it('un număr inventat înlocuiește tot textul cu șablonul local, marcat „rezumat local”', async () => {
    const r = await composeBrief(facts, fake('Sunt 77777 de oameni în incintă.'))
    expect(r.source).toBe('local')
    expect(r.label).toBe('rezumat local')
    expect(r.fallback_reason).toBe('ungrounded_numbers')
    expect(r.text).toBe(templateBrief(facts))
  })

  it('fără cheie, la eroare, la refuz și la text gol: șablonul, fără să cadă', async () => {
    expect((await composeBrief(facts, null)).fallback_reason).toBe('no_key')
    const boom: ClaudeLike = { messages: { create: async () => Promise.reject(new Error('rețea')) } }
    const failed = await composeBrief(facts, boom)
    expect(failed).toMatchObject({ source: 'local', fallback_reason: 'model_error', model_calls: 1 })
    expect((await composeBrief(facts, fake(''))).fallback_reason).toBe('empty')
  })

  it('liniile lungi de pauză din text devin virgule', async () => {
    const r = await composeBrief(facts, fake(`Sunt ${facts.happened.inside} de oameni — e calm.`))
    expect(r.source).toBe('claude')
    expect(r.text).not.toMatch(/[—–]/)
  })
})

describe('ruta /api/brief', () => {
  const SECRET = 'o-cheie-de-sesiune-destul-de-lunga'
  const ENV: QmEnv = { NODE_ENV: 'test', SCENA_PASSWORD: 'parola', SCENA_SESSION_SECRET: SECRET, ANTHROPIC_API_KEY: 'sk-ant-TEST' }
  const exp = Math.floor(NOW.getTime() / 1000) + 3600
  const cookie = async (claim: RoleClaim | 'owner' | null): Promise<string> => (claim === null ? '' : claim === 'owner' ? `${GATE_COOKIE}=${await signSession(SECRET, exp)}` : `${ROLE_COOKIE}=${await signRoleSession(SECRET, claim, exp)}`)
  const mk = (calls: { n: number }, env: QmEnv = ENV): QmDeps => ({
    env,
    now: () => NOW,
    withStore: (job) => Promise.resolve(job(store)),
    readStore: () => Promise.resolve(store),
    claudeFor: () => fake(`Sunt ${facts.happened.inside} de oameni.`, () => void calls.n++),
    fetch: (() => Promise.reject(new Error('nu aici'))) as typeof fetch,
    limiters: newLimiters(),
  })
  const call = async (claim: RoleClaim | 'owner' | null, d: QmDeps) => handleBrief(new Request('http://localhost/api/brief', { method: 'POST', headers: { ...(claim ? { cookie: await cookie(claim) } : {}), 'content-type': 'application/json' }, body: '{}' }), d)

  it('fără sesiune 401; client, artist și echipă 403; owner, organizator și post primesc brief', async () => {
    const calls = { n: 0 }
    const d = mk(calls)
    expect((await call(null, d)).status).toBe(401)
    for (const role of ['client', 'artist', 'echipa'] as const) expect((await call({ role, sub: 'x' }, d)).status, role).toBe(403)
    expect(calls.n).toBe(0)
    for (const who of ['owner', { role: 'organizator', sub: '-' }, { role: 'post', sub: postSub('F47') }] as const) {
      const r = await call(who as RoleClaim | 'owner', d)
      expect(r.status).toBe(200)
      const body = (await r.json()) as { source: string; facts: { scope: string } }
      expect(body.source).toBe('claude')
    }
    expect(calls.n).toBe(3)
  })

  it(`cel mult ${BRIEF_PER_HOUR} pe oră pentru o sesiune; după aceea 429 și nicio cerere în plus la model`, async () => {
    const calls = { n: 0 }
    const d = mk(calls)
    for (let i = 0; i < BRIEF_PER_HOUR; i++) expect((await call('owner', d)).status).toBe(200)
    expect((await call('owner', d)).status).toBe(429)
    expect(calls.n).toBe(BRIEF_PER_HOUR)
  })

  it('un post primește faptele propriului scop', async () => {
    const d = mk({ n: 0 })
    const body = (await (await call({ role: 'post', sub: postSub('F60') }, d)).json()) as { facts: { scope: string; happened: { hottest: unknown } } }
    expect(body.facts.happened.hottest).toBeNull()
    expect(body.facts.scope).not.toBe('toată organizația')
  })

  it('fără cheie: șablonul local, fără apel la model', async () => {
    const calls = { n: 0 }
    const d = mk(calls, { ...ENV, ANTHROPIC_API_KEY: '' })
    const body = (await (await call('owner', d)).json()) as { source: string; label: string }
    expect(body).toMatchObject({ source: 'local', label: 'rezumat local' })
    expect(calls.n).toBe(0)
  })
})
