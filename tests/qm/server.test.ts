import { beforeEach, describe, expect, it } from 'vitest'
import { resetRuntime, runtime } from '../../src/lib/ops-runtime'
import { postSub, ROLE_COOKIE, signRoleSession, type RoleClaim } from '../../src/domain/acces/token'
import { decideGate, GATE_COOKIE, signSession } from '../../src/lib/gate'
import { roleAllowsPath } from '../../src/domain/acces/paths'
import { capabilities, DEFAULT_VOICE_ID, handleAsk, handleListen, handleVoice, newLimiters, type QmDeps, type QmEnv } from '../../src/lib/qm-server'
import { MAX_AUDIO_BYTES, MAX_TTS_CHARS } from '../../src/domain/qm/limits'
import { controlStore, NIGHT, postOf } from './helpers'
import type { ClaudeLike } from '../../src/domain/qm/claude'

// these tests are about the Romanian engine: the owner's setting for QM's language is Romanian here (the default is English)
beforeEach(() => {
  resetRuntime()
  runtime().qm_lang = 'ro'
})

const SECRET = 'o-cheie-de-sesiune-destul-de-lunga'
const ENV: QmEnv = { NODE_ENV: 'test', SCENA_PASSWORD: 'parola', SCENA_SESSION_SECRET: SECRET }
const KEYS = { ANTHROPIC_API_KEY: 'sk-ant-TEST-SECRET-VALUE', ELEVENLABS_API_KEY: 'el-TEST-SECRET-VALUE' }
const exp = Math.floor(NIGHT.getTime() / 1000) + 3600

const store = controlStore()
const cookieFor = async (claim: RoleClaim | 'owner' | null): Promise<string> => {
  if (claim === null) return ''
  if (claim === 'owner') return `${GATE_COOKIE}=${await signSession(SECRET, exp)}`
  return `${ROLE_COOKIE}=${await signRoleSession(SECRET, claim, exp)}`
}
const head = postOf(store, '47')
const SESSIONS: Record<string, RoleClaim | 'owner' | null> = {
  fara: null,
  owner: 'owner',
  organizator: { role: 'organizator', sub: '-' },
  post: { role: 'post', sub: postSub(head.id) },
  postFaraPost: { role: 'post', sub: '-' },
  client: { role: 'client', sub: '-' },
  artist: { role: 'artist', sub: 'act-1' },
  echipa: { role: 'echipa', sub: '-' },
}

function deps(over: Partial<QmDeps> = {}, env: QmEnv = { ...ENV, ...KEYS }): QmDeps & { fetched: { url: string; init: RequestInit }[] } {
  const fetched: { url: string; init: RequestInit }[] = []
  return {
    env,
    now: () => NIGHT,
    withStore: (job) => Promise.resolve(job(store)),
    readStore: () => Promise.resolve(store),
    claudeFor: () => ({ messages: { create: () => Promise.reject(new Error('fără rețea în teste')) } }) as ClaudeLike,
    fetch: ((url: string, init: RequestInit) => {
      fetched.push({ url, init })
      return Promise.resolve(new Response(new Uint8Array(3000).fill(7), { status: 200, headers: { 'content-type': 'audio/mpeg' } }))
    }) as typeof fetch,
    limiters: newLimiters(),
    fetched,
    ...over,
  }
}

async function post(path: string, who: keyof typeof SESSIONS, body: unknown, d: QmDeps, headers: Record<string, string> = {}) {
  const cookie = await cookieFor(SESSIONS[who])
  const isBytes = body instanceof Uint8Array
  const request = new Request(`http://localhost${path}`, { method: 'POST', headers: { ...(cookie ? { cookie } : {}), ...(isBytes ? {} : { 'content-type': 'application/json' }), ...headers }, body: isBytes ? (body as BodyInit) : JSON.stringify(body) })
  const fn = path.endsWith('ask') ? handleAsk : path.endsWith('voce') ? handleVoice : handleListen
  return fn(request, d)
}

describe('QM trece prin aceeași poartă ca /api/graphql: fără sesiune, niciun răspuns', () => {
  it('fără cookie: 401 pe toate trei', async () => {
    const d = deps()
    expect((await post('/api/qm/ask', 'fara', { text: 'ce probleme avem' }, d)).status).toBe(401)
    expect((await post('/api/qm/voce', 'fara', { text: 'salut' }, d)).status).toBe(401)
    expect((await post('/api/qm/asculta', 'fara', new Uint8Array(10), d, { 'content-type': 'audio/webm' })).status).toBe(401)
    const get = await handleAsk(new Request('http://localhost/api/qm/ask'), d)
    expect(get.status).toBe(401)
    expect(d.fetched).toHaveLength(0)
  })
  it.each(['client', 'artist', 'echipa', 'postFaraPost'])('sesiunea „%s” primește 403, nu un răspuns', async (who) => {
    const d = deps()
    for (const [path, body, headers] of [['/api/qm/ask', { text: 'ce probleme avem' }, {}], ['/api/qm/voce', { text: 'salut' }, {}], ['/api/qm/asculta', new Uint8Array(10), { 'content-type': 'audio/webm' }]] as const) {
      const r = await post(path, who as keyof typeof SESSIONS, body, d, headers)
      expect(r.status, `${who} ${path}`).toBe(403)
    }
    expect(d.fetched).toHaveLength(0)
  })
  it.each(['owner', 'organizator', 'post'])('„%s” primește răspuns', async (who) => {
    const r = await post('/api/qm/ask', who as keyof typeof SESSIONS, { text: 'cine cântă acum la scena mare' }, deps())
    expect(r.status).toBe(200)
    const body = (await r.json()) as { text: string; brain: string }
    expect(body.text).toMatch(/Beach, Please! Stage/)
    expect(body.brain).toBe('local')
  })
  it('poarta de pagini lasă sesiunile de rol să ajungă la rută, iar fără sesiune nu', async () => {
    for (const claim of [SESSIONS.client, SESSIONS.artist, SESSIONS.echipa] as RoleClaim[]) expect(roleAllowsPath(claim, '/api/qm/ask')).toBe(true)
    const noCookie = await decideGate({ pathname: '/api/qm/ask', cookie: undefined, env: ENV, now: NIGHT })
    expect(noCookie.action).toBe('unauthorized')
    const roleCookie = await signRoleSession(SECRET, SESSIONS.client as RoleClaim, exp)
    expect((await decideGate({ pathname: '/api/qm/ask', cookie: undefined, roleCookie, env: ENV, now: NIGHT })).action).toBe('allow')
    expect(roleAllowsPath(SESSIONS.client as RoleClaim, '/api/qmx')).toBe(false)
    expect(roleAllowsPath(SESSIONS.client as RoleClaim, '/api/qm/../graphql')).toBe(false)
  })
  it('GET spune doar ce creier și ce voce sunt pornite', async () => {
    const r = await handleAsk(new Request('http://localhost/api/qm/ask', { headers: { cookie: await cookieFor('owner') } }), deps())
    expect(await r.json()).toMatchObject({ brain: 'claude', voice: 'elevenlabs', lang: 'ro' })
    expect(capabilities({ NODE_ENV: 'test' })).toEqual({ brain: 'local', voice: 'browser' })
  })
})

describe('/api/qm/ask', () => {
  it('cererea trebuie să fie JSON și nu prea mare', async () => {
    const d = deps()
    const cookie = await cookieFor('owner')
    expect((await handleAsk(new Request('http://localhost/api/qm/ask', { method: 'POST', headers: { cookie, 'content-type': 'text/plain' }, body: 'ce probleme' }), d)).status).toBe(415)
    expect((await post('/api/qm/ask', 'owner', { text: 'x'.repeat(30_000) }, d)).status).toBe(413)
    expect((await post('/api/qm/ask', 'owner', { text: 'x'.repeat(900) }, d)).status).toBe(413)
  })
  it('cel mult 30 de ture în 10 minute pe sesiune; a 31-a e 429', async () => {
    const d = deps()
    for (let i = 0; i < 30; i++) expect((await post('/api/qm/ask', 'organizator', { text: 'cine cântă acum la scena mare' }, d)).status, `tura ${i + 1}`).toBe(200)
    expect((await post('/api/qm/ask', 'organizator', { text: 'cine cântă acum la scena mare' }, d)).status).toBe(429)
  })
  it('modelul nu răspunde: răspunde motorul local, tot cu 200', async () => {
    const r = await post('/api/qm/ask', 'owner', { text: 'cât stoc are bar 6' }, deps())
    expect(r.status).toBe(200)
    expect(await r.json()).toMatchObject({ brain: 'local', voice: 'elevenlabs' })
  })
  it('„Confirmi?” trece prin browser și înapoi, pe numele aceleiași sesiuni', async () => {
    const d = deps()
    const asked = (await (await post('/api/qm/ask', 'owner', { text: 'redu volumul la scena 1' }, d)).json()) as { pending: { token: string } }
    expect(asked.pending.token).toBeTruthy()
    const wrong = (await (await post('/api/qm/ask', 'organizator', { text: 'da', pending: asked.pending.token }, d)).json()) as { did: string[] }
    expect(wrong.did).toEqual([])
  })
  it('cheia nu apare nicăieri în răspuns', async () => {
    const r = await post('/api/qm/ask', 'owner', { text: 'ce probleme avem' }, deps())
    expect(JSON.stringify(await r.json())).not.toContain('TEST-SECRET')
  })
})

describe('/api/qm/voce', () => {
  it('trimite cel mult 400 de caractere, cu cheia în antet și nu în adresă, și întoarce audio', async () => {
    const d = deps()
    const r = await post('/api/qm/voce', 'owner', { text: Array.from({ length: 300 }, () => 'cuvânt').join(' ') }, d)
    expect(r.status).toBe(200)
    expect(r.headers.get('content-type')).toBe('audio/mpeg')
    expect((await r.arrayBuffer()).byteLength).toBe(3000)
    expect(d.fetched).toHaveLength(1)
    const { url, init } = d.fetched[0]
    expect(url).toContain(`/text-to-speech/${DEFAULT_VOICE_ID}/stream`)
    expect(url).not.toContain('TEST-SECRET')
    expect((init.headers as Record<string, string>)['xi-api-key']).toBe(KEYS.ELEVENLABS_API_KEY)
    const sent = JSON.parse(String(init.body)) as { text: string; model_id: string; language_code: string }
    expect(sent.text.length).toBeLessThanOrEqual(MAX_TTS_CHARS)
    expect(sent.model_id).toBe('eleven_v4')
    expect(sent.language_code).toBe('ro')
  })
  it('vocea din mediu are întâietate', async () => {
    const d = deps({}, { ...ENV, ...KEYS, ELEVENLABS_VOICE_ID: 'voce/ciudată?x=1' })
    await post('/api/qm/voce', 'owner', { text: 'salut' }, d)
    expect(d.fetched[0].url).toContain(`/text-to-speech/${encodeURIComponent('voce/ciudată?x=1')}/stream`)
  })
  it('fără cheie: 503 (browserul folosește vocea lui); eroare la serviciu: 502 fără detalii; text gol: 400; prea multe: 429', async () => {
    expect((await post('/api/qm/voce', 'owner', { text: 'salut' }, deps({}, { ...ENV }))).status).toBe(503)
    const failing = deps({ fetch: (() => Promise.resolve(new Response('cheie invalidă el-TEST-SECRET-VALUE', { status: 401 }))) as typeof fetch })
    const r = await post('/api/qm/voce', 'owner', { text: 'salut' }, failing)
    expect(r.status).toBe(502)
    expect(await r.text()).not.toContain('TEST-SECRET')
    expect((await post('/api/qm/voce', 'owner', { text: '   ' }, deps())).status).toBe(400)
    const d = deps()
    for (let i = 0; i < 30; i++) await post('/api/qm/voce', 'owner', { text: 'salut' }, d)
    expect((await post('/api/qm/voce', 'owner', { text: 'salut' }, d)).status).toBe(429)
  })
})

describe('/api/qm/asculta', () => {
  const audio = (n: number) => new Uint8Array(n).fill(1)
  const withText = () => deps({ fetch: (() => Promise.resolve(Response.json({ text: ' ce probleme avem ' }, { status: 200 }))) as typeof fetch })
  it('transcrie o înregistrare scurtă', async () => {
    const d = withText()
    const r = await post('/api/qm/asculta', 'owner', audio(5000), d, { 'content-type': 'audio/webm;codecs=opus', 'x-audio-seconds': '4.5' })
    expect(r.status).toBe(200)
    expect(await r.json()).toEqual({ text: 'ce probleme avem' })
  })
  it('peste 1 MB: 413', async () => {
    const r = await post('/api/qm/asculta', 'owner', audio(MAX_AUDIO_BYTES + 1), withText(), { 'content-type': 'audio/webm', 'x-audio-seconds': '5' })
    expect(r.status).toBe(413)
  })
  it('peste 60 de secunde: 413', async () => {
    const r = await post('/api/qm/asculta', 'owner', audio(5000), withText(), { 'content-type': 'audio/webm', 'x-audio-seconds': '61' })
    expect(r.status).toBe(413)
  })
  it('nu e audio: 415; gol: 400; fără cheie: 503', async () => {
    expect((await post('/api/qm/asculta', 'owner', audio(10), withText(), { 'content-type': 'text/plain' })).status).toBe(415)
    expect((await post('/api/qm/asculta', 'owner', audio(0), withText(), { 'content-type': 'audio/webm' })).status).toBe(400)
    expect((await post('/api/qm/asculta', 'owner', audio(10), deps({}, { ...ENV }), { 'content-type': 'audio/webm' })).status).toBe(503)
  })
})
