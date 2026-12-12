import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test, type Browser, type BrowserContext, type Page } from './base'
import { freshContext, roleContext } from './helpers'
import { tt, type Lang } from './t'

/**
 * The session bridge of „Mesajul artistului”, on a server of its own that `e2e/run.mjs` starts after the main run: it has a throwaway bridge key
 * (SCENA_BRIDGE_KEY) and a stand-in for HeyGen inside its process (e2e/fake-heygen.mjs), so the whole road can be walked without a real key and
 * without a call leaving the machine. The stand-in's clips lead nowhere: nothing can play.
 * The road: the two routes answer only to the key; the artist consents and makes the sample; the organiser approves and chooses the session as the
 * writer of the text; a buyer buys and the ticket says the message is being written; the queue hands the session that buyer's first name; a script
 * that breaks a limit is refused and a good one is taken once; the ticket then says who wrote the text.
 */
const KEY = process.env.E2E_BRIDGE_KEY ?? ''
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } as const
const QUEUE = '/api/punte/mesaj'
const bearer = (key: string) => ({ Authorization: `Bearer ${key}` })
const fits = (page: Page): Promise<boolean> => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
const inLang = async (context: BrowserContext, lang: Lang): Promise<void> => context.addCookies([{ name: 'scena_lang', value: lang, url: process.env.E2E_BASE_URL ?? 'http://localhost' }])
/** The stand-in's clip address resolves nowhere; the request is stopped before it is even tried. */
const noClip = async (context: BrowserContext): Promise<void> => {
  await context.route('https://clip.e2e.invalid/**', (route) => route.abort())
}
const asArtist = (browser: Browser): Promise<BrowserContext> => roleContext(browser, { role: 'artist', sub: 'andru' })

/** Set by whoever wants the pictures (`MESAJ_SHOTS_DIR=<folder> npm run e2e`); without it nothing is written. */
const SHOTS = process.env.MESAJ_SHOTS_DIR ?? ''
async function shot(page: Page, name: string): Promise<void> {
  if (SHOTS === '') return
  mkdirSync(SHOTS, { recursive: true })
  await page.screenshot({ path: join(SHOTS, `${name}.png`), fullPage: true })
}

interface QueueJob {
  id: string
  artist: string
  buyer_name: string
  lang: string
  date_label: string
  approved_text: string
  deadline: string
}

test.describe('33. Mesajul artistului: puntea către sesiune', () => {
  test('cele două rute răspund doar cheii: fără ea sau cu una greșită 401, iar cheia nu deschide nimic altceva', async ({ browser }) => {
    expect(KEY.length, 'E2E_BRIDGE_KEY must come from e2e/run.mjs').toBeGreaterThan(15)
    // nobody: no password cookie, no role cookie
    const anon = await freshContext(browser)
    const none = await anon.request.get(QUEUE, { maxRedirects: 0 })
    expect([none.status(), await none.json()]).toEqual([401, { ok: false, code: 'NEAUTORIZAT' }])
    expect((await anon.request.get(QUEUE, { headers: bearer('o-cheie-gresita-de-proba-0001'), maxRedirects: 0 })).status()).toBe(401)
    expect((await anon.request.get(QUEUE, { headers: { Authorization: `Basic ${KEY}` }, maxRedirects: 0 })).status()).toBe(401)
    const id = '00000000-0000-4000-8000-000000000000'
    expect((await anon.request.post(`${QUEUE}/${id}`, { headers: bearer('o-cheie-gresita-de-proba-0001'), data: { script: 'x' }, maxRedirects: 0 })).status()).toBe(401)
    // the key alone is enough for the queue, which is empty and never cached
    const ok = await anon.request.get(QUEUE, { headers: bearer(KEY), maxRedirects: 0 })
    expect([ok.status(), await ok.json(), ok.headers()['cache-control']]).toEqual([200, { jobs: [] }, 'no-store'])
    expect((await anon.request.post(`${QUEUE}/${id}`, { headers: bearer(KEY), data: { script: 'x' }, maxRedirects: 0 })).status()).toBe(404)
    // and it is the key of these two routes only: everything else still wants the password
    for (const path of ['/api/punte', '/api/punte/altceva', `${QUEUE}/a/b`, '/api/graphql', `/api/mesaj-artist/status?clip=${id}`]) {
      expect((await anon.request.get(path, { headers: bearer(KEY), maxRedirects: 0 })).status(), path).toBe(401)
    }
    const page = await anon.newPage()
    await page.setExtraHTTPHeaders(bearer(KEY))
    await page.goto('/consola/mesaj-artist')
    await expect(page).toHaveURL(/\/parola/)
    await anon.close()
  })

  test('de la cumpărare la clip: sesiunea primește prenumele, trimite textul, iar biletul spune cine l-a scris', async ({ page, browser }) => {
    // the artist: consent, portrait (through the route, as the page sends it), sample
    const artist = await asArtist(browser)
    await noClip(artist)
    const artistPage = await artist.newPage()
    await artistPage.goto('/artist/andru')
    const card = artistPage.getByTestId('mesaj-card')
    await expect(card.getByTestId('mesaj-not-connected')).toHaveCount(0)
    await card.getByTestId('mesaj-consent-box').check()
    await card.getByTestId('mesaj-consent-give').click()
    await expect(card.getByTestId('mesaj-consent-given')).toBeVisible()
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4])
    const sent = await artist.request.post('/api/mesaj-artist/portret?act=andru', { headers: { 'Content-Type': 'image/jpeg' }, data: jpeg })
    expect([sent.status(), await sent.json()]).toEqual([200, { ok: true }])
    await artistPage.reload()
    await expect(card.getByTestId('mesaj-state')).toHaveText(tt('ro', 'ma.state.no_sample'))
    await card.getByTestId('mesaj-sample-start').click()
    await expect(card.getByTestId('mesaj-state')).toHaveText(tt('ro', 'ma.state.awaiting_approval'))
    await artist.close()

    // the organiser: approves, then chooses the session as the writer of the text
    await noClip(page.context())
    await page.goto('/consola/mesaj-artist')
    const source = page.getByTestId('mesaj-source-card')
    await expect(source.getByRole('heading', { name: tt('ro', 'ma.org.source.title') })).toBeVisible()
    await expect(source).toContainText(tt('ro', 'ma.org.source.text', { seconds: 40 }))
    await expect(source).toContainText(tt('ro', 'ma.org.source.needs', { seconds: 40 }))
    await expect(source.getByTestId('mesaj-source-off')).toHaveCount(0)
    await expect(source.getByTestId('mesaj-source')).toHaveAttribute('data-value', 'template')
    await expect(source.getByTestId('mesaj-source-template')).toHaveAttribute('aria-checked', 'true')
    const andru = page.getByTestId('mesaj-artist-andru')
    await andru.getByTestId('mesaj-approve').click()
    await expect(andru.getByTestId('mesaj-state')).toHaveText(tt('ro', 'ma.state.approved'))
    await source.getByTestId('mesaj-source-session').click()
    await expect(source.getByTestId('mesaj-source')).toHaveAttribute('data-value', 'session')
    await expect(source.getByTestId('mesaj-source-session')).toHaveAttribute('aria-checked', 'true')
    await shot(page, 'punte-organiser-switch-desktop-ro')

    // the buyer, on a phone: the ticket says the message is being written, and no clip was asked of the video service yet
    const buyer = await roleContext(browser, { role: 'client', sub: '-' }, PHONE)
    await noClip(buyer)
    const ticket = await buyer.newPage()
    await ticket.goto('/demo/client')
    await ticket.getByTestId('buy-artist-andru').getByRole('radio').check()
    await ticket.getByRole('button', { name: tt('ro', 'dc.buy') }).click()
    await expect(ticket).toHaveURL(/\/bilet\/[A-Z0-9]+$/)
    const message = ticket.getByTestId('ticket-mesaj')
    await expect(message).toHaveAttribute('data-status', 'awaiting_script')
    await expect(message.getByRole('heading')).toHaveText(tt('ro', 'ma.tk.writing'))
    await expect(message.getByTestId('mesaj-clip')).toHaveText(tt('ro', 'ma.clip.awaiting_script', { seconds: 40 }))
    await expect(ticket.locator('video')).toHaveCount(0)
    expect(await fits(ticket), '/bilet overflows horizontally').toBe(true)
    await shot(ticket, 'punte-ticket-writing-phone-ro')

    // the session, with nothing but the key: one waiting clip, with what is needed to write one sentence and nothing else about the buyer
    const session = await freshContext(browser)
    const listed = await session.request.get(QUEUE, { headers: bearer(KEY) })
    expect(listed.status()).toBe(200)
    const { jobs } = (await listed.json()) as { jobs: QueueJob[] }
    expect(jobs).toHaveLength(1)
    const job = jobs[0]
    expect(Object.keys(job).sort()).toEqual(['approved_text', 'artist', 'buyer_name', 'date_label', 'deadline', 'id', 'lang'])
    expect(job).toMatchObject({ artist: 'Andru', lang: 'ro', date_label: '8 iulie 2027' })
    expect(job.buyer_name).toMatch(/^\p{L}+/u)
    expect(job.approved_text).toContain(job.buyer_name)
    expect(job.approved_text).toContain(job.date_label)
    expect(Date.parse(job.deadline)).toBeGreaterThan(Date.now())
    expect(JSON.stringify(job)).not.toContain('@')

    // a script that breaks a limit is refused with the reason and the clip keeps waiting
    const script = `Salut, ${job.buyer_name}! Sunt Andru și abia aștept să cântăm împreună pe ${job.date_label}. Ne vedem în față!`
    const bad = await session.request.post(`${QUEUE}/${job.id}`, { headers: bearer(KEY), data: { script: `${script} Scrie-mi la andru@exemplu` } })
    expect([bad.status(), await bad.json()]).toEqual([422, { ok: false, code: 'SCRIPT_AT', status: 'awaiting_script' }])
    await expect(message).toHaveAttribute('data-status', 'awaiting_script')
    // a good one is taken, once
    const taken = await session.request.post(`${QUEUE}/${job.id}`, { headers: bearer(KEY), data: { script } })
    expect([taken.status(), await taken.json()]).toEqual([200, { ok: true, id: job.id, status: 'processing' }])
    const again = await session.request.post(`${QUEUE}/${job.id}`, { headers: bearer(KEY), data: { script } })
    expect(again.status()).toBe(409)
    expect(await again.json()).toMatchObject({ ok: false, code: 'NOT_AWAITING' })
    expect(await (await session.request.get(QUEUE, { headers: bearer(KEY) })).json()).toEqual({ jobs: [] })
    await session.close()

    // the ticket follows by itself (it asks every few seconds): the clip is there with its AI label and the line that says who wrote the text
    const clip = message.getByTestId('mesaj-clip')
    await expect(clip).toHaveAttribute('data-status', 'ready', { timeout: 30_000 })
    await expect(message.getByRole('heading')).toHaveText(tt('ro', 'ma.tk.title', { name: 'Andru' }))
    await expect(clip.getByTestId('mesaj-ai-label')).toHaveText(tt('ro', 'ma.ai.label'))
    await expect(clip.getByTestId('mesaj-script-by')).toHaveText(tt('ro', 'ma.clip.by.session'))
    expect(await fits(ticket), '/bilet overflows horizontally with the clip').toBe(true)
    await shot(ticket, 'punte-ticket-ready-phone-ro')
    // and in English
    await inLang(buyer, 'en')
    await ticket.reload()
    await expect(ticket.getByTestId('mesaj-script-by')).toHaveText(tt('en', 'ma.clip.by.session'), { timeout: 30_000 })
    await buyer.close()

    // the organiser sees, for that buyer's clip, where the text came from and the text itself
    await page.reload()
    const row = page.getByTestId('mesaj-buyer-clip').first()
    await expect(row.getByTestId('mesaj-clip-source')).toHaveAttribute('data-source', 'session')
    await expect(row.getByTestId('mesaj-clip-source')).toHaveText(tt('ro', 'ma.org.clip.by.session'))
    await expect(row.getByTestId('mesaj-clip-script')).toHaveText(script)
    await shot(page, 'punte-organiser-clip-desktop-ro')
    // back on the approved text, so the choice is seen to be one that can be taken back
    await page.getByTestId('mesaj-source-template').click()
    await expect(page.getByTestId('mesaj-source')).toHaveAttribute('data-value', 'template')
  })
})
