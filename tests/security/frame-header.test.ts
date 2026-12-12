import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import nextConfig from '../../next.config'
import { OWNER, canView, type Access, type PageScope } from '../../src/domain/acces/access'
import { roleAllowsPath } from '../../src/domain/acces/paths'
import { decideGate } from '../../src/lib/gate'
import { hasPaneFlag, PANE_SCRIPT, withPaneFlag } from '../../src/lib/pane'
import { signRoleSession } from '../../src/domain/acces/token'
import { fullStore } from '../integration/helpers'

const read = (p: string) => readFileSync(p, 'utf8')

describe('antetul de încadrare', () => {
  it('nu mai e X-Frame-Options (nici DENY), iar frame-ancestors lasă doar aplicația însăși', async () => {
    const rules = (await nextConfig.headers?.()) ?? []
    expect(rules).toHaveLength(1)
    const headers = rules[0].headers
    expect(headers.some((h) => h.key.toLowerCase() === 'x-frame-options')).toBe(false)
    expect(headers.find((h) => h.key === 'Content-Security-Policy')?.value).toBe("frame-ancestors 'self'")
  })

  it('celelalte antete rămân, pe orice cale', async () => {
    const [rule] = (await nextConfig.headers?.()) ?? []
    expect(rule.source).toBe('/:path*')
    const h = Object.fromEntries(rule.headers.map((x) => [x.key, x.value]))
    expect(h['X-Robots-Tag']).toBe('noindex, nofollow')
    expect(h['X-Content-Type-Options']).toBe('nosniff')
    expect(h['Referrer-Policy']).toBe('strict-origin-when-cross-origin')
  })
})

describe('semnul ?in=perete', () => {
  it('se adaugă o singură dată și păstrează restul adresei', () => {
    expect(withPaneFlag('/bilet/abc')).toBe('/bilet/abc?in=perete')
    expect(withPaneFlag('/bilet/abc?x=1')).toBe('/bilet/abc?x=1&in=perete')
    expect(withPaneFlag('/bilet/abc?in=perete')).toBe('/bilet/abc?in=perete')
    expect(withPaneFlag('/consola#sus')).toBe('/consola?in=perete#sus')
    expect(hasPaneFlag('?in=perete')).toBe(true)
    expect(hasPaneFlag('?in=altceva')).toBe(false)
    expect(hasPaneFlag('')).toBe(false)
  })

  it('canView nu are cum să-l vadă: aceeași sesiune, același răspuns, cu sau fără semn, pe toate paginile', () => {
    const store = fullStore()
    const barcode = [...store.tickets.values()][0].barcode
    const scopes: PageScope[] = [{ page: 'artist', act: 'trupa-nisipul-canta' }, { page: 'ticket', barcode }, { page: 'team' }, { page: 'regie' }, { page: 'qr' }, { page: 'wall' }, { page: 'incident', id: 'x' }]
    const sessions: (Access | null)[] = [null, OWNER, ...(['client', 'artist', 'organizator', 'echipa'] as const).map((role): Access => ({ kind: 'role', claim: { role, sub: role === 'artist' ? 'trupa-nisipul-canta' : '-' } }))]
    expect(canView.length).toBe(4) // al patrulea argument este ceasul cererii, nu semnul `?in=perete`
    for (const access of sessions) for (const scope of scopes) expect(canView(store, access, scope, new Date())).toBe(canView(store, access, { ...scope }, new Date()))
  })

  it('poarta decide la fel cu sau fără semn, pentru parolă, roluri și fără sesiune', async () => {
    const env = { NODE_ENV: 'production', SCENA_PASSWORD: 'parola-de-proba', SCENA_SESSION_SECRET: 'un-secret-lung-de-cel-putin-16' }
    const now = new Date('2026-11-26T12:00:00Z')
    const secret = env.SCENA_SESSION_SECRET
    const exp = Math.floor(now.getTime() / 1000) + 3600
    const cookies: (string | undefined)[] = [undefined, await signRoleSession(secret, { role: 'client', sub: 'x' }, exp), await signRoleSession(secret, { role: 'artist', sub: 'trupa-nisipul-canta' }, exp), await signRoleSession(secret, { role: 'organizator', sub: '-' }, exp), await signRoleSession(secret, { role: 'echipa', sub: '-' }, exp)]
    for (const roleCookie of cookies) {
      for (const pathname of ['/regie/perete', '/regie', '/consola', '/artist/trupa-nisipul-canta', '/echipa', '/program', '/bilet/abc', '/api/graphql']) {
        const plain = await decideGate({ pathname, cookie: undefined, roleCookie, env, now })
        const flagged = await decideGate({ pathname, search: '?in=perete', cookie: undefined, roleCookie, env, now })
        expect(flagged.action, `${pathname} ${roleCookie ? 'rol' : 'fără'}`).toBe(plain.action)
      }
    }
    // și calea rolului nu depinde de nimic în afara căii
    expect(roleAllowsPath({ role: 'artist', sub: 'trupa-nisipul-canta' }, '/consola')).toBe(false)
  })

  it('nicio piesă de acces nu citește parametrul', () => {
    for (const file of ['src/domain/acces/access.ts', 'src/domain/acces/operations.ts', 'src/domain/acces/paths.ts', 'src/domain/acces/token.ts', 'src/lib/session.ts', 'src/lib/access.ts', 'src/lib/gate.ts', 'src/proxy.ts', 'src/app/intra/[token]/route.ts']) {
      const src = read(file)
      expect(src, file).not.toMatch(/perete|PANE_|searchParams|hasPaneFlag/)
    }
  })

  it('scriptul doar pune un atribut pe <html> și antetul, banda demo și meniul consolei îl respectă', () => {
    expect(PANE_SCRIPT).toContain("setAttribute('data-pane'")
    expect(PANE_SCRIPT).not.toMatch(/cookie|fetch|localStorage|role/i)
    expect(read('src/components/site-header.tsx')).toContain('data-hide-in-pane')
    expect(read('src/components/demo-banner.tsx')).toContain('data-hide-in-pane')
    expect(read('src/components/shell/console-shell.tsx')).toContain('data-hide-in-pane')
    expect(read('src/app/layout.tsx')).toContain('PANE_SCRIPT')
    expect(read('src/app/globals.css')).toMatch(/html\[data-pane\] \[data-hide-in-pane\]/)
  })
})
