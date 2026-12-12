import { afterEach, describe, expect, it, vi } from 'vitest'
import { GET, OPTIONS, POST } from '../../src/app/api/graphql/route'
import { queueSecret, signToken, verifyToken } from '../../src/domain/antifrauda/token'
import { MAX_DOCUMENT_TEXT, ingestDocument } from '../../src/domain/juridic/ingest'
import { patternExtractor } from '../../src/domain/juridic/pattern-extractor'
import { createMemoryStore } from '../../src/domain/store'
import nextConfig from '../../next.config'

const URL_ = 'https://scena.test/api/graphql'
const json = (body: unknown, extra: Record<string, string> = {}) => new Request(URL_, { method: 'POST', headers: { 'content-type': 'application/json', ...extra }, body: JSON.stringify(body) })

afterEach(() => vi.unstubAllEnvs())

describe('ruta GraphQL', () => {
  it('o cerere JSON obișnuită merge', async () => {
    const res = await POST(json({ query: '{ __typename }' }))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ data: { __typename: 'Query' } })
  })

  it('nu răspunde niciunui alt site: fără antete CORS, nici la preflight, nici la POST', async () => {
    const pre = await OPTIONS(new Request(URL_, { method: 'OPTIONS', headers: { origin: 'https://evil.example', 'access-control-request-method': 'POST' } }))
    expect(pre.headers.get('access-control-allow-origin')).toBeNull()
    expect(pre.headers.get('access-control-allow-credentials')).toBeNull()
    const res = await POST(json({ query: '{ __typename }' }, { origin: 'https://evil.example' }))
    expect(res.headers.get('access-control-allow-origin')).toBeNull()
  })

  it('refuză un POST care nu e JSON (un formular de pe alt site), fără să execute mutația', async () => {
    const res = await POST(new Request(URL_, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'query=' + encodeURIComponent('mutation { scena_startLaunch { launch { active } } }') }))
    expect(res.status).toBe(415)
    const text = await POST(new Request(URL_, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: '{}' }))
    expect(text.status).toBe(415)
    const launch = await (await POST(json({ query: '{ scena_launch { active } }' }))).json()
    expect(launch).toEqual({ data: { scena_launch: { active: false } } })
  })

  it('refuză o cerere prea mare, declarată sau nu', async () => {
    const big = 'x'.repeat(1_100_000)
    expect((await POST(json({ query: '{ __typename }', pad: big }, { 'content-length': '1100100' }))).status).toBe(413)
    const understated = new Request(URL_, { method: 'POST', headers: { 'content-type': 'application/json', 'content-length': '10' }, body: JSON.stringify({ query: '{ __typename }', pad: big }) })
    expect((await POST(understated)).status).toBe(413)
  })

  it('o mutație nu merge prin GET', async () => {
    const res = await GET(new Request(`${URL_}?query=${encodeURIComponent('mutation { scena_stopLaunch { user_errors { code } } }')}`, { headers: { accept: 'application/json' } }))
    expect(res.status).toBe(405)
  })

  it('o eroare neașteptată nu scapă ca text brut', async () => {
    const res = await POST(json({ query: '{ scena_participant(campaignId: 1) { fan_id } }' }))
    const body = (await res.json()) as { errors: { message: string }[] }
    expect(body.errors[0].message).not.toMatch(/at \w+|node_modules|\/Users\//)
  })
})

describe('antete și secrete', () => {
  it('next.config pune noindex și antetele de bază pe orice cale', async () => {
    const rules = (await nextConfig.headers?.()) ?? []
    expect(rules).toHaveLength(1)
    expect(rules[0].source).toBe('/:path*')
    const h = Object.fromEntries(rules[0].headers.map((x) => [x.key, x.value]))
    expect(h['X-Robots-Tag']).toBe('noindex, nofollow')
    expect(h['X-Content-Type-Options']).toBe('nosniff')
    expect(h['Referrer-Policy']).toBe('strict-origin-when-cross-origin')
    expect(h['X-Frame-Options']).toBeUndefined()
    expect(h['Content-Security-Policy']).toBe("frame-ancestors 'self'")
  })

  it('secretul cozii nu cade pe cel public în producție', () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('SCENA_QUEUE_SECRET', '')
    vi.stubEnv('SCENA_SESSION_SECRET', '')
    expect(() => queueSecret()).toThrow(/SCENA_QUEUE_SECRET/)
    vi.stubEnv('SCENA_SESSION_SECRET', 'un-secret-lung-de-cel-putin-16')
    const derived = queueSecret()
    expect(derived).not.toBe('scena-dev-queue-secret')
    expect(derived).toHaveLength(64)
    vi.stubEnv('SCENA_QUEUE_SECRET', 'propriul-secret')
    expect(queueSecret()).toBe('propriul-secret')
    // a token made with the public development secret does not open a production queue
    vi.stubEnv('NODE_ENV', 'test')
    vi.stubEnv('SCENA_QUEUE_SECRET', '')
    vi.stubEnv('SCENA_SESSION_SECRET', '')
    const forged = signToken('sess-12345678', new Date(Date.now() + 60_000))
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('SCENA_QUEUE_SECRET', 'propriul-secret')
    expect(verifyToken(forged, 'sess-12345678', new Date())).toBe(false)
  })

  it('un document prea mare e refuzat', async () => {
    const store = createMemoryStore()
    const r = await ingestDocument(store, { name: 'x', text: 'a'.repeat(MAX_DOCUMENT_TEXT + 1), dataset: 'inventat' }, patternExtractor, new Date())
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.errors[0].code).toBe('DOCUMENT_TOO_LARGE')
    expect(store.documents.size).toBe(0)
  })
})

// The access check and GraphQL must read the same request (found by the automated security review, 26 Nov 2026).
import { describe as describeSame, expect as expectSame, it as itSame } from 'vitest'
import { POST as POST_SAME } from '../../src/app/api/graphql/route'

describeSame('ruta GraphQL · aceeași cerere pentru verificare și pentru execuție', () => {
  const call = (body: string, type: string) => POST_SAME(new Request('http://localhost/api/graphql', { method: 'POST', headers: { 'content-type': type }, body }))
  itSame('refuză un corp care nu e application/json', async () => {
    expectSame((await call('{"query":"{ __typename }"}', 'text/plain')).status).toBe(415)
  })
  itSame('refuză mai multe operații într-o cerere', async () => {
    expectSame((await call('[{"query":"{ __typename }"}]', 'application/json')).status).toBe(400)
  })
  itSame('refuză o cerere fără interogare', async () => {
    expectSame((await call('{"variables":{}}', 'application/json')).status).toBe(400)
  })
})
