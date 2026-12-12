import { expect, test, type APIResponse, type BrowserContext } from './base'
import { roleAllowsPath } from '../src/domain/acces/paths'
import type { Role } from '../src/domain/acces/roles'
import { ROLE_COOKIE, signRoleSession } from '../src/domain/acces/token'
import { clientSub, freshContext, postSub, roleContext } from './helpers'
import { tt } from './t'

type Claim = { role: Role; sub: string }

/** Samples taken from reading src/domain/acces/paths.ts. `allowed` must pass the gate, `refused` must be 403 (pages) or 401 (api). */
const MATRIX: { who: string; claim: Claim; allowed: string[]; refused: string[] }[] = [
  {
    who: 'marketing',
    claim: { role: 'marketing', sub: '-' },
    allowed: ['/consola/studio', '/consola/studio/fani', '/api/studio', '/api/graphql'],
    refused: ['/consola', '/control', '/magazin', '/qr', '/consola/oameni', '/api/creatie'],
  },
  {
    who: 'client',
    claim: { role: 'client', sub: clientSub('matrice@example.test') },
    allowed: ['/magazin', '/cos', '/plata-simulata', '/bilet/ABC123', '/demo/client', '/campanii/campaign%3Abeach-please-2027-clipuri', '/program', '/lansare', '/c/abcdef', '/api/graphql', '/brand/logo.svg'],
    refused: ['/consola', '/consola/oameni', '/consola/integrare', '/control', '/echipa', '/regie', '/qr', '/artist/duo-umbrela-rosie', '/eu', '/start'],
  },
  {
    who: 'artist',
    claim: { role: 'artist', sub: 'duo-umbrela-rosie' },
    allowed: ['/artist/duo-umbrela-rosie', '/artist/duo-umbrela-rosie/orice', '/api/graphql', '/studio/scan-demo-1.svg'],
    refused: ['/artist/alt-act', '/artist', '/magazin', '/consola/studio', '/control', '/echipa', '/qr', '/eu'],
  },
  {
    who: 'echipa',
    claim: { role: 'echipa', sub: '-' },
    allowed: ['/echipa', '/echipa/orice', '/api/graphql', '/api/qm/ask'],
    refused: ['/control', '/consola', '/magazin', '/artist/duo-umbrela-rosie', '/qr', '/regie', '/eu'],
  },
  {
    who: 'organizator',
    claim: { role: 'organizator', sub: '-' },
    allowed: ['/control', '/consola/oameni', '/consola/juridic', '/consola/integrare', '/echipa', '/regie', '/qr', '/program', '/c/abcdef', '/api/graphql', '/api/regie/emitator'],
    refused: ['/magazin', '/cos', '/bilet/ABC123', '/artist/duo-umbrela-rosie', '/demo/client', '/eu', '/campanii/x'],
  },
  {
    who: 'post (Director general)',
    claim: { role: 'post', sub: postSub('DG') },
    allowed: ['/control', '/eu', '/eu/acreditare', '/consola/structura/constructor', '/consola/oameni', '/consola/acreditari', '/consola/poarta', '/consola/departament/dep-01', '/consola/studio', '/consola/studio/jackpot', '/consola/studio/jackpot/montaj', '/consola/studio/jackpot/clip/clip-0001', '/consola/bucla', '/consola/venituri', '/api/graphql', '/api/jackpot/captions'],
    refused: ['/magazin', '/cos', '/consola', '/consola/juridic', '/consola/integrare', '/consola/lansare', '/consola/evenimente', '/consola/departament/dep-01/x', '/consola/structura', '/regie', '/qr', '/artist/duo-umbrela-rosie', '/echipa', '/start'],
  },
]

const isApi = (p: string) => p === '/api' || p.startsWith('/api/')

/** A gate verdict from one response: `blocked` is the gate's own refusal (403 on pages, 401 on routes, or the login redirect). A route may still answer 403 itself once the gate let the role through (QM, brief): that is not the gate. */
const blocked = (r: APIResponse, path: string): boolean =>
  isApi(path) ? r.status() === 401 : r.status() === 403 || (r.status() >= 300 && r.status() < 400 && (r.headers()['location'] ?? '').includes('/parola'))

async function get(context: BrowserContext, path: string): Promise<APIResponse> {
  return context.request.get(path, { maxRedirects: 0, failOnStatusCode: false })
}

test.describe('14. Matricea de acces', () => {
  for (const row of MATRIX) {
    test(`${row.who}: drumurile lui trec, celelalte sunt refuzate (și domeniul spune la fel)`, async ({ browser }) => {
      const context = await roleContext(browser, row.claim)
      for (const path of row.allowed) {
        expect(roleAllowsPath(row.claim, path), `domain says ${path} is refused for ${row.who}`).toBe(true)
        const r = await get(context, path)
        expect(blocked(r, path), `${row.who} ${path} -> ${r.status()}`).toBe(false)
      }
      for (const path of row.refused) {
        expect(roleAllowsPath(row.claim, path), `domain says ${path} is allowed for ${row.who}`).toBe(false)
        const r = await get(context, path)
        expect(r.status(), `${row.who} ${path}`).toBe(isApi(path) ? 401 : 403)
      }
      await context.close()
    })
  }

  test('proprietarul (parola) trece peste tot, fără sesiune totul trimite la parolă sau dă 401', async ({ browser, request }) => {
    for (const path of ['/start', '/magazin', '/consola/juridic', '/control', '/qr', '/artist/duo-umbrela-rosie', '/eu']) {
      const r = await request.get(path, { maxRedirects: 0, failOnStatusCode: false })
      expect(blocked(r, path), `owner ${path} -> ${r.status()}`).toBe(false)
    }
    const none = await freshContext(browser)
    for (const path of ['/start', '/magazin', '/consola/juridic', '/control']) {
      const r = await get(none, path)
      expect(r.status(), path).toBe(307)
      expect(r.headers()['location']).toContain('/parola')
    }
    expect((await get(none, '/api/graphql')).status()).toBe(401)
    expect((await get(none, '/api/raport')).status()).toBe(401)
    expect((await get(none, '/parola')).status()).toBe(200)
    // the machine routes keep their own secret: no key is a 401 from the route, never a redirect to the login page
    expect((await get(none, '/api/ingest/health')).status()).toBe(401)
    await none.close()
  })

  test('un cookie fals, expirat sau semnat cu altă cheie nu deschide nimic', async ({ browser }) => {
    const base = process.env.E2E_BASE_URL ?? ''
    const claim = { role: 'organizator' as const, sub: '-' }
    const good = await signRoleSession(process.env.E2E_SESSION_SECRET ?? '', claim, Math.floor(Date.now() / 1000) + 3600)
    const expired = await signRoleSession(process.env.E2E_SESSION_SECRET ?? '', claim, Math.floor(Date.now() / 1000) - 10)
    const otherKey = await signRoleSession('alta-cheie-de-cel-putin-16-caractere', claim, Math.floor(Date.now() / 1000) + 3600)
    const tampered = good.replace('organizator', 'client')
    const bogus = 'organizator.-.99999999999.abcdef'
    for (const [name, value] of Object.entries({ expired, otherKey, tampered, bogus })) {
      const context = await freshContext(browser)
      await context.addCookies([{ name: ROLE_COOKIE, value, url: base }])
      const r = await get(context, '/control')
      expect(blocked(r, '/control'), `${name} cookie got ${r.status()}`).toBe(true)
      expect(r.status(), name).toBe(307)
      await context.close()
    }
    const context = await roleContext(browser, claim)
    expect(blocked(await get(context, '/control'), '/control')).toBe(false)
    await context.close()
  })

  test('segmentele cu puncte nu ocolesc poarta', async ({ browser }) => {
    const context = await roleContext(browser, { role: 'client', sub: '-' })
    for (const path of ['/magazin/%2e%2e/consola', '/magazin/%2E%2E/control', '/magazin/..%2fconsola']) {
      const r = await get(context, path)
      expect(r.status(), path).toBe(403)
    }
    await context.close()
  })

  // A page of someone else (another department's home) or one without the right (revenue) calls notFound() after the shell of the page has been sent,
  // so the status stays 200 (Next with Cache Components: "a request-time check inside the page runs after the shell is sent"). What must hold is the page itself.
  for (const lang of ['ro', 'en'] as const) {
    test(`pagina „nu există” din consolă e a aplicației, în ${lang.toUpperCase()}, nu cea implicită Next`, async ({ browser }) => {
      const context = await roleContext(browser, { role: 'post', sub: postSub('F2') })
      await context.addCookies([{ name: 'scena_lang', value: lang, url: process.env.E2E_BASE_URL ?? 'http://localhost' }])
      const page = await context.newPage()
      for (const path of ['/consola/departament/dep-01', '/consola/venituri']) {
        await page.goto(path)
        const view = page.getByTestId('not-found')
        await expect(view.getByRole('heading', { level: 1 }), path).toHaveText(tt(lang, 'nf.title'))
        await expect(view).toContainText(tt(lang, 'nf.text'))
        await expect(page.locator('body')).not.toContainText('This page could not be found')
        await expect(page.locator('body')).not.toContainText(/^404$/m)
        // the way back is the home of this role (a post without a link opens Event Control)
        await expect(view.getByTestId('not-found-home')).toHaveText(tt(lang, 'nf.home'))
        await expect(view.getByTestId('not-found-home')).toHaveAttribute('href', '/control')
        // a not-found page never confirms that the other department exists: the text is the same for both
        await expect(page.locator('body')).not.toContainText('Direcția generală')
      }
      await context.close()
    })
  }

  test('o adresă care nu există deloc răspunde 404 cu aceeași pagină', async ({ page }) => {
    const r = await page.goto('/nu-exista-asa-ceva')
    expect(r?.status()).toBe(404)
    await expect(page.getByTestId('not-found').getByRole('heading', { level: 1 })).toHaveText(tt('ro', 'nf.title'))
    await expect(page.getByTestId('not-found-home')).toHaveAttribute('href', '/start')
    await expect(page.locator('body')).not.toContainText('This page could not be found')
  })
})
