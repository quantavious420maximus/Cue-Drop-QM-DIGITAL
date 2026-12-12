import { describe, expect, it } from 'vitest'
import { roleAllowsPath } from '../../src/domain/acces/paths'
import { postSub, ROLE_COOKIE, signRoleSession, type RoleClaim } from '../../src/domain/acces/token'
import { localVariants } from '../../src/domain/jackpot/local-generator'
import type { ClaudeLike } from '../../src/domain/qm/claude'
import { approverPost, creatorPosts } from '../../src/domain/studio/roles'
import { decideGate, GATE_COOKIE, signSession } from '../../src/lib/gate'
import { handleCaptions, handleGenerate, newJackpotLimiter, type JackpotDeps } from '../../src/lib/jackpot-server'
import { actOf, newStore, readyModel } from '../studio/helpers'

const SECRET = 'o-cheie-de-sesiune-destul-de-lunga'
const s = newStore()
const r = readyModel(s)
const NOW = new Date(r.ready_at.getTime() + 60_000)
const exp = Math.floor(NOW.getTime() / 1000) + 3600

const cookieFor = async (claim: RoleClaim | 'owner' | null): Promise<string> => (claim === null ? '' : claim === 'owner' ? `${GATE_COOKIE}=${await signSession(SECRET, exp)}` : `${ROLE_COOKIE}=${await signRoleSession(SECRET, claim, exp)}`)
const SESSIONS: Record<string, RoleClaim | 'owner' | null> = {
  fara: null,
  owner: 'owner',
  creator: { role: 'post', sub: postSub(creatorPosts(s)[0].id) },
  head: { role: 'post', sub: postSub(approverPost(s)!.id) },
  altPost: { role: 'post', sub: postSub([...s.posts.values()].find((p) => !creatorPosts(s).some((c) => c.id === p.id) && p.id !== approverPost(s)!.id)!.id) },
  organizator: { role: 'organizator', sub: '-' },
  client: { role: 'client', sub: '-' },
  artist: { role: 'artist', sub: actOf(s).slug },
  echipa: { role: 'echipa', sub: '-' },
}
const BODY = { model_id: r.model_id, song: 'Valul de vară', mood: 'pop', theme: '', platform: 'tiktok', lang: 'ro', count: 4, tones: ['pov', 'fan'] }

let seen: unknown[] = []
const deps = (over: Partial<JackpotDeps> = {}, key = 'sk-ant-TEST'): JackpotDeps => ({
  env: { NODE_ENV: 'test', SCENA_PASSWORD: 'parola', SCENA_SESSION_SECRET: SECRET, ANTHROPIC_API_KEY: key },
  now: () => NOW,
  readStore: () => Promise.resolve(s),
  claudeFor: () =>
    ({
      messages: {
        create: (body: unknown) => {
          seen.push(body)
          return Promise.resolve({ stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify({ variants: localVariants({ song: 'Valul de vară', mood: 'pop', theme: '', lang: 'ro', tones: ['pov', 'fan'], count: 4 }, actOf(s).name) }) }] })
        },
      },
    }) as unknown as ClaudeLike,
  limiter: newJackpotLimiter(),
  ...over,
})
async function call(who: keyof typeof SESSIONS, body: unknown, d: JackpotDeps, method = 'POST') {
  const cookie = await cookieFor(SESSIONS[who])
  return handleGenerate(new Request('http://localhost/api/jackpot/generate', { method, headers: { ...(cookie ? { cookie } : {}), 'content-type': 'application/json' }, ...(method === 'POST' ? { body: JSON.stringify(body) } : {}) }), d)
}

describe('ruta de generare: aceeași poartă ca celelalte rute /api', () => {
  it('fără sesiune: 401, fără apel la model', async () => {
    seen = []
    expect((await call('fara', BODY, deps())).status).toBe(401)
    expect(seen).toHaveLength(0)
  })
  it('clientul, artistul, echipa, organizatorul, șeful Social și un post din afară: 403', async () => {
    seen = []
    for (const who of ['client', 'artist', 'echipa', 'organizator', 'head', 'altPost'] as const) expect((await call(who, BODY, deps())).status, who).toBe(403)
    expect(seen).toHaveLength(0)
  })
  it('proprietarul și un post din echipa Creatori: 200, cu Claude', async () => {
    for (const who of ['owner', 'creator'] as const) {
      const res = await call(who, BODY, deps())
      expect(res.status, who).toBe(200)
      const j = await res.json()
      expect(j).toMatchObject({ ok: true, brain: 'claude', artist: actOf(s).name })
      expect(j.variants).toHaveLength(4)
      expect(j.variants[0].style_id).toBe('pulse')
    }
    expect(JSON.stringify(seen)).not.toContain('sk-ant')
  })
  it('fără cheie: variante locale, 200, niciun apel', async () => {
    seen = []
    const j = await (await call('creator', BODY, deps({}, ''))).json()
    expect(j).toMatchObject({ brain: 'local', model_calls: 0 })
    expect(j.notice).toMatch(/local/)
    expect(seen).toHaveLength(0)
  })
  it('briefuri greșite: 400 înainte de limită și de model', async () => {
    seen = []
    const d = deps()
    for (const bad of [{ ...BODY, model_id: 'model-9999' }, { ...BODY, count: 9 }, { ...BODY, theme: 'x'.repeat(201) }, { ...BODY, song: 'vezi https://x.ro' }, { ...BODY, tones: [] }]) expect((await call('creator', bad, d)).status).toBe(400)
    expect(seen).toHaveLength(0)
    for (let i = 0; i < 6; i++) expect((await call('creator', BODY, d)).status).toBe(200)
  })
  it('cel mult 6 cereri pe sesiune în 10 minute: a șaptea primește 429, altă sesiune nu', async () => {
    const d = deps()
    for (let i = 0; i < 6; i++) expect((await call('creator', BODY, d)).status).toBe(200)
    expect((await call('creator', BODY, d)).status).toBe(429)
    expect((await call('owner', BODY, d)).status).toBe(200)
  })
  it('metodă și corp: GET 405, corp prea mare 413, JSON stricat 400', async () => {
    expect((await call('creator', null, deps(), 'GET')).status).toBe(405)
    expect((await call('creator', { ...BODY, theme: 'x'.repeat(5000) }, deps())).status).toBe(413)
    const cookie = await cookieFor(SESSIONS.creator)
    expect((await handleGenerate(new Request('http://localhost/api/jackpot/generate', { method: 'POST', headers: { cookie, 'content-type': 'application/json' }, body: '{' }), deps())).status).toBe(400)
  })
  it('poarta lasă toate rolurile să ajungă la rută și un post să deschidă pagina', async () => {
    for (const who of ['client', 'artist', 'echipa', 'organizator'] as const) expect(roleAllowsPath(SESSIONS[who] as RoleClaim, '/api/jackpot/generate'), who).toBe(true)
    expect(roleAllowsPath(SESSIONS.creator as RoleClaim, '/consola/studio/jackpot')).toBe(true)
    expect(roleAllowsPath(SESSIONS.creator as RoleClaim, '/consola/studio/altceva')).toBe(false)
    expect(roleAllowsPath(SESSIONS.client as RoleClaim, '/consola/studio/jackpot')).toBe(false)
    const none = await decideGate({ pathname: '/api/jackpot/generate', search: '', cookie: undefined, roleCookie: undefined, env: { NODE_ENV: 'test', SCENA_PASSWORD: 'parola', SCENA_SESSION_SECRET: SECRET }, now: NOW })
    expect(none.action).toBe('unauthorized')
  })
})

describe('ruta de text pentru montaj', () => {
  const CAP = { model_id: r.model_id, song: 'Valul de vară', lyrics: 'Merg pe plajă cu tine', lang: 'ro', template: 'reactie', count: 4 }
  const captionsDeps = (reply: unknown, key = 'sk-ant-TEST'): JackpotDeps => deps({ claudeFor: () => ({ messages: { create: () => Promise.resolve(reply) } }) as unknown as ClaudeLike }, key)
  async function capCall(who: keyof typeof SESSIONS, body: unknown, d: JackpotDeps, method = 'POST') {
    const cookie = await cookieFor(SESSIONS[who])
    return handleCaptions(new Request('http://localhost/api/jackpot/captions', { method, headers: { ...(cookie ? { cookie } : {}), 'content-type': 'application/json' }, ...(method === 'POST' ? { body: JSON.stringify(body) } : {}) }), d)
  }
  const ok = { stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify({ lines: ['Dă play la Valul de vară', 'Merg pe plajă cu tine', 'Pe repeat toată ziua'] }) }] }

  it('aceeași poartă: fără sesiune 401, ceilalți 403, echipa de conținut și proprietarul 200', async () => {
    expect((await capCall('fara', CAP, captionsDeps(ok))).status).toBe(401)
    for (const who of ['client', 'artist', 'echipa', 'organizator', 'head', 'altPost'] as const) expect((await capCall(who, CAP, captionsDeps(ok))).status, who).toBe(403)
    for (const who of ['owner', 'creator'] as const) {
      const res = await capCall(who, CAP, captionsDeps(ok))
      expect(res.status, who).toBe(200)
      expect(await res.json()).toMatchObject({ ok: true, brain: 'claude', lines: ['Dă play la Valul de vară', 'Merg pe plajă cu tine', 'Pe repeat toată ziua'] })
    }
  })

  it('versuri din memorie ale modelului nu ajung la ecran: se întoarce textul local', async () => {
    const j = await (await capCall('creator', CAP, captionsDeps({ stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify({ lines: ['Ești norocul meu de aur', 'Tu ești cerul meu senin', 'Mereu o să fiu lângă tine'] }) }] }))).json()
    expect(j.brain).toBe('local')
    expect(j.lines[0]).toBe('Dă play la Valul de vară')
  })

  it('fără cheie: text local; intrări greșite: 400 înainte de limită; a șaptea cerere: 429', async () => {
    expect(await (await capCall('creator', CAP, deps({}, ''))).json()).toMatchObject({ brain: 'local' })
    for (const bad of [{ ...CAP, model_id: 'model-9999' }, { ...CAP, song: 'vezi www.x.ro' }, { ...CAP, lyrics: 'x'.repeat(601) }, { ...CAP, lang: 'fr' }, { ...CAP, template: 'x' }, { ...CAP, count: 12 }]) expect((await capCall('creator', bad, captionsDeps(ok))).status).toBe(400)
    const d = captionsDeps(ok)
    for (let i = 0; i < 6; i++) expect((await capCall('creator', CAP, d)).status).toBe(200)
    expect((await capCall('creator', CAP, d)).status).toBe(429)
    // counted apart from the concepts
    expect((await call('creator', BODY, d)).status).toBe(200)
  })

  it('metodă, corp prea mare și JSON stricat', async () => {
    expect((await capCall('creator', null, captionsDeps(ok), 'GET')).status).toBe(405)
    expect((await capCall('creator', { ...CAP, lyrics: 'x'.repeat(9000) }, captionsDeps(ok))).status).toBe(413)
  })

  it('poarta lasă paginile de montaj și de clip posturilor, nu altor roluri', () => {
    for (const p of ['/consola/studio/jackpot/montaj', '/consola/studio/jackpot/clip/clip-1']) {
      expect(roleAllowsPath(SESSIONS.creator as RoleClaim, p), p).toBe(true)
      expect(roleAllowsPath(SESSIONS.head as RoleClaim, p), p).toBe(true)
      expect(roleAllowsPath(SESSIONS.client as RoleClaim, p), p).toBe(false)
      expect(roleAllowsPath(SESSIONS.artist as RoleClaim, p), p).toBe(false)
    }
    expect(roleAllowsPath(SESSIONS.creator as RoleClaim, '/consola/studio/jackpot/clip/a/b')).toBe(false)
    expect(roleAllowsPath(SESSIONS.creator as RoleClaim, '/consola/studio/jackpot/clip')).toBe(false)
  })
})
