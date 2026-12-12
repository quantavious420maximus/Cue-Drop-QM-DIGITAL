import { expect, test, type BrowserContext, type Page } from './base'
import { PITCH_STEPS } from '../src/domain/prezentare/steps'
import { FAKE_MIC_SCRIPT } from './fake-mic'
import { clientSub, freshContext, roleContext, watch, type Problems } from './helpers'

/**
 * The pitch remote, with two browsers of the owner: A is the phone (390 x 844) on /telecomanda, B is the laptop on stage (1440 x 900), marked as the stage
 * screen on /prezentare/ecran. What is pressed on A must show on B. A third browser of the owner, not marked, must stay where it is and ask nothing.
 */
const OWNER = { storageState: 'e2e-results/owner.json', baseURL: process.env.E2E_BASE_URL, locale: 'ro-RO' }
const GATE_SENTENCE = 'QM, send three more people from the gates to help at the northwest gate.'
const FOLLOW_MS = 5_000
/**
 * While the stage shows the 3D map, headless Chrome draws it in software and the page is blocked for seconds at a time (see the note on the `repetitie` project in
 * playwright.config.ts): the stage's once-a-second question waits behind the drawing, and the room itself takes a few seconds to arrive. A laptop with a
 * graphics chip does not have this wait. Everything that is not the map is held to five seconds.
 */
const FOLLOW_ON_MAP_MS = 45_000

test.describe('34. Telecomanda: telefonul conduce, laptopul de pe scenă urmează', () => {
  test.describe.configure({ mode: 'serial' })
  let phoneCtx: BrowserContext
  let stageCtx: BrowserContext
  let otherCtx: BrowserContext
  let phone: Page
  let stage: Page
  let other: Page
  let problems: { phone: Problems; stage: Problems }
  /** Every request the unmarked browser made to the pitch route (there must be none). */
  const otherAsked: string[] = []
  /** What the stage screen asked QM. */
  const asked: string[] = []
  /** How long the server took to answer each sentence the stage asked QM, in ms (request sent to response ended; the drawing of the map is not in it). */
  const answeredIn: { text: string; ms: number }[] = []

  /** How many sentences QM had been asked when the hard evening began. */
  let saidBefore = 0
  /** What Event Control holds now, read the way the room's own poll reads it. */
  const evening = async () => {
    const res = await stageCtx.request.post('/api/graphql', { data: { query: 'query { scena_control }' } })
    const v = ((await res.json()) as { data: { scena_control: { clock: string; totals: { inside: number }; gates: { id: string; queue: number }[]; stock: { id: string; stock: number }[]; issues: { key: string; kind: string }[]; placements: unknown[]; evening: { incident: { work_point_id: string } | null } | null } } }).data.scena_control
    return {
      on: v.evening !== null,
      clock: v.clock,
      inside: v.totals.inside,
      queue: v.gates.find((g) => g.id === 'poarta-1')?.queue ?? -1,
      stock: Math.round((v.stock.find((b) => b.id === 'bar-6')?.stock ?? 0) * 100),
      issues: v.issues.filter((i) => !i.kind.startsWith('factura') && !i.kind.startsWith('buget')).map((i) => i.key).sort(),
      walking: v.placements.length,
      incident: v.evening?.incident?.work_point_id ?? null,
    }
  }
  const step = (id: string) => expect(phone.getByTestId('remote')).toHaveAttribute('data-step', id)
  const followed = (timeout = FOLLOW_MS) => expect(phone.getByTestId('remote-status')).toHaveAttribute('data-state', 'followed', { timeout })

  test.beforeAll(async ({ browser }) => {
    phoneCtx = await browser.newContext({ ...OWNER, viewport: { width: 390, height: 844 }, hasTouch: true })
    stageCtx = await browser.newContext({ ...OWNER, viewport: { width: 1440, height: 900 } })
    otherCtx = await browser.newContext({ ...OWNER, viewport: { width: 1280, height: 720 } })
    phone = await phoneCtx.newPage()
    stage = await stageCtx.newPage()
    other = await otherCtx.newPage()
    problems = { phone: watch(phone), stage: watch(stage) }
    other.on('request', (r) => {
      if (r.url().includes('/api/prezentare')) otherAsked.push(r.url())
    })
    stage.on('request', (r) => {
      if (r.method() === 'POST' && r.url().endsWith('/api/qm/ask')) asked.push((JSON.parse(r.postData() ?? '{}') as { text?: string }).text ?? '')
    })
    stage.on('requestfinished', (r) => {
      if (r.method() !== 'POST' || !r.url().endsWith('/api/qm/ask')) return
      const t = r.timing()
      answeredIn.push({ text: (JSON.parse(r.postData() ?? '{}') as { text?: string }).text ?? '', ms: Math.round(t.responseEnd - t.requestStart) })
    })
  })

  test.afterAll(async () => {
    // leave the pitch „not started” for whatever runs after
    if (phone && (await phone.getByTestId('remote-stop').isEnabled().catch(() => false))) await phone.getByTestId('remote-stop').click()
    await Promise.all([phoneCtx?.close(), stageCtx?.close(), otherCtx?.close()])
  })

  test('cine nu e proprietarul nu deschide telecomanda și nu citește starea', async ({ browser }) => {
    const nobody = await freshContext(browser)
    expect((await nobody.request.get('/api/prezentare')).status()).toBe(401)
    expect((await nobody.request.post('/api/prezentare', { data: { ack: 1, epoch: '' } })).status()).toBe(401)
    const page = await nobody.newPage()
    await page.goto('/telecomanda')
    await expect(page).toHaveURL(/\/parola\?inapoi=%2Ftelecomanda$/)
    await expect(page.getByTestId('remote')).toHaveCount(0)
    await nobody.close()

    // an organiser's code is shown on a projector: it must not move the stage either
    for (const claim of [{ role: 'organizator', sub: '-' }, { role: 'client', sub: clientSub('telecomanda@example.test') }] as const) {
      const ctx = await roleContext(browser, claim)
      for (const path of ['/telecomanda', '/prezentare/ecran', '/prezentare/s/seara']) expect((await ctx.request.get(path, { maxRedirects: 0 })).status(), `${claim.role} ${path}`).toBe(403)
      expect((await ctx.request.get('/api/prezentare')).status(), claim.role).toBe(401)
      expect((await ctx.request.post('/api/prezentare', { data: { ack: 1, epoch: '' } })).status(), claim.role).toBe(401)
      await ctx.close()
    }
  })

  test('laptopul devine ecran de scenă; „Înainte” pe telefon îl duce la primul slide în cel mult 5 secunde', async () => {
    await other.goto('/start')
    await expect(other.getByTestId('start-remote')).toHaveAttribute('href', '/telecomanda')
    await expect(other.getByTestId('start-stage')).toHaveAttribute('href', '/prezentare/ecran')

    await phone.goto('/telecomanda')
    await expect(phone.getByTestId('remote-step-title')).toHaveText('Prezentarea nu a început')
    await expect(phone.getByTestId('remote-status')).toHaveAttribute('data-state', 'idle')
    // nobody follows yet: the phone says where to go on the laptop
    await expect(phone.getByTestId('remote-hint')).toContainText('/prezentare/ecran')

    await stage.goto('/prezentare/ecran')
    await expect(stage.getByTestId('stage-chip')).toHaveCount(0)
    await stage.getByRole('button', { name: 'Acest ecran urmează telecomanda' }).click()
    await expect(stage.getByTestId('stage-chip')).toHaveText(/Ecran de scenă · urmează telecomanda/)
    await expect(stage.getByTestId('stage-setup')).toHaveAttribute('data-on', 'true')
    // nothing was pressed yet: the stage stays on its page
    await stage.waitForTimeout(1500)
    await expect(stage).toHaveURL(/\/prezentare\/ecran$/)

    await phone.getByRole('button', { name: 'Înainte', exact: true }).click()
    await expect(stage).toHaveURL(/\/prezentare\/s\/seara$/, { timeout: FOLLOW_MS })
    await step('seara')
    await expect(phone.getByTestId('remote-step-count')).toHaveText('Pasul 1 din 20')
    await followed()
    await expect(phone.getByTestId('remote-status')).toHaveText('Ecranul a urmat')
    await expect(phone.getByTestId('remote-hint')).toHaveCount(0)
    // what the presenter says, in the phone's card
    await expect(phone.getByTestId('remote-step')).toContainText('Azi, organizatorul află de ele prin stație, cu minute întârziere.')

    // the slide: the whole screen, no site header, the demo banner still there, the chip small in its corner, the three lines in the script's words
    const slide = stage.getByTestId('pitch-slide')
    await expect(slide).toHaveAttribute('data-slide', 'seara')
    await expect(slide).toContainText('21:45, joi')
    for (const line of ['O coadă de 2000 de oameni la o poartă', 'Un bar aproape gol', 'Un scandal în mulțime']) await expect(slide.getByText(line)).toBeVisible()
    await expect(stage.locator('.ds-sitehead')).toHaveCount(0)
    await expect(stage.locator('[data-demo-banner]')).toBeVisible()
    await expect(stage.getByTestId('stage-chip')).toBeVisible()
    const box = await slide.boundingBox()
    expect(box?.width).toBe(1440)
    expect(box?.height ?? 0).toBeGreaterThan(820)
  })

  test('saltul la pasul 4 duce scena la Event Control; seara grea se pornește de acolo', async () => {
    await phone.getByTestId('remote-jump-intrarea').click()
    await expect(stage).toHaveURL(/\/control\?ecran=complet$/, { timeout: FOLLOW_ON_MAP_MS })
    await step('intrarea')
    await expect(phone.getByTestId('remote-step-count')).toHaveText('Pasul 4 din 20')
    await followed(FOLLOW_ON_MAP_MS)
    // wave 2 built the prepared evening: its two buttons are real ones (what is still to come is checked at step 17, below)
    await expect(phone.getByTestId('pitch-action-seara-pregatita')).toBeEnabled()
    await expect(phone.getByTestId('pitch-action-seara-pregatita')).toHaveAttribute('data-kind', 'scenario')
    await expect(phone.getByTestId('pitch-action-opreste-seara')).toHaveAttribute('data-kind', 'scenario-stop')
    await expect(stage.getByTestId('control-map')).toBeVisible({ timeout: 90_000 })
    await expect(stage.getByTestId('stage-chip')).toBeVisible()
  })

  test('o propoziție pregătită, apăsată pe telefon, apare trimisă în fereastra lui QM de pe scenă, o singură dată', async () => {
    await phone.getByTestId('remote-jump-poarta').click()
    await step('poarta')
    await followed(FOLLOW_ON_MAP_MS)
    await expect(stage).toHaveURL(/\/control\?ecran=complet$/)
    await expect(stage.getByTestId('qm-panel')).toHaveCount(0)
    const button = phone.getByTestId('pitch-action-trimite')
    await expect(button).toContainText(GATE_SENTENCE)
    await button.click()
    await expect(phone.getByTestId('remote-note')).toHaveText('Trimis către QM.')
    // on the laptop: QM's window opens by itself, the sentence is there as asked, and QM answers it
    const panel = stage.getByTestId('qm-panel')
    await expect(panel).toBeVisible({ timeout: FOLLOW_ON_MAP_MS })
    await expect(panel.locator('.qm-said')).toHaveText(GATE_SENTENCE)
    await expect.poll(async () => (await stage.getByTestId('qm-answer').textContent().catch(() => '')) ?? '', { timeout: 60_000 }).not.toBe('')
    expect(asked).toEqual([GATE_SENTENCE])
    await followed(FOLLOW_ON_MAP_MS)

    // a free sentence from the field goes the same way
    await phone.getByTestId('remote-qm-input').fill('What problems do we have?')
    await phone.getByTestId('remote-qm-send').click()
    await expect(panel.locator('.qm-said')).toHaveText('What problems do we have?', { timeout: FOLLOW_ON_MAP_MS })
    await expect.poll(() => asked.length, { timeout: FOLLOW_ON_MAP_MS }).toBe(2)

    // a reload of the stage screen does not ask QM again: it remembers what it already submitted
    await stage.reload()
    await expect(stage.getByTestId('control-map')).toBeVisible({ timeout: 90_000 })
    await expect(stage.getByTestId('stage-chip')).toBeVisible()
    await stage.waitForTimeout(3000)
    expect(asked).toEqual([GATE_SENTENCE, 'What problems do we have?'])
    // the stage stays on Event Control in full screen; QM may point at the place it acted on (`loc`), which depends on who was free when the suite got here
    await expect(stage).toHaveURL(/\/control\?ecran=complet(&loc=[^&]+)?$/)
  })

  test('versiunea scurtă sare peste pasul 3; cea întreagă îl arată', async () => {
    await phone.getByTestId('remote-jump-fraza').click()
    await expect(stage).toHaveURL(/\/prezentare\/s\/fraza$/, { timeout: FOLLOW_ON_MAP_MS })
    await expect(stage.getByTestId('pitch-product')).toHaveText('Orbit Nibiru')
    await expect(stage.getByTestId('pitch-slide')).toContainText('Platforma voastră vinde biletul.')

    await phone.getByRole('radio', { name: 'Scurtă' }).click()
    await expect(phone.getByRole('radio', { name: 'Scurtă' })).toHaveAttribute('aria-checked', 'true')
    await expect(phone.getByTestId('remote-jump-cinci')).toHaveAttribute('data-dim', 'true')
    await followed()
    await phone.getByTestId('remote-next').click()
    await step('intrarea')
    await expect(stage).toHaveURL(/\/control\?ecran=complet$/, { timeout: FOLLOW_ON_MAP_MS })
    await phone.getByTestId('remote-back').click()
    await step('fraza')
    await expect(stage).toHaveURL(/\/prezentare\/s\/fraza$/, { timeout: FOLLOW_ON_MAP_MS })

    await phone.getByRole('radio', { name: 'Întreagă' }).click()
    await expect(phone.getByRole('radio', { name: 'Întreagă' })).toHaveAttribute('aria-checked', 'true')
    await followed()
    await phone.getByTestId('remote-next').click()
    await step('cinci')
    await expect(stage).toHaveURL(/\/prezentare\/s\/cinci$/, { timeout: FOLLOW_MS })
    for (const word of ['Control', 'Organizare', 'Artiști', 'Fani', 'Integrare']) await expect(stage.getByTestId('pitch-slide').getByText(word, { exact: true })).toBeVisible()
  })

  test('celelalte slide-uri și paginile care există azi se deschid la salt; ultimul slide are cererea dintr-o cheie de dicționar', async () => {
    const places: [string, RegExp][] = [
      ['stratul', /\/prezentare\/s\/stratul$/],
      ['legatura', /\/consola\/integrare$/],
      ['pagina', /\/artist\/andru$/],
      ['aprobarea', /\/consola\/mesaj-artist$/],
      ['roata', /\/prezentare\/s\/roata$/],
      ['clipul', /\/campanii\/campaign%3Abeach-please-2027-clipuri$/],
      ['codurile', /\/qr$/],
      ['cererea', /\/prezentare\/s\/cererea$/],
    ]
    for (const [id, url] of places) {
      await phone.getByTestId(`remote-jump-${id}`).click()
      await expect(stage, id).toHaveURL(url, { timeout: FOLLOW_MS })
      await followed()
      await expect(stage.getByText(/^(404|Pagina nu există)/), id).toHaveCount(0)
    }
    await expect(stage.getByTestId('pitch-ask')).toContainText('Cererea')
    await expect(stage.getByTestId('pitch-ask')).toContainText('De completat înainte de prezentare.')
    await expect(phone.getByTestId('remote-step-count')).toHaveText(`Pasul ${PITCH_STEPS.length} din ${PITCH_STEPS.length}`)
    // at the last step „Înainte” says so and moves nothing
    await phone.getByTestId('remote-next').click()
    await expect(phone.getByTestId('remote-note')).toHaveText('Ești la ultimul pas.')
    await step('cererea')
    // an `open` action: the stage opens another page without leaving the step
    await phone.getByTestId('remote-jump-biletul').click()
    await expect(stage).toHaveURL(/\/consola\/mesaj-artist$/, { timeout: FOLLOW_MS })
    await phone.getByTestId('pitch-action-coduri').click()
    await expect(stage).toHaveURL(/\/qr$/, { timeout: FOLLOW_MS })
    await step('biletul')
    // wave 3 built the last three: nothing is „urmează” any more. The ticket button is a real one, and it is not offered while nobody bought a ticket in this pitch
    await expect(phone.locator('[data-kind="pending"]')).toHaveCount(0)
    const ticket = phone.getByTestId('pitch-action-bilet')
    await expect(ticket).toHaveAttribute('data-kind', 'ticket')
    await expect(phone.getByTestId('remote-facts-purchase')).toHaveText('Niciun bilet cumpărat încă în prezentarea asta.')
    await expect(ticket).toBeDisabled()
  })

  test('de la apăsare la slide-ul următor: sub două secunde pe serverul local', async () => {
    // measured here against the local server and the store in memory; the online site adds the two saves and the two reads of the store row (see the wave's report)
    const moves: [string, RegExp][] = [['seara', /\/prezentare\/s\/seara$/], ['fraza', /\/prezentare\/s\/fraza$/], ['cinci', /\/prezentare\/s\/cinci$/], ['fraza', /\/prezentare\/s\/fraza$/]]
    const took: number[] = []
    for (const [id, url] of moves) {
      await followed()
      const pressed = Date.now()
      await phone.getByTestId(`remote-jump-${id}`).click()
      await stage.waitForURL(url, { timeout: FOLLOW_MS })
      took.push(Date.now() - pressed)
    }
    console.log(`telecomanda: de la apăsare la pagina nouă pe scenă, în ms (local): ${took.join(', ')}`)
    // the first move goes from a page to a slide; the next ones are slide to slide, with the page fetched ahead
    for (const ms of took.slice(1)) expect(ms).toBeLessThan(2000)
  })

  test('seara grea: pornită de pe telefon, scena arată eticheta de simulare și cele trei probleme', async () => {
    await phone.getByTestId('remote-jump-intrarea').click()
    await step('intrarea')
    await expect(stage).toHaveURL(/\/control\?ecran=complet$/, { timeout: FOLLOW_ON_MAP_MS })
    await expect(stage.getByTestId('control-map')).toBeVisible({ timeout: 90_000 })
    await expect(stage.getByTestId('evening-label')).toHaveCount(0)
    saidBefore = asked.length

    await phone.getByTestId('pitch-action-seara-pregatita').click()
    await expect(phone.getByTestId('remote-note')).toHaveText('Seara grea e pe ecran: joi, 21:45, trei probleme. Totul e simulat.')
    // one short notice says what is ready, and it starts under the header of the room: the title and the buttons of Event Control stay free
    const notices = stage.getByTestId('live-toast')
    await expect(notices.filter({ hasText: 'Seara grea e pregătită' })).toHaveCount(1, { timeout: FOLLOW_ON_MAP_MS })
    expect(await notices.filter({ hasText: 'Scenariu' }).count()).toBe(1)
    await expect(notices.filter({ hasText: /A pornit, automat|Scenariul s-a terminat/ })).toHaveCount(0)
    // where the notices start, read from the page itself (a notice leaves after a few seconds; its place does not)
    const place = await stage.evaluate(() => ({ head: document.querySelector('[data-testid="room-head"]')?.getBoundingClientRect().bottom ?? -1, top: document.querySelector('[data-testid="live-toasts"]')?.getBoundingClientRect().top ?? -1 }))
    expect(place.head).toBeGreaterThan(0)
    expect(place.top).toBeGreaterThanOrEqual(place.head)
    await expect(stage.getByTestId('evening-label')).toHaveText('Simulare: seara grea', { timeout: FOLLOW_ON_MAP_MS })
    await expect(stage.getByTestId('sim-clock')).toContainText(/21:4\d/, { timeout: FOLLOW_ON_MAP_MS })
    const v = await evening()
    expect(v.clock).toMatch(/^21:4\d$/)
    expect(v.issues).toEqual(expect.arrayContaining(['coada_poarta:poarta-1', 'stoc_scazut:bar-6', 'raport_incident:sector-1']))
    expect(v.queue).toBe(2000)
    expect(v.stock).toBe(14)
    // the fullest evening the model has: its busiest day brings 82 000 people in
    expect(v.inside).toBeGreaterThan(75_000)
    expect(v.incident).toBe('sector-1')
    await stage.screenshot({ path: 'e2e-results/34-seara-grea-scena.png' })
    await phone.screenshot({ path: 'e2e-results/34-seara-grea-telefon.png', fullPage: true })
    console.log(`seara grea pe ecran: ${v.inside} în incintă, coadă ${v.queue} la poarta de nord-vest, stoc ${v.stock}% la barul 6, ${v.issues.length} probleme operaționale`)

    // pressed again it starts over, and the screen is the same
    await phone.getByTestId('pitch-action-seara-pregatita').click()
    await expect(phone.getByTestId('remote-note')).toHaveText('Seara grea e pe ecran: joi, 21:45, trei probleme. Totul e simulat.')
    const again = await evening()
    // the evening's own three problems, its queue, stock, incident and clock are the same; the day's model keeps running at ten times the speed between
    // the two reads, so a problem of its own (a sanitary block filling, say) may come or go and is not part of what the evening sets
    // the clock also runs between the two reads, so it is checked to be the evening's hour (21:4x), not the same minute
    const own = (x: typeof v) => ({ ...x, inside: 0, clock: '', issues: x.issues.filter((i) => ['coada_poarta:poarta-1', 'stoc_scazut:bar-6', 'raport_incident:sector-1'].includes(i)).sort() })
    expect(again.clock).toMatch(/^21:4\d$/)
    expect(own(again)).toEqual(own(v))
  })

  test('seara grea: propoziția despre poartă, de pe telefon, trimite trei oameni cu nume, fără „Confirm?”', async () => {
    await phone.getByTestId('remote-jump-poarta').click()
    await step('poarta')
    await followed(FOLLOW_ON_MAP_MS)
    await phone.getByTestId('pitch-action-trimite').click()
    const answer = stage.getByTestId('qm-answer')
    await expect(answer).toContainText('were notified and accepted, a simulated answer', { timeout: 90_000 })
    await expect(answer).toContainText('from the other gates at Intrarea de nord-vest')
    await expect(answer).not.toContainText('Confirm?')
    await expect(stage.getByTestId('qm-panel').getByRole('button', { name: 'Da, confirm' })).toHaveCount(0)
    // the three, by name, leave for the gate: on the map's list of people on the way, and in the answer
    const rows = stage.getByTestId('map-dispatches').locator('li')
    await expect(rows).toHaveCount(3, { timeout: FOLLOW_ON_MAP_MS })
    for (const row of await rows.allTextContents()) {
      expect(row).toContain('Intrarea de nord-vest')
      await expect(answer).toContainText(row.split(' → ')[0].trim())
    }
    const v = await evening()
    expect(v.walking).toBe(3)
    // the camera went with them to the gate (at ten times the speed the nearest arrive in seconds, so the group followed is read from the canvas, where it stays written)
    await expect(stage.locator('canvas[data-followed^="poarta-1|"]')).toHaveCount(1, { timeout: FOLLOW_ON_MAP_MS })
  })

  test('seara grea: barul 6 răspunde cu stocul, apoi comanda de aprovizionare aduce notificarea de sus', async () => {
    await phone.getByTestId('remote-jump-barul').click()
    await step('barul')
    await followed(FOLLOW_ON_MAP_MS)
    await phone.getByTestId('pitch-action-intreaba').click()
    const answer = stage.getByTestId('qm-answer')
    await expect(answer).toContainText(/Bar 6 has 1[34]% of its stock left, enough for about \d+ minutes at the current rate\. \d+ people are waiting in front\./, { timeout: 90_000 })
    await phone.getByTestId('pitch-action-aprovizioneaza').click()
    await expect(stage.locator('.ds-toast', { hasText: 'Comanda de aprovizionare a fost trimisă' })).toContainText('Bar 6: marfa ajunge în cel mult 30 de minute de la aprobare.', { timeout: 90_000 })
    await stage.screenshot({ path: 'e2e-results/34-seara-grea-notificare.png' })
    await expect(answer).toContainText('I asked for stock at Bar 6', { timeout: 90_000 })
  })

  test('seara grea: raportul de pe teren se deschide de pe telefon, securitatea pleacă, iar la sosire QM spune raportul', async () => {
    await phone.getByTestId('remote-jump-scandalul').click()
    await step('scandalul')
    await followed(FOLLOW_ON_MAP_MS)
    await expect(stage.getByTestId('incident-detail')).toHaveCount(0)
    // „pressing the exclamation mark”: the address of the stage carries the open report, and the map is not loaded again
    await phone.getByTestId('pitch-action-semn').click()
    await expect(stage).toHaveURL(/\/control\?ecran=complet&raport=incident$/, { timeout: FOLLOW_ON_MAP_MS })
    const detail = stage.getByTestId('incident-detail')
    await expect(detail).toBeVisible({ timeout: FOLLOW_ON_MAP_MS })
    await expect(detail).toHaveAttribute('data-state', 'open')
    await expect(detail.getByTestId('incident-note')).toHaveText('O persoană în stare de ebrietate a pornit un scandal și deranjează publicul din jur. (simulat)')
    await expect(detail).toContainText('Vine de la un om de pe teren, nu de la o cameră.')
    await expect(detail).toContainText('Steward')
    await expect(detail).toContainText('simulare')
    await stage.screenshot({ path: 'e2e-results/34-seara-grea-raport.png' })

    await phone.getByTestId('pitch-action-securitate').click()
    const answer = stage.getByTestId('qm-answer')
    await expect(answer).toContainText('I asked for 5 people (Securitate și pază) at Zona Beach, Please! Stage.', { timeout: 90_000 })
    await expect(answer).toContainText('were notified and accepted, a simulated answer')
    // the team walks for about twenty seconds; when the last one is there the incident closes by itself, the card carries the report and QM says it
    await expect(detail).toHaveAttribute('data-state', 'closed', { timeout: 120_000 })
    await expect(detail.getByTestId('incident-report')).toContainText('Incident de securitate rezolvat la Zona Beach, Please! Stage. Persoana a fost însoțită la punctul medical. Fără pagube. A intervenit o echipă de 5 agenți de securitate:')
    await expect(answer).toContainText(/^Security incident at Zona Beach, Please! Stage resolved\. The person was accompanied to the medical point\. No damage\. Handled by a team of 5 security agents: /, { timeout: 60_000 })
    await stage.screenshot({ path: 'e2e-results/34-seara-grea-inchis.png' })
    expect((await evening()).issues).not.toContain('raport_incident:sector-1')
    // the four sentences of the script reached QM once each, in order, and QM's own report was not something anybody asked
    expect(asked.slice(saidBefore)).toEqual(['QM, send three more people from the gates to help at the northwest gate.', 'QM, I see an issue at bar six. What is it?', 'Send the restock order.', 'QM, send security.'])
    // how long the server took for each (local server, the store in memory, no model: the rule engine answers, as it does first when a model is present)
    const four = answeredIn.filter((a) => asked.slice(saidBefore).includes(a.text)).slice(-4)
    console.log(`seara grea: răspunsul lui QM la cele patru propoziții, în ms (local): ${four.map((a) => `${a.ms}`).join(', ')}`)
    expect(four).toHaveLength(4)
    for (const a of four) expect(a.ms, a.text).toBeLessThan(3000)
  })

  test('seara grea: „Oprește seara grea” ia eticheta și pune ceasul la loc', async () => {
    await phone.getByTestId('remote-jump-intrarea').click()
    await step('intrarea')
    await expect(stage).toHaveURL(/\/control\?ecran=complet$/, { timeout: FOLLOW_ON_MAP_MS })
    await expect(stage.getByTestId('incident-detail')).toHaveCount(0, { timeout: FOLLOW_ON_MAP_MS })
    await phone.getByTestId('pitch-action-opreste-seara').click()
    await expect(phone.getByTestId('remote-note')).toHaveText('Seara grea s-a oprit. Ceasul și efectele ei sunt la loc.')
    await expect(stage.getByTestId('evening-label')).toHaveCount(0, { timeout: FOLLOW_ON_MAP_MS })
    const v = await evening()
    expect(v.on).toBe(false)
    expect(v.incident).toBeNull()
    expect(v.walking).toBe(0)
    await phone.getByTestId('pitch-action-opreste-seara').click()
    await expect(phone.getByTestId('remote-note')).toHaveText('Seara grea nu e pornită.')
    await phone.getByTestId('remote-jump-biletul').click()
    await step('biletul')
    await expect(stage).toHaveURL(/\/consola\/mesaj-artist$/, { timeout: FOLLOW_ON_MAP_MS })
  })

  test('pasul 12: artistul bifează acordul și își înregistrează vocea; pe scenă, la organizator, apare singură notificarea', async ({ browser }) => {
    await phone.getByTestId('remote-jump-pagina').click()
    await step('pagina')
    await expect(stage).toHaveURL(/\/artist\/andru$/, { timeout: FOLLOW_ON_MAP_MS })
    // the first button opens the artist's page on the phone itself: it is a link, not a press on the server
    const onPhone = phone.getByTestId('pitch-action-voce')
    await expect(onPhone).toHaveAttribute('data-kind', 'phone')
    await expect(onPhone).toHaveAttribute('href', '/artist/andru')
    // the artist, in a browser of their own with a microphone that makes no sound. An earlier spec (32) leaves a consent on record: the artist takes it
    // back first, so this walk starts where the pitch starts
    const artistCtx = await roleContext(browser, { role: 'artist', sub: 'andru' }, { viewport: { width: 390, height: 844 }, hasTouch: true })
    await artistCtx.addInitScript(FAKE_MIC_SCRIPT)
    const artist = await artistCtx.newPage()
    const artistProblems = watch(artist)
    await artist.goto('/artist/andru')
    const card = artist.getByTestId('mesaj-card')
    if ((await card.getByTestId('mesaj-consent-given').count()) > 0) {
      await card.getByTestId('mesaj-withdraw').click()
      await artist.getByRole('button', { name: 'Da, retrag acordul' }).click()
      await expect(card.getByTestId('mesaj-consent-box')).toBeVisible()
    }
    await expect(phone.getByTestId('remote-facts-state')).toHaveText('Mesajul artistului Andru: Fără acord.', { timeout: 10_000 })
    await expect(phone.getByTestId('remote-facts-material')).toContainText('Mostra de voce nu a sosit încă.')
    // the organiser's page goes on the stage, as at step 13
    await phone.getByTestId('remote-jump-aprobarea').click()
    await step('aprobarea')
    await expect(stage).toHaveURL(/\/consola\/mesaj-artist$/, { timeout: FOLLOW_MS })
    await followed()
    const andru = stage.getByTestId('mesaj-artist-andru')
    await expect(andru.getByTestId('mesaj-material')).toHaveAttribute('data-voice', 'no')
    await expect(andru.getByTestId('mesaj-material-notice')).toHaveCount(0)
    // nothing to approve yet: the phone does not offer it, and no destination either
    for (const id of ['aproba', 'dest-multumire', 'dest-continut', 'dest-promovare']) await expect(phone.getByTestId(`pitch-action-${id}`), id).toBeDisabled()

    const recorder = card.getByTestId('mesaj-voice-recorder')
    await expect(recorder.getByTestId('mesaj-voice-demo-note')).toHaveText('Pentru demo folosim vocea pregătită dinainte, cu acordul artistului. Înregistrarea de acum rămâne ca mostră.')
    await expect(recorder.getByTestId('mesaj-voice-none')).toBeVisible()
    // the consent is the artist's own press, on the artist's own page
    await card.getByTestId('mesaj-consent-box').check()
    await card.getByTestId('mesaj-consent-give').click()
    await expect(card.getByTestId('mesaj-consent-given')).toBeVisible()
    await recorder.getByRole('button', { name: 'Înregistrează vocea' }).click()
    await expect(recorder).toHaveAttribute('data-phase', 'recording')
    await expect(recorder.getByTestId('mesaj-voice-live')).toContainText(/Se înregistrează: [1-9] s din 10/, { timeout: 15_000 })
    await expect(recorder.getByRole('meter', { name: 'Nivelul microfonului' })).toBeVisible()
    await recorder.getByRole('button', { name: 'Oprește înregistrarea' }).click()
    await expect(recorder).toHaveAttribute('data-phase', 'recorded')
    await expect(recorder.getByTestId('mesaj-voice-take')).toContainText(/Înregistrare de \d+ s, gata de trimis/)
    await expect(recorder.getByTestId('mesaj-voice-take-audio')).toHaveAttribute('src', /^blob:/)
    await expect(recorder.getByRole('button', { name: 'Înregistrează din nou' })).toBeVisible()
    await artist.screenshot({ path: 'e2e-results/34-artist-voce.png', fullPage: true })
    await recorder.getByRole('button', { name: 'Trimite organizatorului' }).click()
    await expect(recorder.getByTestId('mesaj-voice-sent')).toContainText('Mostra de voce a fost trimisă organizatorului pe', { timeout: 15_000 })
    await expect(recorder.getByTestId('mesaj-voice-note')).toHaveText('Mostra de voce a ajuns la organizator.')
    // what was kept is a recording the browser's recorder really made, and only the artist, the organiser and the owner can ask for it
    const kept = await artistCtx.request.get('/api/mesaj-artist/voce?act=andru')
    expect([kept.status(), kept.headers()['content-type']]).toEqual([200, 'audio/webm'])
    expect((await kept.body()).length).toBeGreaterThan(100)
    const stranger = await roleContext(browser, { role: 'client', sub: '-' })
    expect((await stranger.request.get('/api/mesaj-artist/voce?act=andru')).status()).toBe(403)
    await stranger.close()

    // on the stage, by itself, within the polling time
    const notice = stage.getByTestId('live-toast').filter({ hasText: 'Artistul Andru a trimis materialele' })
    await expect(notice).toHaveCount(1, { timeout: 10_000 })
    await expect(notice).toContainText(/A sosit mostra de voce, \d+ secund[ăe]\./)
    await expect(andru.getByTestId('mesaj-material')).toHaveAttribute('data-voice', 'yes', { timeout: 10_000 })
    await expect(andru.getByTestId('mesaj-material-notice')).toHaveText('Artistul Andru a trimis materialele.')
    await expect(andru.getByTestId('mesaj-material-voice')).toContainText('Mostra de voce a sosit pe')
    await expect(andru.getByTestId('mesaj-material-audio')).toHaveAttribute('src', /^\/api\/mesaj-artist\/voce\?act=andru/)
    await stage.screenshot({ path: 'e2e-results/34-organizator-materiale.png' })
    // and the phone knows it too
    await expect(phone.getByTestId('remote-facts-material')).toContainText('Mostra de voce a sosit.', { timeout: 10_000 })
    await expect(phone.getByTestId('remote-facts-state')).toHaveText('Mesajul artistului Andru: Lipsește portretul.')
    // HeyGen is not connected in this run, and the pages say so: no sample, so still nothing to approve from the phone
    await expect(card.getByTestId('mesaj-not-connected')).toBeVisible()
    await expect(phone.getByTestId('pitch-action-aproba')).toBeDisabled()
    expect(artistProblems.console.filter((m) => !/preloaded/i.test(m))).toEqual([])
    await artistCtx.close()
  })

  test('pasul 17: un jurat cumpără un bilet ca client; organizatorul află singur, telefonul arată cumpărarea și pune biletul pe scenă', async ({ browser }) => {
    await phone.getByTestId('remote-jump-biletul').click()
    await step('biletul')
    await expect(stage).toHaveURL(/\/consola\/mesaj-artist$/, { timeout: FOLLOW_MS })
    await followed()
    await expect(phone.getByTestId('remote-facts-purchase')).toHaveText('Niciun bilet cumpărat încă în prezentarea asta.')
    await expect(phone.getByTestId('pitch-action-bilet')).toBeDisabled()

    const juror = await roleContext(browser, { role: 'client', sub: '-' }, { viewport: { width: 390, height: 844 }, hasTouch: true })
    const buy = await juror.newPage()
    await buy.goto('/demo/client')
    await buy.getByTestId('buy-artist-andru').getByRole('radio').check()
    await buy.getByRole('button', { name: 'Cumpără biletul (plată simulată)' }).click()
    await expect(buy).toHaveURL(/\/bilet\/[A-Z0-9]+$/)
    const barcode = buy.url().split('/').pop() ?? ''

    // the organiser's screen on the stage is told by itself
    await expect(stage.getByTestId('live-toast').filter({ hasText: 'Bilet nou vândut' })).toHaveCount(1, { timeout: 10_000 })
    // the phone shows the newest purchase, with the first name only
    const purchase = phone.getByTestId('remote-facts-purchase')
    await expect(purchase).toHaveText(/^Ultimul bilet cumpărat: \p{L}+, cu artistul Andru\.$/u, { timeout: 10_000 })
    await expect(phone.getByTestId('remote-facts')).toHaveAttribute('data-purchase', barcode)
    const name = ((await purchase.textContent()) ?? '').replace(/^Ultimul bilet cumpărat: /, '').split(',')[0]
    // nothing was generated: the artist's message is not approved, and the phone says exactly that
    await expect(phone.getByTestId('remote-facts-clip')).toHaveText('Clipul lui nu a fost cerut: mesajul artistului nu e aprobat pentru cumpărători.')
    await expect(buy.getByTestId('ticket-mesaj')).toHaveAttribute('data-kind', 'awaiting')

    const show = phone.getByTestId('pitch-action-bilet')
    await expect(show).toBeEnabled()
    await show.click()
    await expect(phone.getByTestId('remote-note')).toHaveText(`Biletul cumpărat de ${name} e pe ecran.`)
    await expect(stage).toHaveURL(new RegExp(`/bilet/${barcode}$`), { timeout: FOLLOW_MS })
    await followed()
    await expect(stage.getByTestId('ticket-mesaj')).toHaveAttribute('data-kind', 'awaiting')
    await expect(stage.locator('[data-demo-banner]')).toBeVisible()
    await step('biletul')
    await phone.screenshot({ path: 'e2e-results/34-telefon-bilet.png', fullPage: true })
    // back to the organiser, with the button of the same step
    await phone.getByTestId('pitch-action-organizator').click()
    await expect(stage).toHaveURL(/\/consola\/mesaj-artist$/, { timeout: FOLLOW_MS })
    await juror.close()
  })

  test('pasul 15: clipul pornit de pe telefon urcă în clasamentul de pe scenă în câteva secunde, cu eticheta de vizualizări simulate', async () => {
    await phone.getByTestId('remote-jump-clipul').click()
    await step('clipul')
    await expect(stage).toHaveURL(/\/campanii\/campaign%3Abeach-please-2027-clipuri$/, { timeout: FOLLOW_MS })
    await followed()
    const board = stage.locator('section[aria-labelledby="top"]')
    await expect(board.getByText('Views simulate pentru demo')).toBeVisible()
    const rows = board.locator('tbody tr')
    const before = (await rows.allTextContents()).join(' | ')
    expect(before).not.toBe('')
    const pressed = Date.now()
    await phone.getByTestId('pitch-action-explodeaza').click()
    await expect(phone.getByTestId('remote-note')).toHaveText('Scenariul a pornit. Pașii lui se fac singuri.')
    // the first reading is done by the next poll of the stage's own page: the ranking on the screen changes by itself
    await expect.poll(async () => (await rows.allTextContents()).join(' | '), { timeout: 15_000 }).not.toBe(before)
    console.log(`un clip urcă: clasamentul de pe scenă s-a schimbat la ${Date.now() - pressed} ms de la apăsare (local)`)
    await expect(board.getByText('Views simulate pentru demo')).toBeVisible()
    await stage.screenshot({ path: 'e2e-results/34-clipul-urca.png' })
    // the organiser's list, with the button of the same step, carries the same label
    await phone.getByTestId('pitch-action-organizator').click()
    await expect(stage).toHaveURL(/\/consola\/clipuri$/, { timeout: FOLLOW_MS })
    await expect(stage.getByText('Vizualizări simulate pentru demo')).toBeVisible()
    await phone.getByTestId('remote-jump-biletul').click()
    await step('biletul')
    await expect(stage).toHaveURL(/\/consola\/mesaj-artist$/, { timeout: FOLLOW_MS })
  })

  test('pe telefon: fiecare buton are cel puțin 44 px și un nume, iar „Înapoi” și „Înainte” stau jos, la îndemână', async () => {
    const small = await phone.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('[data-testid="remote"] button, [data-testid="remote"] a, [data-testid="remote"] input')]
        .filter((el) => el.getClientRects().length > 0)
        .map((el) => ({ name: (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 40), w: Math.round(el.getBoundingClientRect().width), h: Math.round(el.getBoundingClientRect().height) }))
        .filter((b) => b.h < 44 || b.w < 44 || b.name === ''),
    )
    expect(small).toEqual([])
    const next = await phone.getByTestId('remote-next').boundingBox()
    const back = await phone.getByTestId('remote-back').boundingBox()
    expect(next && next.y).toBeGreaterThan(844 * 0.75)
    expect(next && next.y + next.height).toBeLessThanOrEqual(844)
    expect(back && back.y).toBe(next && next.y)
    expect(next && next.height).toBeGreaterThanOrEqual(56)
    // nothing runs off the side of the phone
    expect(await phone.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  })

  test('un browser care nu e ecran de scenă nu se mișcă și nu întreabă nimic; cel oprit din cip rămâne pe loc', async () => {
    // the third browser sat on /start through every press above
    await expect(other).toHaveURL(/\/start$/)
    await expect(other.getByTestId('stage-chip')).toHaveCount(0)
    expect(otherAsked).toEqual([])

    await stage.getByTestId('stage-chip-stop').click()
    await expect(stage.getByTestId('stage-chip')).toHaveCount(0)
    const before = stage.url()
    await phone.getByTestId('remote-jump-seara').click()
    await step('seara')
    await stage.waitForTimeout(3000)
    expect(stage.url()).toBe(before)
    // and the phone says, truthfully, that nobody followed
    await expect(phone.getByTestId('remote-status')).toHaveAttribute('data-state', 'waiting')
    await expect(phone.getByTestId('remote-status')).toHaveText('Ecranul nu a răspuns încă')

    await phone.getByRole('button', { name: 'Oprește prezentarea' }).click()
    await expect(phone.getByTestId('remote-step-title')).toHaveText('Prezentarea nu a început')
    expect(otherAsked).toEqual([])
    const noise = /WebGL|GL Driver|THREE|preloaded/i
    expect(problems.phone.console.filter((m) => !noise.test(m))).toEqual([])
    expect(problems.stage.console.filter((m) => !noise.test(m))).toEqual([])
    expect(problems.phone.requests).toEqual([])
    expect(problems.stage.requests).toEqual([])
  })
})
