import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { signRoleSession, ROLE_COOKIE } from '../../src/domain/acces/token'
import { setSwitch } from '../../src/domain/ops/switches'
import { MAX_TURNS, MAX_TURNS_OWNER } from '../../src/domain/qm/limits'
import { GATE_COOKIE, signSession } from '../../src/lib/gate'
import { sessionKeyOf } from '../../src/lib/access'
import { capabilities, handleAsk, handleVoice, newLimiters, type QmDeps, type QmEnv } from '../../src/lib/qm-server'
import { resetRuntime, syncFlags } from '../../src/lib/ops-runtime'
import { controlStore, NIGHT } from '../qm/helpers'
import type { ClaudeLike } from '../../src/domain/qm/claude'
import { OWNER } from '../../src/domain/acces/access'

const SECRET = 'o-cheie-de-sesiune-destul-de-lunga'
const ENV: QmEnv = { NODE_ENV: 'test', SCENA_PASSWORD: 'parola', SCENA_SESSION_SECRET: SECRET, ANTHROPIC_API_KEY: 'sk-ant-TEST', ELEVENLABS_API_KEY: 'el-TEST' }
const store = controlStore()
const exp = Math.floor(NIGHT.getTime() / 1000) + 3600

beforeEach(() => resetRuntime())
afterEach(() => resetRuntime())

function deps(over: Partial<QmDeps> = {}): QmDeps & { fetched: string[]; model: { calls: number } } {
  const fetched: string[] = []
  const model = { calls: 0 }
  return {
    env: ENV,
    now: () => NIGHT,
    withStore: (job) => Promise.resolve(job(store)),
    readStore: () => Promise.resolve(store),
    claudeFor: () => ({ messages: { create: () => (model.calls++, Promise.reject(new Error('fără rețea în teste'))) } }) as ClaudeLike,
    fetch: ((url: string) => (fetched.push(url), Promise.resolve(new Response(new Uint8Array(3000).fill(7), { status: 200, headers: { 'content-type': 'audio/mpeg' } })))) as typeof fetch,
    limiters: newLimiters(),
    fetched,
    model,
    ...over,
  }
}

/** A session cookie: `salt` makes another session of the same kind (another login, another scan of the same code). */
const owner = async (salt = 0) => `${GATE_COOKIE}=${await signSession(SECRET, exp + salt)}`
const organiser = async (salt = 0) => `${ROLE_COOKIE}=${await signRoleSession(SECRET, { role: 'organizator', sub: '-' }, exp + salt)}`

const ask = (cookie: string, d: QmDeps, ip = '10.0.0.1') =>
  handleAsk(new Request('http://localhost/api/qm/ask', { method: 'POST', headers: { cookie, 'content-type': 'application/json', 'x-forwarded-for': ip }, body: JSON.stringify({ text: 'cine cântă acum la scena mare' }) }), d)

describe('limita lui QM se numără pe sesiune, nu pe rol', () => {
  it('cheia limitei diferă de la o sesiune la alta și nu conține cookie-ul', () => {
    const a = sessionKeyOf(OWNER, 'scena_acces=1.abc')
    const b = sessionKeyOf(OWNER, 'scena_acces=2.def')
    expect(a).not.toBe(b)
    expect(a).not.toContain('abc')
    expect(a.startsWith('owner:')).toBe(true)
    expect(sessionKeyOf({ kind: 'role', claim: { role: 'organizator', sub: '-' } }, 'scena_rol=x.y.z.w')).toMatch(/^organizator:-:[0-9a-f]{16}$/)
    expect(sessionKeyOf(OWNER, null)).toBe('owner:nocookie')
  })

  it('doi oameni cu parola nu împart aceleași ture', async () => {
    const d = deps()
    const first = await owner(0)
    const second = await owner(1)
    for (let i = 0; i < MAX_TURNS_OWNER; i++) expect((await ask(first, d)).status, `tura ${i + 1}`).toBe(200)
    expect((await ask(first, d)).status).toBe(429)
    // the other login still has all of its own
    expect((await ask(second, d)).status).toBe(200)
  })

  it('proprietarul are 60 de ture, un rol 30', async () => {
    expect(MAX_TURNS_OWNER).toBe(60)
    expect(MAX_TURNS).toBe(30)
    const d = deps()
    const org = await organiser(0)
    for (let i = 0; i < MAX_TURNS; i++) expect((await ask(org, d)).status).toBe(200)
    expect((await ask(org, d)).status).toBe(429)
  })

  it('două scanări ale aceluiași cod de organizator sunt două sesiuni, dar din aceeași adresă tot se oprește', async () => {
    const d = deps()
    for (let i = 0; i < MAX_TURNS; i++) await ask(await organiser(i), d, '10.9.9.9')
    // thirty fresh sessions from one address spent the address's turns: a thirty-first cookie does not get round it
    expect((await ask(await organiser(100), d, '10.9.9.9')).status).toBe(429)
    expect((await ask(await organiser(100), d, '10.8.8.8')).status).toBe(200)
  })
})

describe('comutatoarele de model și de voce, în QM', () => {
  it('cu „fără model” QM nu mai cheamă modelul și spune că folosește creierul local; cu comutatorul oprit îl cheamă iar', async () => {
    const d = deps()
    expect(capabilities(ENV)).toEqual({ brain: 'claude', voice: 'elevenlabs' })
    setSwitch(store, 'ai_off', true, 'owner', NIGHT)
    syncFlags(store)
    expect(capabilities(ENV).brain).toBe('local')
    const r = await ask(await owner(), d)
    expect(r.status).toBe(200)
    expect(((await r.json()) as { brain: string }).brain).toBe('local')
    expect(d.model.calls).toBe(0)
    setSwitch(store, 'ai_off', false, 'owner', NIGHT)
    syncFlags(store)
    await ask(await owner(), d)
    expect(d.model.calls).toBeGreaterThan(0)
  })

  it('cu „fără vocea ElevenLabs” nu se trimite nimic la serviciu: 503, ca fără cheie, iar capabilitățile spun „browser”', async () => {
    const d = deps()
    const voice = async () => handleVoice(new Request('http://localhost/api/qm/voce', { method: 'POST', headers: { cookie: await owner(), 'content-type': 'application/json' }, body: JSON.stringify({ text: 'salut' }) }), d)
    expect((await voice()).status).toBe(200)
    expect(d.fetched).toHaveLength(1)
    setSwitch(store, 'voice_off', true, 'owner', NIGHT)
    syncFlags(store)
    expect(capabilities(ENV).voice).toBe('browser')
    expect((await voice()).status).toBe(503)
    expect(d.fetched).toHaveLength(1)
    setSwitch(store, 'voice_off', false, 'owner', NIGHT)
    syncFlags(store)
    expect((await voice()).status).toBe(200)
  })
})
