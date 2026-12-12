import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test, type Browser, type BrowserContext, type Page } from './base'
import { roleContext, watch } from './helpers'
import { tt, type Lang } from './t'

/**
 * „Mesajul artistului”, on the server of the suite, which has no HeyGen key on purpose: nothing here can reach the video service or spend a credit.
 * What is checked is what a person sees in that state and the rules that hold with or without a key: the artist's page says plainly that HeyGen is
 * not connected and what is missing; the purchase asks for the favourite artist; the artist who has not consented is listed closed; the ticket says
 * the message comes after the approval and shows no clip; in Romanian and in English; on a phone without sideways scrolling.
 */
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } as const
const DESKTOP = { viewport: { width: 1440, height: 900 } } as const
const fits = (page: Page): Promise<boolean> => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

/** Set by whoever wants the pictures (`MESAJ_SHOTS_DIR=<folder> npm run e2e`); without it nothing is written. */
const SHOTS = process.env.MESAJ_SHOTS_DIR ?? ''
async function shot(page: Page, name: string): Promise<void> {
  if (SHOTS === '') return
  mkdirSync(SHOTS, { recursive: true })
  await page.screenshot({ path: join(SHOTS, `${name}.png`), fullPage: true })
}

const inLang = async (context: BrowserContext, lang: Lang): Promise<void> => context.addCookies([{ name: 'scena_lang', value: lang, url: process.env.E2E_BASE_URL ?? 'http://localhost' }])
const asArtist = (browser: Browser, options: Parameters<Browser['newContext']>[0] = {}): Promise<BrowserContext> => roleContext(browser, { role: 'artist', sub: 'andru' }, options)
const asClient = (browser: Browser, options: Parameters<Browser['newContext']>[0] = {}): Promise<BrowserContext> => roleContext(browser, { role: 'client', sub: '-' }, options)
const MISSING = 'HEYGEN_API_KEY, HEYGEN_VOICE_ID'

test.describe('32. Mesajul artistului (fără cheie HeyGen)', () => {
  for (const lang of ['ro', 'en'] as const) {
    test(`pagina artistului spune că HeyGen nu este legat și ce lipsește (${lang})`, async ({ browser }) => {
      const context = await asArtist(browser, PHONE)
      await inLang(context, lang)
      const page = await context.newPage()
      const problems = watch(page)
      await page.goto('/artist/andru')
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Andru')
      await expect(page.getByTestId('mesaj-demo-artist')).toHaveText(tt(lang, 'ma.page.demo'))
      const card = page.getByTestId('mesaj-card')
      await expect(card.getByRole('heading', { name: tt(lang, 'ma.card.title') })).toBeVisible()
      const off = card.getByTestId('mesaj-not-connected')
      await expect(off).toContainText(tt(lang, 'ma.notConnected'))
      await expect(off).toContainText(tt(lang, 'ma.notConnected.missing', { missing: MISSING }))
      await expect(card.getByTestId('mesaj-voice')).toContainText(tt(lang, 'ma.voice.unset'))
      await expect(card.getByTestId('mesaj-state')).toHaveText(tt(lang, 'ma.state.no_consent'))
      // nothing can be generated: no consent, no portrait, no connection
      await expect(card.getByTestId('mesaj-sample-start')).toBeDisabled()
      await expect(card.getByTestId('mesaj-usage')).toHaveText(tt(lang, 'ma.usage', { used: 0, cap: 30 }))
      // the preview fills the placeholders with the sample name and the event and date of the store
      await expect(card.getByTestId(`mesaj-preview-${lang}`)).toContainText('Maria')
      await expect(card.getByTestId(`mesaj-preview-${lang}`)).toContainText(lang === 'ro' ? '8 iulie 2027' : '8 July 2027')
      await expect(card.getByTestId(`mesaj-preview-${lang}`)).not.toContainText('{')
      await expect(page.locator('video')).toHaveCount(0)
      expect(await fits(page), '/artist/andru overflows horizontally').toBe(true)
      await shot(page, `artist-phone-${lang}`)
      expect(problems.console, problems.console.join('\n')).toEqual([])
      await context.close()
    })
  }

  test('artistul își dă acordul fără cheie, dar proba rămâne oprită; pe ecran lat, la fel', async ({ browser }) => {
    const context = await asArtist(browser, DESKTOP)
    const page = await context.newPage()
    await page.goto('/artist/andru')
    const card = page.getByTestId('mesaj-card')
    await expect(card.getByTestId('mesaj-consent-give')).toBeDisabled()
    await card.getByTestId('mesaj-consent-box').check()
    await card.getByTestId('mesaj-consent-give').click()
    await expect(card.getByTestId('mesaj-consent-given')).toBeVisible()
    await expect(card.getByTestId('mesaj-state')).toHaveText(tt('ro', 'ma.state.no_portrait'))
    await expect(card.getByTestId('mesaj-sample-start')).toBeDisabled()
    await expect(card.getByTestId('mesaj-not-connected')).toBeVisible()
    await shot(page, 'artist-desktop-ro')
    // the artist's session opens nothing of the organiser's
    const res = await page.goto('/consola/mesaj-artist')
    expect(res?.status()).toBe(403)
    await context.close()
  })

  for (const lang of ['ro', 'en'] as const) {
    test(`cumpărarea cere artistul preferat; Playboi Carti e închis, cu „așteaptă acordul” (${lang})`, async ({ browser }) => {
      const context = await asClient(browser, PHONE)
      await inLang(context, lang)
      const page = await context.newPage()
      const problems = watch(page)
      await page.goto('/demo/client')
      const group = page.getByRole('group', { name: tt(lang, 'ma.buy.legend') })
      await expect(group).toBeVisible()
      const andru = page.getByTestId('buy-artist-andru')
      await expect(andru).toContainText('Andru')
      await expect(andru).toContainText(tt(lang, 'ma.demoArtist'))
      await expect(andru.getByRole('radio')).toBeEnabled()
      await expect(andru.getByRole('radio')).not.toBeChecked()
      const carti = page.getByTestId('buy-artist-playboi-carti')
      await expect(carti).toContainText('Playboi Carti')
      await expect(carti).toContainText(tt(lang, 'ma.awaitingConsent'))
      await expect(carti.getByRole('radio')).toBeDisabled()
      // no picture, no clip of anybody on this page
      await expect(page.locator('video')).toHaveCount(0)
      expect(await fits(page), '/demo/client overflows horizontally').toBe(true)
      await shot(page, `purchase-phone-${lang}`)

      // without a choice the browser holds the form back
      await page.getByRole('button', { name: tt(lang, 'dc.buy') }).click()
      await expect(page).toHaveURL(/\/demo\/client$/)
      expect(await andru.getByRole('radio').evaluate((el) => (el as HTMLInputElement).validity.valueMissing)).toBe(true)
      // and when the browser's own check is taken away, the server refuses and nothing is bought
      await andru.getByRole('radio').evaluate((el) => el.removeAttribute('required'))
      await page.getByRole('button', { name: tt(lang, 'dc.buy') }).click()
      await expect(page.getByRole('alert').filter({ hasText: tt(lang, 'ma.err.ARTIST_REQUIRED') })).toBeVisible()
      await expect(page).toHaveURL(/\/demo\/client$/)

      // with the choice the ticket is bought; the artist is not approved, so the ticket says the message comes later and shows no clip
      await page.getByTestId('buy-artist-andru').getByRole('radio').check()
      await page.getByRole('button', { name: tt(lang, 'dc.buy') }).click()
      await expect(page).toHaveURL(/\/bilet\/[A-Z0-9]+$/)
      const message = page.getByTestId('ticket-mesaj')
      await expect(message).toHaveAttribute('data-kind', 'awaiting')
      await expect(message.getByRole('heading')).toHaveText(tt(lang, 'ma.tk.title', { name: 'Andru' }))
      await expect(message).toContainText(tt(lang, 'ma.tk.awaiting', { name: 'Andru' }))
      await expect(page.locator('video')).toHaveCount(0)
      await expect(page.getByTestId('mesaj-clip')).toHaveCount(0)
      expect(await fits(page), '/bilet overflows horizontally').toBe(true)
      await shot(page, `ticket-phone-${lang}`)
      expect(problems.console, problems.console.join('\n')).toEqual([])
      if (lang === 'ro') {
        await page.setViewportSize(DESKTOP.viewport)
        await shot(page, 'ticket-desktop-ro')
        await page.goto('/demo/client')
        await shot(page, 'purchase-desktop-ro')
      }
      await context.close()
    })
  }

  test('organizatorul: pagina de aprobare e în meniu, spune ce lipsește, nu are ce aproba fără probă, iar Carti rămâne închis', async ({ page, browser }) => {
    const problems = watch(page)
    await page.setViewportSize(DESKTOP.viewport)
    await page.goto('/consola/mesaj-artist')
    await expect(page.getByRole('heading', { level: 1, name: tt('ro', 'nav.mesaj-artist') })).toBeVisible()
    await expect(page.getByRole('link', { name: tt('ro', 'nav.mesaj-artist') }).first()).toHaveAttribute('href', '/consola/mesaj-artist')
    await expect(page.getByTestId('mesaj-not-connected')).toContainText(tt('ro', 'ma.notConnected.missing', { missing: MISSING }))
    await expect(page.getByTestId('mesaj-usage')).toHaveText(tt('ro', 'ma.usage', { used: 0, cap: 30 }))
    const andru = page.getByTestId('mesaj-artist-andru')
    // the consent given by the artist in the test above is on the record, with who and when
    await expect(andru.getByTestId('mesaj-consent-line')).toContainText(tt('ro', 'ma.org.by.artist'))
    await expect(andru.getByTestId('mesaj-state')).toHaveText(tt('ro', 'ma.state.no_portrait'))
    await expect(andru).toContainText(tt('ro', 'ma.org.sample.none'))
    await expect(andru.getByTestId('mesaj-approve')).toHaveCount(0)
    await expect(andru.getByTestId('mesaj-prepare')).toBeDisabled()
    const carti = page.getByTestId('mesaj-artist-playboi-carti')
    await expect(carti.getByTestId('mesaj-state')).toHaveText(tt('ro', 'ma.awaitingConsent'))
    await expect(carti).toContainText(tt('ro', 'ma.org.locked'))
    await expect(carti.getByRole('button')).toHaveCount(0)
    // the two buyers of the tests above chose an artist who is not approved: nothing was generated for them
    // (the specs before this one bought tickets too, so the number is at least two)
    await expect(page.getByTestId('mesaj-waiting')).toContainText(new RegExp(tt('ro', 'ma.org.waiting.text', { n: 0 }).replace('0', '\\d+')))
    await expect(page.getByTestId('mesaj-buyer-clip')).toHaveCount(0)
    await expect(page.locator('video')).toHaveCount(0)
    await shot(page, 'organiser-desktop-ro')
    expect(problems.console, problems.console.join('\n')).toEqual([])

    // the demo artist enters the way every role does: his code is drawn on /qr, and the link in it lands on his own page
    await page.goto('/qr?act=andru')
    await expect(page.locator('#cod-artist')).toContainText(tt('ro', 'qr.act', { name: `Andru (${tt('ro', 'ma.demoArtist')})` }))

    // on a phone, and in English
    const context = await browser.newContext({ storageState: 'e2e-results/owner.json', baseURL: process.env.E2E_BASE_URL, ...PHONE })
    await inLang(context, 'en')
    const phone = await context.newPage()
    await phone.goto('/consola/mesaj-artist')
    await expect(phone.getByTestId('mesaj-not-connected')).toContainText(tt('en', 'ma.notConnected'))
    await expect(phone.getByTestId('mesaj-artist-playboi-carti')).toContainText(tt('en', 'ma.awaitingConsent'))
    expect(await fits(phone), '/consola/mesaj-artist overflows horizontally').toBe(true)
    await shot(phone, 'organiser-phone-en')
    await context.close()
  })

  test('rutele: fără sesiune 401; clientul nu poate trimite un portret și nu poate citi un clip care nu e al lui', async ({ browser }) => {
    const anon = await browser.newContext({ storageState: { cookies: [], origins: [] }, baseURL: process.env.E2E_BASE_URL })
    expect((await anon.request.get('/api/mesaj-artist/status?clip=00000000-0000-4000-8000-000000000000')).status()).toBe(401)
    await anon.close()
    const context = await asClient(browser)
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4])
    const up = await context.request.post('/api/mesaj-artist/portret?act=andru', { headers: { 'Content-Type': 'image/jpeg' }, data: jpeg })
    expect([up.status(), await up.json()]).toEqual([403, { ok: false, code: 'NEAUTORIZAT', detail: '' }])
    expect((await context.request.get('/api/mesaj-artist/status?clip=00000000-0000-4000-8000-000000000000')).status()).toBe(403)
    await context.close()
    // the artist with a consent on record sends a portrait: with no key the answer is the honest one, and nothing is kept
    const artist = await asArtist(browser)
    const sent = await artist.request.post('/api/mesaj-artist/portret?act=andru', { headers: { 'Content-Type': 'image/jpeg' }, data: jpeg })
    expect([sent.status(), await sent.json()]).toEqual([503, { ok: false, code: 'NOT_CONNECTED', detail: 'HEYGEN_API_KEY' }])
    const page = await artist.newPage()
    await page.goto('/artist/andru')
    await expect(page.getByTestId('mesaj-portrait-state')).toHaveText(tt('ro', 'ma.portrait.none'))
    await artist.close()
  })
})
