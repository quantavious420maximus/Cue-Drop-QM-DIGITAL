import { expect, test, type BrowserContext, type Page } from './base'
import { FAKE_MIC_SCRIPT } from './fake-mic'
import { roleContext, watch, type Problems } from './helpers'
import { tt } from './t'

/**
 * Steps 12, 13 and 17 of the pitch, walked from the phone with a clip really asked for and finished. It runs on the second server of `npm run e2e` (the one
 * with the stand-in for HeyGen inside its process, see e2e/fake-heygen.mjs and e2e/run.mjs): no real key, no call leaves the machine, and the stand-in's
 * clips lead nowhere, so nothing can play. Four browsers: the owner's phone on /telecomanda, the owner's laptop marked as the stage screen, the artist with a
 * microphone that makes no sound, and a juror who buys a ticket as a client.
 */
const OWNER = { storageState: 'e2e-results/owner.json', baseURL: process.env.E2E_BASE_URL, locale: 'ro-RO' }
const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true } as const
const FOLLOW_MS = 5_000
/** A notification is asked for every 2 seconds; the clip's own status every few seconds more. */
const TOLD_MS = 12_000
const noClip = async (context: BrowserContext): Promise<void> => {
  await context.route('https://clip.e2e.invalid/**', (route) => route.abort())
}

test.describe('35. Telecomanda: mesajul artistului, de la voce la biletul juratului', () => {
  test.describe.configure({ mode: 'serial' })
  let phoneCtx: BrowserContext
  let stageCtx: BrowserContext
  let artistCtx: BrowserContext
  let phone: Page
  let stage: Page
  let artist: Page
  let problems: { phone: Problems; stage: Problems; artist: Problems }

  const step = (id: string) => expect(phone.getByTestId('remote')).toHaveAttribute('data-step', id)
  const followed = () => expect(phone.getByTestId('remote-status')).toHaveAttribute('data-state', 'followed', { timeout: FOLLOW_MS })
  const told = (title: string | RegExp) => stage.getByTestId('live-toast').filter({ hasText: title })

  test.beforeAll(async ({ browser }) => {
    phoneCtx = await browser.newContext({ ...OWNER, ...PHONE })
    stageCtx = await browser.newContext({ ...OWNER, viewport: { width: 1440, height: 900 } })
    artistCtx = await roleContext(browser, { role: 'artist', sub: 'andru' }, PHONE)
    await artistCtx.addInitScript(FAKE_MIC_SCRIPT)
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

  test('pasul 12: artistul dă acordul, trimite poza și vocea și generează proba; scena arată pagina lui, ținută singură la zi', async () => {
    await stage.goto('/prezentare/ecran')
    await stage.getByRole('button', { name: 'Acest ecran urmează telecomanda' }).click()
    await expect(stage.getByTestId('stage-chip')).toBeVisible()
    await phone.goto('/telecomanda')
    await phone.getByTestId('remote-jump-pagina').click()
    await step('pagina')
    await expect(stage).toHaveURL(/\/artist\/andru$/, { timeout: FOLLOW_MS })
    await followed()

    await artist.goto('/artist/andru')
    const card = artist.getByTestId('mesaj-card')
    await expect(card.getByTestId('mesaj-not-connected')).toHaveCount(0)
    // the spec before this one (the bridge's) leaves the artist approved: the artist starts over, with a consent of this run
    if ((await card.getByTestId('mesaj-consent-given').count()) > 0) {
      await card.getByTestId('mesaj-withdraw').click()
      await artist.getByRole('button', { name: tt('ro', 'ma.consent.withdraw.yes') }).click()
      await expect(card.getByTestId('mesaj-consent-box')).toBeVisible()
    }
    await expect(phone.getByTestId('remote-facts-state')).toHaveText('Mesajul artistului Andru: Fără acord.', { timeout: TOLD_MS })

    // the consent: pressed by the artist, on the artist's page
    await card.getByTestId('mesaj-consent-box').check()
    await card.getByTestId('mesaj-consent-give').click()
    await expect(card.getByTestId('mesaj-consent-given')).toBeVisible()
    // the portrait, through the route the page itself uses
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4])
    const sent = await artistCtx.request.post('/api/mesaj-artist/portret?act=andru', { headers: { 'Content-Type': 'image/jpeg' }, data: jpeg })
    expect([sent.status(), await sent.json()]).toEqual([200, { ok: true }])
    // the voice: recorded, listened to, sent
    const recorder = card.getByTestId('mesaj-voice-recorder')
    await recorder.getByRole('button', { name: 'Înregistrează vocea' }).click()
    await expect(recorder.getByTestId('mesaj-voice-live')).toContainText(/Se înregistrează: [1-9] s din 10/, { timeout: 15_000 })
    await recorder.getByRole('button', { name: 'Oprește înregistrarea' }).click()
    await expect(recorder.getByTestId('mesaj-voice-take-audio')).toHaveAttribute('src', /^blob:/)
    await recorder.getByRole('button', { name: 'Trimite organizatorului' }).click()
    await expect(recorder.getByTestId('mesaj-voice-sent')).toBeVisible({ timeout: 15_000 })

    // the stage shows the same page as the owner, and nobody reloads it: what the artist did on another device arrives by itself
    const onStage = stage.getByTestId('mesaj-card')
    await expect(onStage.getByTestId('mesaj-voice-sent')).toContainText('Mostra de voce a fost trimisă organizatorului pe', { timeout: TOLD_MS })
    await expect(onStage.getByTestId('mesaj-state')).toHaveText(tt('ro', 'ma.state.no_sample'), { timeout: TOLD_MS })
    await expect(onStage.getByTestId('mesaj-voice-demo-note')).toHaveText('Pentru demo folosim vocea pregătită dinainte, cu acordul artistului. Înregistrarea de acum rămâne ca mostră.')
    await expect(phone.getByTestId('remote-facts-material')).toHaveText('Portretul a sosit. Mostra de voce a sosit. Proba nu e gata încă.', { timeout: TOLD_MS })

    // the sample: asked of the (stand-in) video service by the artist; its status on every screen is the one the service gave
    await expect(card.getByTestId('mesaj-state')).toHaveText(tt('ro', 'ma.state.no_sample'), { timeout: TOLD_MS })
    await card.getByTestId('mesaj-sample-start').click()
    await expect(card.getByTestId('mesaj-state')).toHaveText(tt('ro', 'ma.state.awaiting_approval'), { timeout: 30_000 })
    await expect(told('Proba ta e gata')).toHaveCount(1, { timeout: 30_000 })
    await expect(onStage.getByTestId('mesaj-state')).toHaveText(tt('ro', 'ma.state.awaiting_approval'), { timeout: TOLD_MS })
    await expect(phone.getByTestId('remote-facts-material')).toContainText('Proba e gata.', { timeout: TOLD_MS })
    await expect(phone.getByTestId('remote-facts-state')).toHaveText('Mesajul artistului Andru: Așteaptă aprobarea organizatorului.')
  })

  test('pasul 13: organizatorul vede ce a sosit; „Aprobă proba” și cele trei destinații, de pe telefon, se văd pe scenă', async () => {
    await phone.getByTestId('remote-jump-aprobarea').click()
    await step('aprobarea')
    await expect(stage).toHaveURL(/\/consola\/mesaj-artist$/, { timeout: FOLLOW_MS })
    await followed()
    const andru = stage.getByTestId('mesaj-artist-andru')
    await expect(andru.getByTestId('mesaj-state')).toHaveText(tt('ro', 'ma.state.awaiting_approval'))
    await expect(andru.getByTestId('mesaj-material-notice')).toHaveText('Artistul Andru a trimis materialele.')
    await expect(andru.getByTestId('mesaj-material')).toHaveAttribute('data-portrait', 'yes')
    await expect(andru.getByTestId('mesaj-material')).toHaveAttribute('data-voice', 'yes')
    await expect(andru.getByTestId('mesaj-destinations')).toHaveCount(0)
    await expect(stage.getByTestId('mesaj-teams-none')).toBeVisible()

    // before the approval the phone offers the approval and nothing else
    const approve = phone.getByTestId('pitch-action-aproba')
    await expect(approve).toBeEnabled({ timeout: TOLD_MS })
    for (const id of ['dest-multumire', 'dest-continut', 'dest-promovare']) await expect(phone.getByTestId(`pitch-action-${id}`), id).toBeDisabled()
    await approve.click()
    await expect(phone.getByTestId('remote-note')).toHaveText('Proba e aprobată. Merge la mesajele de mulțumire pentru cumpărători.')
    await expect(told('Mesajul artistului Andru a fost aprobat')).toHaveCount(1, { timeout: TOLD_MS })
    await expect(andru.getByTestId('mesaj-state')).toHaveText(tt('ro', 'ma.state.approved'), { timeout: TOLD_MS })
    // „Aprobă” alone is what it always was: the thank-you messages, and nothing for the other teams
    const choice = andru.getByTestId('mesaj-destinations')
    await expect(choice).toHaveAttribute('data-value', 'thanks')
    await expect(choice.getByTestId('mesaj-dest-thanks')).toBeChecked()
    await expect(choice.getByTestId('mesaj-dest-content')).not.toBeChecked()
    await expect(approve).toBeDisabled()
    await expect(approve).toHaveAttribute('data-on', 'true')
    await expect(phone.getByTestId('pitch-action-dest-multumire')).toHaveAttribute('aria-pressed', 'true')

    // the content team, then promotion: ticked on the phone, listed on the stage with the label that nothing is published
    await phone.getByTestId('pitch-action-dest-continut').click()
    await expect(phone.getByTestId('remote-note')).toHaveText('Echipa de conținut: bifat.')
    await expect(phone.getByTestId('pitch-action-dest-continut')).toHaveAttribute('aria-pressed', 'true')
    await expect(choice.getByTestId('mesaj-dest-content')).toBeChecked({ timeout: TOLD_MS })
    const content = stage.getByTestId('mesaj-team-content')
    await expect(content).toContainText('Echipa de conținut: proba aprobată a artistului Andru')
    await expect(content).toContainText('Nu se publică nicăieri')
    await phone.getByTestId('pitch-action-dest-promovare').click()
    await expect(phone.getByTestId('remote-note')).toHaveText('Promovare: bifat.')
    await expect(stage.getByTestId('mesaj-team-promo')).toContainText('Nu se publică nicăieri', { timeout: TOLD_MS })
    await expect(choice).toHaveAttribute('data-value', 'thanks,content,promo')
    await stage.screenshot({ path: 'e2e-results/35-destinatii-scena.png', fullPage: true })
    await phone.screenshot({ path: 'e2e-results/35-destinatii-telefon.png', fullPage: true })
    // a choice that can be taken back the same way
    await phone.getByTestId('pitch-action-dest-promovare').click()
    await expect(phone.getByTestId('remote-note')).toHaveText('Promovare: debifat.')
    await expect(stage.getByTestId('mesaj-team-promo')).toHaveCount(0, { timeout: TOLD_MS })
    await expect(phone.getByTestId('pitch-action-dest-promovare')).toHaveAttribute('aria-pressed', 'false')
    // and from the laptop too: the organiser's own boxes
    // (the box is saved first and shows the saved state, so it is pressed, not „checked”)
    await choice.getByTestId('mesaj-dest-promo').click()
    await expect(choice.getByTestId('mesaj-dest-promo')).toBeChecked({ timeout: TOLD_MS })
    await expect(stage.getByTestId('mesaj-team-promo')).toBeVisible({ timeout: TOLD_MS })
    await expect(phone.getByTestId('pitch-action-dest-promovare')).toHaveAttribute('aria-pressed', 'true', { timeout: TOLD_MS })
  })

  test('pasul 17: juratul cumpără un bilet; clipul lui se generează, organizatorul află, iar biletul cu clipul ajunge pe scenă', async ({ browser }) => {
    await phone.getByTestId('remote-jump-biletul').click()
    await step('biletul')
    await expect(stage).toHaveURL(/\/consola\/mesaj-artist$/, { timeout: FOLLOW_MS })
    await followed()
    await expect(phone.getByTestId('remote-facts-purchase')).toHaveText('Niciun bilet cumpărat încă în prezentarea asta.', { timeout: TOLD_MS })
    await expect(phone.getByTestId('pitch-action-bilet')).toBeDisabled()

    const juror = await roleContext(browser, { role: 'client', sub: '-' }, PHONE)
    await noClip(juror)
    const ticket = await juror.newPage()
    await ticket.goto('/demo/client')
    await ticket.getByTestId('buy-artist-andru').getByRole('radio').check()
    // the organiser is told of the purchase and, when the video service has finished, of the clip: both by themselves
    const sold = expect(told('Bilet nou vândut')).toHaveCount(1, { timeout: TOLD_MS })
    const clipTold = expect(told('Clipul unui cumpărător e gata')).toHaveCount(1, { timeout: 40_000 })
    await ticket.getByRole('button', { name: tt('ro', 'dc.buy') }).click()
    await expect(ticket).toHaveURL(/\/bilet\/[A-Z0-9]+$/)
    const barcode = ticket.url().split('/').pop() ?? ''
    await sold
    const message = ticket.getByTestId('ticket-mesaj')
    await expect(message.getByTestId('mesaj-clip')).toHaveAttribute('data-status', 'ready', { timeout: 40_000 })
    await expect(message.getByTestId('mesaj-ai-label')).toHaveText(tt('ro', 'ma.ai.label'))
    await clipTold
    await expect(told('Clipul unui cumpărător e gata')).toContainText('Mesajul de la Andru a ajuns pe biletul lui.')

    // the phone: who bought (the first name only) and the clip's real status
    const purchase = phone.getByTestId('remote-facts-purchase')
    await expect(purchase).toHaveText(/^Ultimul bilet cumpărat: \p{L}+, cu artistul Andru\.$/u, { timeout: TOLD_MS })
    await expect(phone.getByTestId('remote-facts')).toHaveAttribute('data-purchase', barcode)
    await expect(phone.getByTestId('remote-facts-clip')).toHaveText('Clipul lui: Gata.', { timeout: TOLD_MS })
    // and the ticket goes on the stage, with the clip
    await phone.getByTestId('pitch-action-bilet').click()
    await expect(phone.getByTestId('remote-note')).toHaveText(/^Biletul cumpărat de \p{L}+ e pe ecran\.$/u)
    await expect(stage).toHaveURL(new RegExp(`/bilet/${barcode}$`), { timeout: FOLLOW_MS })
    const onStage = stage.getByTestId('ticket-mesaj')
    await expect(onStage.getByTestId('mesaj-clip')).toHaveAttribute('data-status', 'ready', { timeout: 40_000 })
    await expect(onStage.getByTestId('mesaj-ai-label')).toHaveText(tt('ro', 'ma.ai.label'))
    await expect(stage.locator('[data-demo-banner]')).toBeVisible()
    await stage.screenshot({ path: 'e2e-results/35-bilet-scena.png' })
    await juror.close()

    // nothing the four browsers did asked for a page that failed, and nothing was logged as an error (the stand-in's clip address is stopped on purpose)
    const noise = /preloaded|clip\.e2e\.invalid|ERR_FAILED/i
    for (const [who, p] of Object.entries(problems)) {
      expect(p.console.filter((m) => !noise.test(m)), who).toEqual([])
      expect(p.requests.filter((m) => !noise.test(m)), who).toEqual([])
    }
  })
})
