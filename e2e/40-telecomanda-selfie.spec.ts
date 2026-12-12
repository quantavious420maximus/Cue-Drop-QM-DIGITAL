import { mkdirSync } from 'node:fs'
import { expect, test, type BrowserContext, type Page } from './base'
import { roleContext, watch, type Problems } from './helpers'
import { tt } from './t'

/**
 * The owner's stage flow: the demo client's first name set on the remote before the presentation, a selfie from the phone that becomes the artist's
 * portrait, the clip for that name generated at once, the organiser's approval, and at the end the purchase in the organisers' shop with the name filled
 * in: the ticket shows the clip made ahead at once, with no new generation; a purchase with another first name goes the usual road.
 * It runs on the second server of `npm run e2e` (the stand-in for HeyGen inside its process, see e2e/fake-heygen.mjs): no real key, no call leaves the
 * machine, the stand-in's clips lead nowhere. After spec 35, which leaves the artist approved: this spec starts the artist over, without consent.
 */
const OWNER = { storageState: 'e2e-results/owner.json', baseURL: process.env.E2E_BASE_URL, locale: 'ro-RO' }
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true } as const
const FOLLOW_MS = 5_000
const TOLD_MS = 15_000
/** Where the screenshots of this flow go, to be looked at (outside the repository). */
const SHOTS = process.env.E2E_SELFIE_SHOTS ?? 'e2e-results/selfie'
const NAME = 'Ștefania'
const noClip = async (context: BrowserContext): Promise<void> => {
  await context.route('https://clip.e2e.invalid/**', (route) => route.abort())
}

test.describe('40. Telecomanda: selfie-ul artistului, clipul făcut dinainte și cumpărarea din magazin', () => {
  test.describe.configure({ mode: 'serial' })
  let phoneCtx: BrowserContext
  let stageCtx: BrowserContext
  let artistCtx: BrowserContext
  let phone: Page
  let stage: Page
  let artist: Page
  let problems: { phone: Problems; stage: Problems; artist: Problems }
  let barcode = ''

  const step = (id: string) => expect(phone.getByTestId('remote')).toHaveAttribute('data-step', id)
  const jump = async (id: string) => {
    await phone.getByTestId(`remote-jump-${id}`).click()
    await step(id)
  }
  const usage = async (): Promise<string> => {
    await artist.goto('/artist/andru')
    return (await artist.getByTestId('mesaj-usage').textContent()) ?? ''
  }
  /** The organisers' shop, on the stage screen: one ticket in the cart, then the cart. */
  const toCart = async () => {
    await stage.goto('/magazin')
    await stage.getByRole('button', { name: /^Adaugă în coș/ }).first().click()
    await expect(stage.getByRole('link', { name: /^Coș, 1/ })).toBeVisible()
    await stage.goto('/cos')
  }

  test.beforeAll(async ({ browser }) => {
    mkdirSync(SHOTS, { recursive: true })
    phoneCtx = await browser.newContext({ ...OWNER, ...PHONE })
    stageCtx = await browser.newContext({ ...OWNER, viewport: { width: 1536, height: 960 } })
    artistCtx = await roleContext(browser, { role: 'artist', sub: 'andru' }, PHONE)
    for (const ctx of [phoneCtx, stageCtx, artistCtx]) await noClip(ctx)
    phone = await phoneCtx.newPage()
    stage = await stageCtx.newPage()
    artist = await artistCtx.newPage()
    problems = { phone: watch(phone), stage: watch(stage), artist: watch(artist) }
  })

  test.afterAll(async () => {
    if (phone && (await phone.getByTestId('remote-stop').isEnabled().catch(() => false))) await phone.getByTestId('remote-stop').click()
    await Promise.all([phoneCtx?.close(), stageCtx?.close(), artistCtx?.close()])
  })

  test('pregătirea: numele clientului demo e „Ioana” până îl schimbă prezentatorul, de pe telefon', async () => {
    await stage.goto('/prezentare/ecran')
    await stage.getByRole('button', { name: 'Acest ecran urmează telecomanda' }).click()
    await expect(stage.getByTestId('stage-chip')).toBeVisible()
    await phone.goto('/telecomanda')
    // before the presentation the card is at the top of the remote
    if ((await phone.getByTestId('remote').getAttribute('data-step')) !== '') await phone.getByTestId('remote-stop').click()
    const prep = phone.getByTestId('remote-prep')
    await expect(prep).toContainText('Pregătire')
    const field = phone.getByTestId('remote-demo-name')
    await expect(field).toHaveValue('Ioana')
    await expect(phone.getByTestId('remote-demo-save')).toBeDisabled()
    await field.fill(NAME)
    await phone.screenshot({ path: `${SHOTS}/telecomanda-pregatire-390.png`, fullPage: false })
    await phone.getByTestId('remote-demo-save').click()
    await expect(phone.getByTestId('remote-note')).toHaveText(`Clientul demo se numește ${NAME}.`)
    await expect(phone.getByTestId('remote-demo-save')).toBeDisabled()
    // kept by the server: a fresh load of the remote reads it back
    await phone.reload()
    await expect(phone.getByTestId('remote-demo-name')).toHaveValue(NAME)
  })

  test('pasul 12: acordul îl apasă prezentatorul; selfie-ul devine portretul, iar generarea pornește singură și ajunge gata', async () => {
    // the spec before leaves the artist approved: the artist starts over, with no consent
    await artist.goto('/artist/andru')
    const card = artist.getByTestId('mesaj-card')
    if ((await card.getByTestId('mesaj-consent-given').count()) > 0) {
      await card.getByTestId('mesaj-withdraw').click()
      await artist.getByRole('button', { name: tt('ro', 'ma.consent.withdraw.yes') }).click()
      await expect(card.getByTestId('mesaj-consent-box')).toBeVisible()
    }
    await jump('pagina')
    await expect(stage).toHaveURL(/\/artist\/andru$/, { timeout: FOLLOW_MS })
    const onStage = stage.getByTestId('mesaj-card')
    await expect(onStage.getByTestId('mesaj-portrait-state')).toHaveText(tt('ro', 'ma.portrait.none'), { timeout: TOLD_MS })

    const panel = phone.getByTestId('selfie-panel')
    await expect(panel).toHaveAttribute('data-consent', 'no', { timeout: TOLD_MS })
    // the app never presses the consent: the box waits unticked, the button waits for it
    await expect(panel.getByTestId('selfie-consent-box')).not.toBeChecked()
    await expect(panel.getByTestId('selfie-consent-give')).toBeDisabled()
    // the selfie can be taken before the consent, but not sent
    const input = panel.getByTestId('selfie-file')
    await expect(input).toHaveAttribute('capture', 'user')
    await expect(input).toHaveAttribute('accept', 'image/*')
    const jpeg = await phone.evaluate(() => {
      const c = document.createElement('canvas')
      c.width = 480
      c.height = 640
      const g = c.getContext('2d') as CanvasRenderingContext2D
      g.fillStyle = '#2f6f8f'
      g.fillRect(0, 0, 480, 640)
      g.fillStyle = '#f2c9a0'
      g.beginPath()
      g.arc(240, 280, 130, 0, Math.PI * 2)
      g.fill()
      return c.toDataURL('image/jpeg', 0.9).split(',')[1]
    })
    await input.setInputFiles({ name: 'selfie.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(jpeg, 'base64') })
    await expect(panel.getByTestId('selfie-preview')).toBeVisible()
    await expect(panel.getByTestId('selfie-send')).toBeDisabled()
    await expect(panel).toContainText(tt('ro', 'pz.selfie.needConsent'))
    await panel.getByTestId('selfie-consent').evaluate((el) => el.scrollIntoView({ block: 'start' }))
    await phone.screenshot({ path: `${SHOTS}/telecomanda-acord-390.png` })

    await panel.getByTestId('selfie-consent-box').check()
    await panel.getByTestId('selfie-consent-give').click()
    await expect(panel).toHaveAttribute('data-consent', 'yes', { timeout: TOLD_MS })
    await expect(panel.getByTestId('selfie-send')).toBeEnabled()
    await panel.getByTestId('selfie-preview').evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await phone.screenshot({ path: `${SHOTS}/telecomanda-selfie-390.png` })

    await panel.getByTestId('selfie-send').click()
    await expect(panel.getByTestId('selfie-note')).toHaveText(`Portretul a ajuns. A pornit generarea probei pentru organizator și a clipului pentru ${NAME}.`, { timeout: TOLD_MS })
    await expect(panel.getByTestId('selfie-preview')).toHaveCount(0)
    // the stage shows the artist page with the new portrait, by itself
    await expect(onStage.getByTestId('mesaj-portrait-state')).toContainText('Portret trimis la HeyGen pe', { timeout: TOLD_MS })
    // the real status, as the (stand-in) video service gave it: never „gata” before it said so
    const premade = phone.getByTestId('remote-facts-premade')
    await expect(premade).toHaveAttribute('data-status', 'ready', { timeout: 30_000 })
    await expect(premade).toHaveText(`Clipul pentru ${NAME}: gata. ${tt('ro', 'pz.facts.premade.gate')}`)
    await expect(phone.getByTestId('remote-facts-material')).toContainText('Portretul a sosit.')
    await premade.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await phone.screenshot({ path: `${SHOTS}/telecomanda-stare-390.png` })
  })

  test('pasul 13: organizatorul aprobă de pe telefon; clipul făcut dinainte poate ajunge la cumpărător', async () => {
    await jump('aprobarea')
    await expect(stage).toHaveURL(/\/consola\/mesaj-artist$/, { timeout: FOLLOW_MS })
    const approve = phone.getByTestId('pitch-action-aproba')
    await expect(approve).toBeEnabled({ timeout: 30_000 })
    await approve.click()
    await expect(phone.getByTestId('remote-note')).toHaveText(tt('ro', 'pz.done.approve'))
    await expect(phone.getByTestId('remote-facts-premade')).toHaveText(`Clipul pentru ${NAME}: gata.`, { timeout: TOLD_MS })
  })

  test('pasul 16: clientul demo cumpără în magazin; prenumele e completat, artistul e obligatoriu, iar biletul arată clipul gata imediat', async () => {
    const before = await usage()
    await jump('cumparare')
    await expect(stage).toHaveURL(/\/magazin$/, { timeout: FOLLOW_MS })
    await expect(phone.getByTestId('remote-facts-demo')).toHaveText(`Clientul demo: ${NAME}.`, { timeout: TOLD_MS })

    await toCart()
    await expect(stage.locator('#first_name')).toHaveValue(NAME)
    const others = stage.getByTestId('buy-artist-playboi-carti')
    await expect(others.getByRole('radio')).toBeDisabled()
    await expect(others).toContainText(tt('ro', 'ma.awaitingConsent'))
    // the artist is required, as on the demo purchase
    await stage.getByRole('button', { name: tt('ro', 'cf.co.continue') }).click()
    await expect(stage.locator('#err-artist')).toHaveText(tt('ro', 'ma.err.ARTIST_REQUIRED'))
    await expect(stage).toHaveURL(/\/cos$/)
    await stage.getByTestId('buy-artist-andru').getByRole('radio').check()
    await expect(stage.locator('#err-artist')).toHaveCount(0)
    await stage.getByTestId('buy-artist').scrollIntoViewIfNeeded()
    await stage.screenshot({ path: `${SHOTS}/magazin-checkout-artist-1536.png`, fullPage: true })
    await stage.getByRole('button', { name: tt('ro', 'cf.co.continue') }).click()
    await expect(stage).toHaveURL(/\/plata-simulata/)
    await expect(stage.getByTestId('pp-pick')).toHaveText(`Mesaj de la Andru pentru ${NAME}, pe bilet.`)
    await stage.getByRole('button', { name: tt('ro', 'cf.pay.btn') }).click()
    await expect(stage).toHaveURL(/\/comanda\/SCN-\d+/)
    await stage.getByRole('link', { name: tt('ro', 'cf.or.myTicket') }).first().click()
    await expect(stage).toHaveURL(/\/bilet\/[A-Z0-9]+$/)
    barcode = stage.url().split('/').pop() ?? ''

    // at once: the page is drawn with the clip already ready, the one made ahead for this name
    const message = stage.getByTestId('ticket-mesaj')
    await expect(message).toHaveAttribute('data-status', 'ready')
    await expect(message.getByTestId('ticket-mesaj-prepared')).toHaveText(tt('ro', 'ma.tk.premade'))
    await expect(message.getByTestId('mesaj-clip')).toHaveAttribute('data-status', 'ready', { timeout: TOLD_MS })
    await expect(message.getByTestId('mesaj-ai-label')).toHaveText(tt('ro', 'ma.ai.label'))
    await stage.screenshot({ path: `${SHOTS}/bilet-clip-gata-1536.png` })
    // no new generation was asked for: the day's count is what it was
    expect(await usage()).toBe(before)
  })

  test('pasul 17: „Arată biletul” pune pe scenă biletul cumpărat, cu clipul făcut dinainte', async () => {
    await stage.goto('/magazin')
    await jump('arata-bilet')
    await expect(stage).toHaveURL(new RegExp(`/bilet/${barcode}$`), { timeout: FOLLOW_MS })
    await expect(phone.getByTestId('remote-facts-purchase')).toHaveText(`Ultimul bilet cumpărat: ${NAME}, cu artistul Andru.`, { timeout: TOLD_MS })
    await expect(phone.getByTestId('remote-facts-clip')).toHaveText('Clipul lui: Gata.')
    await expect(phone.getByTestId('remote-facts-clip-premade')).toHaveText(tt('ro', 'pz.facts.clip.premade'))
    await expect(stage.getByTestId('ticket-mesaj').getByTestId('mesaj-clip')).toHaveAttribute('data-status', 'ready', { timeout: TOLD_MS })
  })

  test('alt prenume: drumul de azi, un clip nou generat pentru numele lui; clipul făcut dinainte nu se dă a doua oară', async () => {
    const before = await usage()
    await toCart()
    await stage.locator('#first_name').fill('Radu')
    await stage.getByRole('textbox', { name: tt('ro', 'cf.co.email') }).fill('radu.demo@example.test')
    await stage.getByTestId('buy-artist-andru').getByRole('radio').check()
    await stage.getByRole('button', { name: tt('ro', 'cf.co.continue') }).click()
    await stage.getByRole('button', { name: tt('ro', 'cf.pay.btn') }).click()
    await stage.getByRole('link', { name: tt('ro', 'cf.or.myTicket') }).first().click()
    await expect(stage).toHaveURL(/\/bilet\/[A-Z0-9]+$/)
    expect(stage.url()).not.toContain(barcode)
    const message = stage.getByTestId('ticket-mesaj')
    await expect(message.getByTestId('ticket-mesaj-prepared')).toHaveCount(0)
    await expect(message.getByTestId('mesaj-clip')).toHaveAttribute('data-status', 'ready', { timeout: 40_000 })
    expect(await usage()).not.toBe(before)

    const noise = /preloaded|clip\.e2e\.invalid|ERR_FAILED/i
    for (const [who, p] of Object.entries(problems)) {
      expect(p.console.filter((m) => !noise.test(m)), who).toEqual([])
      expect(p.requests.filter((m) => !noise.test(m)), who).toEqual([])
    }
  })
})
