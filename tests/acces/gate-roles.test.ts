import { describe, expect, it } from 'vitest'
import { roleAllowsPath, roleHome } from '../../src/domain/acces/paths'
import { signRoleSession, type RoleClaim } from '../../src/domain/acces/token'
import { decideGate, signSession, type GateEnv } from '../../src/lib/gate'

const SECRET = 'un-secret-lung-de-cel-putin-16'
const PROD: GateEnv = { NODE_ENV: 'production', SCENA_PASSWORD: 'parola-de-proba', SCENA_SESSION_SECRET: SECRET }
const NOW = new Date('2026-11-26T12:00:00Z')
const SECONDS = Math.floor(NOW.getTime() / 1000)

const CLIENT: RoleClaim = { role: 'client', sub: '-' }
const ARTIST: RoleClaim = { role: 'artist', sub: 'trupa-nisipul-canta' }
const ORG: RoleClaim = { role: 'organizator', sub: '-' }
const TEAM: RoleClaim = { role: 'echipa', sub: '-' }

const CLIENT_PATHS = ['/demo/client', '/magazin', '/cos', '/plata-simulata', '/comanda/SCN-000001', '/bilet/ABC123', '/bilet/X', '/campanii/x', '/campanii/campaign%3Abeach', '/program', '/lansare', '/api/graphql', '/brand/beach-please.svg']
const ARTIST_PATHS = ['/artist/trupa-nisipul-canta', '/api/graphql']
const TEAM_PATHS = ['/echipa', '/api/graphql']
const ORG_PATHS = ['/program', '/control', '/consola', '/consola/incident/abc', '/echipa', '/regie', '/qr', '/api/graphql']
const ALL = ['/', '/bilete', '/demo/client', '/magazin', '/bilet/X', '/campanii/x', '/program', '/lansare', '/artist/trupa-nisipul-canta', '/artist/alta-trupa', '/echipa', '/consola', '/consola/logistica', '/regie', '/qr', '/api/graphql', '/api/altceva']

describe('căile fiecărui rol', () => {
  it('matricea cale × rol', () => {
    const matrix: [RoleClaim, string[]][] = [[CLIENT, CLIENT_PATHS], [ARTIST, ARTIST_PATHS], [TEAM, TEAM_PATHS], [ORG, ORG_PATHS]]
    for (const [claim, allowed] of matrix) {
      for (const p of allowed) expect(roleAllowsPath(claim, p), `${claim.role} ${p}`).toBe(true)
      for (const p of ALL.filter((x) => !allowed.some((a) => x === a || x.startsWith(`${a}/`)))) expect(roleAllowsPath(claim, p), `${claim.role} ${p}`).toBe(false)
    }
  })

  it('artistul nu intră pe pagina altui artist și nici pe una care doar începe la fel', () => {
    expect(roleAllowsPath(ARTIST, '/artist/alta-trupa')).toBe(false)
    expect(roleAllowsPath(ARTIST, '/artist/trupa-nisipul-canta-extra')).toBe(false)
    expect(roleAllowsPath(ARTIST, '/artist/trupa-nisipul-canta/../alta-trupa')).toBe(false)
    expect(roleAllowsPath({ role: 'artist', sub: '-' }, '/artist/-')).toBe(false)
    expect(roleAllowsPath(CLIENT, '/consola/../bilet/x')).toBe(false)
  })

  it('fiecare rol are locul lui de aterizare', () => {
    expect(roleHome(CLIENT)).toBe('/demo/client')
    expect(roleHome(ARTIST)).toBe('/artist/trupa-nisipul-canta')
    expect(roleHome(ORG)).toBe('/control')
    expect(roleHome(TEAM)).toBe('/echipa')
  })
})

describe('poarta cu cookie de rol', () => {
  const decide = (pathname: string, roleCookie: string | undefined, cookie?: string, env: GateEnv = PROD) => decideGate({ pathname, roleCookie, cookie, env, now: NOW })
  const session = (claim: RoleClaim, exp = SECONDS + 3600) => signRoleSession(SECRET, claim, exp)

  it('un rol valid trece fără parolă pe căile lui; în rest 403 pe pagini și 401 pe API', async () => {
    const cookie = await session(CLIENT)
    expect(await decide('/magazin', cookie)).toEqual({ action: 'allow' })
    expect(await decide('/consola', cookie)).toEqual({ action: 'forbidden' })
    expect(await decide('/', cookie)).toEqual({ action: 'forbidden' })
    expect(await decide('/api/altceva', cookie)).toEqual({ action: 'unauthorized' })
    expect(await decide('/api/cron/clipuri', cookie)).toEqual({ action: 'allow' }) // rutele cron au secretul lor, ca înainte
  })

  it('jetonul unui rol pe calea altui rol e refuzat, pentru fiecare pereche', async () => {
    const claims = [CLIENT, ARTIST, TEAM, ORG]
    const own: Record<string, string> = { client: '/bilet/X', artist: '/artist/trupa-nisipul-canta', echipa: '/echipa', organizator: '/qr' }
    for (const c of claims) {
      const cookie = await session(c)
      for (const other of claims.filter((o) => o.role !== c.role && !(c.role === 'organizator' && o.role === 'echipa'))) {
        expect(await decide(own[other.role], cookie), `${c.role} pe ${own[other.role]}`).toEqual({ action: 'forbidden' })
      }
    }
  })

  it('cookie expirat, modificat sau de pe alt secret nu deschide nimic', async () => {
    const good = await session(CLIENT)
    const forged = [await session(CLIENT, SECONDS - 1), await session(CLIENT, SECONDS), `${good.slice(0, -2)}xx`, await signRoleSession('alta-cheie-tot-lunga-16', CLIENT, SECONDS + 3600), good.replace('client', 'organizator'), 'gunoi', '']
    for (const roleCookie of forged) {
      expect(await decide('/magazin', roleCookie), roleCookie).toEqual({ action: 'redirect', to: `/parola?inapoi=${encodeURIComponent('/magazin')}` })
      expect(await decide('/api/graphql', roleCookie)).toEqual({ action: 'unauthorized' })
    }
  })

  it('parola deschide tot, ca înainte, și cu un cookie de rol strâmb alături', async () => {
    const password = await signSession(SECRET, SECONDS + 3600)
    for (const p of ALL) expect(await decide(p, 'gunoi', password), p).toEqual({ action: 'allow' })
  })

  it('adresa /intra/ nu cere cookie (jetonul din ea e acreditarea), dar în rest poarta rămâne închisă', async () => {
    expect(await decide('/intra/client.-.0.1.abc', undefined)).toEqual({ action: 'allow' })
    expect(await decide('/intra', undefined)).toEqual({ action: 'redirect', to: `/parola?inapoi=${encodeURIComponent('/intra')}` })
  })

  it('în producție fără parolă sau secret, tot site-ul dă 503, și cu cookie de rol', async () => {
    const cookie = await session(CLIENT)
    expect(await decide('/magazin', cookie, undefined, { NODE_ENV: 'production' })).toEqual({ action: 'unavailable' })
    expect(await decide('/intra/x', cookie, undefined, { NODE_ENV: 'production', SCENA_PASSWORD: 'p' })).toEqual({ action: 'unavailable' })
  })
})
