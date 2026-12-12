import { expect, test, type Page } from './base'

const OWNER = { storageState: 'e2e-results/owner.json' }

test.describe.serial('Telecomanda: harta 3D și vocea către QM', () => {
  test('butonul „Zboară la barul 6” de pe telefon deschide barul pe harta laptopului; „Vedere de ansamblu” revine', async ({ browser }) => {
    test.setTimeout(90_000)
    const stageCtx = await browser.newContext({ ...OWNER, viewport: { width: 1440, height: 900 } })
    const phoneCtx = await browser.newContext({ ...OWNER, viewport: { width: 390, height: 844 }, hasTouch: true })
    const stage: Page = await stageCtx.newPage()
    const phone: Page = await phoneCtx.newPage()
    await stage.goto('/prezentare/ecran')
    await stage.getByTestId('stage-enable').click()
    await phone.goto('/telecomanda')
    await expect(phone.getByTestId('remote-map-card')).toBeVisible()
    // the phone can speak to QM where the browser hears, or says plainly that it cannot
    await expect(phone.getByTestId('remote-voice').or(phone.getByTestId('remote-voice-none'))).toBeVisible()

    await phone.getByTestId('remote-map-fly-bar-6').click()
    await expect(stage).toHaveURL(/\/control\?.*loc=bar-6/, { timeout: 15_000 })
    await phone.getByTestId('remote-map-overview').click()
    await expect(stage).not.toHaveURL(/loc=bar-6/, { timeout: 15_000 })

    if (await phone.getByTestId('remote-stop').isEnabled().catch(() => false)) await phone.getByTestId('remote-stop').click()
    await Promise.all([stageCtx.close(), phoneCtx.close()])
  })
})
