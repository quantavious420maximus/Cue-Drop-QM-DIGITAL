import { describe, expect, it } from 'vitest'
import { decideGate, gateConfig, isApiPath, isExemptPath, passwordMatches, safeNext, sameBytes, signSession, verifySession, type GateEnv } from '../../src/lib/gate'

const NOW = new Date('2026-11-26T12:00:00Z')
const SECONDS = Math.floor(NOW.getTime() / 1000)
const SECRET = 'un-secret-lung-de-cel-putin-16'
const PROD: GateEnv = { NODE_ENV: 'production', SCENA_PASSWORD: 'parola-de-proba', SCENA_SESSION_SECRET: SECRET }
const DEV: GateEnv = { NODE_ENV: 'development' }

const decide = (over: Partial<Parameters<typeof decideGate>[0]> & { pathname: string }) => decideGate({ cookie: undefined, env: PROD, now: NOW, ...over })

describe('poarta cu parolă: decizia', () => {
  it('fără cookie: paginile duc la /parola, rutele API primesc 401', async () => {
    expect(await decide({ pathname: '/' })).toEqual({ action: 'redirect', to: '/parola' })
    expect(await decide({ pathname: '/consola/juridic', search: '?x=1' })).toEqual({ action: 'redirect', to: `/parola?inapoi=${encodeURIComponent('/consola/juridic?x=1')}` })
    expect(await decide({ pathname: '/api/graphql' })).toEqual({ action: 'unauthorized' })
    expect(await decide({ pathname: '/api/altceva' })).toEqual({ action: 'unauthorized' })
    expect(await decide({ pathname: '/api' })).toEqual({ action: 'unauthorized' })
  })

  it('cu un cookie semnat și neexpirat trece pe orice cale', async () => {
    const cookie = await signSession(SECRET, SECONDS + 3600)
    for (const pathname of ['/', '/consola', '/api/graphql', '/bilet/abc']) expect(await decide({ pathname, cookie })).toEqual({ action: 'allow' })
  })

  it('semnătură greșită, cookie expirat, expirare schimbată și valori ciudate sunt refuzate', async () => {
    const good = await signSession(SECRET, SECONDS + 3600)
    const [expiry, sig] = good.split('.')
    const forged = [
      `${expiry}.${sig.slice(0, -2)}xx`, // bad signature
      await signSession('alt-secret-tot-lung-de-16', SECONDS + 3600), // signed with another secret
      `${SECONDS + 999999}.${sig}`, // a longer life with the old signature
      await signSession(SECRET, SECONDS - 1), // expired
      await signSession(SECRET, SECONDS), // expires right now
      'gunoi',
      '.abc',
      `${SECONDS + 3600}.`,
      'NaN.abc',
      '',
    ]
    for (const cookie of forged) expect(await decide({ pathname: '/', cookie }), cookie).toEqual({ action: 'redirect', to: '/parola' })
    expect(await decide({ pathname: '/api/graphql', cookie: forged[0] })).toEqual({ action: 'unauthorized' })
  })

  it('/parola și /api/cron sunt scutite de cookie; rutele cron au secretul lor', async () => {
    for (const pathname of ['/parola', '/parola/intra', '/api/cron/clipuri', '/_next/static/x.js', '/favicon.ico']) expect(await decide({ pathname })).toEqual({ action: 'allow' })
    expect(isExemptPath('/parolaX')).toBe(false)
    expect(isExemptPath('/api/cronx')).toBe(false)
    expect(await decide({ pathname: '/api/cronx' })).toEqual({ action: 'unauthorized' })
  })

  it('în producție, fără parolă sau fără secret (sau cu secret scurt), tot site-ul dă 503, și /parola, și cron', async () => {
    const broken: GateEnv[] = [
      { NODE_ENV: 'production' },
      { NODE_ENV: 'production', SCENA_PASSWORD: 'p' },
      { NODE_ENV: 'production', SCENA_SESSION_SECRET: SECRET },
      { NODE_ENV: 'production', SCENA_PASSWORD: '   ', SCENA_SESSION_SECRET: SECRET },
      { NODE_ENV: 'production', SCENA_PASSWORD: 'p', SCENA_SESSION_SECRET: 'scurt' },
    ]
    for (const env of broken) {
      for (const pathname of ['/', '/api/graphql', '/parola', '/api/cron/clipuri', '/consola']) expect(await decide({ pathname, env }), JSON.stringify(env) + pathname).toEqual({ action: 'unavailable' })
    }
    // even a genuine cookie from an earlier configuration does not open a broken site
    expect(await decide({ pathname: '/', env: broken[0], cookie: await signSession(SECRET, SECONDS + 60) })).toEqual({ action: 'unavailable' })
  })

  it('în dezvoltare, fără parolă, poarta e oprită; cu parolă, funcționează (și fără secret)', async () => {
    expect(await decide({ pathname: '/', env: DEV })).toEqual({ action: 'allow' })
    expect(await decide({ pathname: '/api/graphql', env: DEV })).toEqual({ action: 'allow' })
    expect(await decide({ pathname: '/', env: { NODE_ENV: 'test' } })).toEqual({ action: 'allow' })
    expect(await decide({ pathname: '/', env: {} })).toEqual({ action: 'allow' })
    const withPassword: GateEnv = { NODE_ENV: 'development', SCENA_PASSWORD: 'p' }
    expect(await decide({ pathname: '/', env: withPassword })).toEqual({ action: 'redirect', to: '/parola' })
    expect(await decide({ pathname: '/api/x', env: withPassword })).toEqual({ action: 'unauthorized' })
    const config = gateConfig(withPassword)
    if (config.mode !== 'on') throw new Error('gate should be on')
    expect(await decide({ pathname: '/', env: withPassword, cookie: await signSession(config.secret, SECONDS + 60) })).toEqual({ action: 'allow' })
  })

  it('căile: ce e API și ce nu', () => {
    expect(isApiPath('/api/graphql')).toBe(true)
    expect(isApiPath('/api')).toBe(true)
    expect(isApiPath('/apitest')).toBe(false)
    expect(isApiPath('/')).toBe(false)
  })
})

describe('parola și cookie-ul', () => {
  it('parola se compară fără să conteze lungimea, iar cea greșită e respinsă', async () => {
    expect(await passwordMatches(SECRET, 'parola-de-proba', 'parola-de-proba')).toBe(true)
    expect(await passwordMatches(SECRET, 'parola-de-prob', 'parola-de-proba')).toBe(false)
    expect(await passwordMatches(SECRET, '', 'parola-de-proba')).toBe(false)
    expect(await passwordMatches(SECRET, 'x'.repeat(5000), 'parola-de-proba')).toBe(false)
  })

  it('sameBytes: egale, diferite și de lungimi diferite', () => {
    const b = (s: string) => new TextEncoder().encode(s)
    expect(sameBytes(b('abc'), b('abc'))).toBe(true)
    expect(sameBytes(b('abc'), b('abd'))).toBe(false)
    expect(sameBytes(b('abc'), b('abcd'))).toBe(false)
    expect(sameBytes(b(''), b(''))).toBe(true)
  })

  it('un cookie semnat se verifică doar cu același secret și doar până la expirare', async () => {
    const value = await signSession(SECRET, SECONDS + 10)
    expect(await verifySession(SECRET, value, SECONDS)).toBe(true)
    expect(await verifySession(SECRET, value, SECONDS + 10)).toBe(false)
    expect(await verifySession('alt-secret-lung-16-litere', value, SECONDS)).toBe(false)
    expect(await verifySession(SECRET, undefined, SECONDS)).toBe(false)
  })

  it('după intrare te întorci doar pe o cale din acest site', () => {
    expect(safeNext('/consola/juridic?x=1')).toBe('/consola/juridic?x=1')
    for (const bad of ['//evil.example', 'https://evil.example', '/\\evil.example', '/parola', '/parola/intra', 'consola', '', null, undefined, '/a\nb']) expect(safeNext(bad as string), String(bad)).toBe('/')
  })
})
