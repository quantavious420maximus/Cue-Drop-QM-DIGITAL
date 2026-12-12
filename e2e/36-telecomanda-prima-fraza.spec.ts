import { expect, test, type BrowserContext, type Page } from './base'
import { CHOICE_KEY } from '../src/components/harta3d/env'

/**
 * The first sentence relayed from the pitch remote. It must leave for QM the moment the stage screen learns of it: it waits for nothing QM's window does when
 * it is first used on a page (the capabilities, the greeting, the voice). Measured on the flat map, where the drawing of the map takes no time of its own, so the
 * number is the road itself: the press, the poll of the stage, the question, the answer on the screen.
 */
const OWNER = { storageState: 'e2e-results/owner.json', baseURL: process.env.E2E_BASE_URL, locale: 'ro-RO' }
const GATE_SENTENCE = 'QM, send three more people from the gates to help at the northwest gate.'
/** From the press on the phone to the answer on the stage: the same promise as a move between two slides. */
const ANSWER_MS = 5_000

test.describe('36. Telecomanda: prima propoziție pentru QM nu așteaptă nimic', () => {
  let phoneCtx: BrowserContext
  let stageCtx: BrowserContext
  let phone: Page
  let stage: Page

  test.beforeAll(async ({ browser }) => {
    phoneCtx = await browser.newContext({ ...OWNER, viewport: { width: 390, height: 844 }, hasTouch: true })
    stageCtx = await browser.newContext({ ...OWNER, viewport: { width: 1440, height: 900 } })
    // the flat map: this spec times the road of the sentence, not the drawing of the 3D ground
    await stageCtx.addInitScript((key) => window.localStorage.setItem(key, 'plat'), CHOICE_KEY)
    phone = await phoneCtx.newPage()
    stage = await stageCtx.newPage()
  })

  test.afterAll(async () => {
    // leave the pitch „not started” for whatever runs after
    if (phone && (await phone.getByTestId('remote-stop').isEnabled().catch(() => false))) await phone.getByTestId('remote-stop').click()
    await Promise.all([phoneCtx?.close(), stageCtx?.close()])
  })

  test('propoziția pleacă și primește răspuns cât timp capabilitățile lui QM (și salutul) încă nu au sosit', async () => {
    const asked: string[] = []
    // QM's capabilities carry the greeting: they are held back until the test lets them go, as a slow first request would
    let capsAsked = 0
    let capsArrived = false
    let letCapsGo: () => void = () => undefined
    const held = new Promise<void>((resolve) => (letCapsGo = resolve))
    await stage.route('**/api/qm/ask', async (route) => {
      const request = route.request()
      if (request.method() === 'POST') {
        asked.push((JSON.parse(request.postData() ?? '{}') as { text?: string }).text ?? '')
        return route.continue()
      }
      capsAsked += 1
      await held
      capsArrived = true
      await route.continue().catch(() => undefined)
    })

    await phone.goto('/telecomanda')
    // a pitch another spec left running is stopped first: this one starts from „not started”
    await expect(phone.getByTestId('remote-status')).toHaveAttribute('data-state', /.+/)
    if (await phone.getByTestId('remote-stop').isEnabled()) await phone.getByTestId('remote-stop').click()
    await expect(phone.getByTestId('remote-step-title')).toHaveText('Prezentarea nu a început')
    await stage.goto('/prezentare/ecran')
    await stage.getByRole('button', { name: 'Acest ecran urmează telecomanda' }).click()
    await expect(stage.getByTestId('stage-chip')).toBeVisible()
    await phone.getByRole('button', { name: 'Înainte', exact: true }).click()
    await expect(stage).toHaveURL(/\/prezentare\/s\/seara$/, { timeout: ANSWER_MS })
    await phone.getByTestId('remote-jump-intrarea').click()
    await expect(stage).toHaveURL(/\/control\?ecran=complet$/, { timeout: 20_000 })
    await expect(stage.getByTestId('control-map')).toBeVisible({ timeout: 20_000 })
    await expect(stage.getByTestId('control-map')).toHaveAttribute('data-mode', 'flat')
    await phone.getByTestId('remote-jump-poarta').click()
    await expect(phone.getByTestId('remote')).toHaveAttribute('data-step', 'poarta')
    await expect(phone.getByTestId('remote-status')).toHaveAttribute('data-state', 'followed', { timeout: ANSWER_MS })
    // the room asked for QM's capabilities when it opened, and they have not come
    await expect.poll(() => capsAsked).toBeGreaterThan(0)
    await expect(stage.getByTestId('qm-panel')).toHaveCount(0)

    const pressed = Date.now()
    await phone.getByTestId('pitch-action-trimite').click()
    const panel = stage.getByTestId('qm-panel')
    await expect(panel.locator('.qm-said')).toHaveText(GATE_SENTENCE, { timeout: ANSWER_MS })
    await expect(stage.getByTestId('qm-answer')).not.toHaveText('', { timeout: ANSWER_MS })
    const took = Date.now() - pressed
    const answer = (await stage.getByTestId('qm-answer').textContent()) ?? ''
    console.log(`telecomanda: de la apăsare la răspunsul lui QM pe scenă, prima propoziție, harta plată, în ms (local): ${took}`)
    expect(took).toBeLessThan(ANSWER_MS)
    // all of it happened before the capabilities arrived: the sentence waited for neither them nor the greeting
    expect(capsArrived).toBe(false)
    expect(asked).toEqual([GATE_SENTENCE])

    // when they do arrive, the greeting neither takes the place of the answer nor is said over it, and nothing is asked again
    const caps = stage.waitForResponse((r) => r.request().method() === 'GET' && r.url().endsWith('/api/qm/ask'))
    letCapsGo()
    await caps
    await stage.waitForTimeout(1500)
    await expect(stage.getByTestId('qm-greeting')).toHaveCount(0)
    await expect(stage.getByTestId('qm-answer')).toHaveText(answer)
    await expect(panel.locator('.qm-said')).toHaveText(GATE_SENTENCE)
    expect(asked).toEqual([GATE_SENTENCE])
  })
})
