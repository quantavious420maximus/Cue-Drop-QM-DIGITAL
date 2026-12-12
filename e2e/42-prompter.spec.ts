import { expect, test } from './base'

const PHONE = { width: 390, height: 844 }

test.describe.serial('Prompterul de pe telefon', () => {
  test('pe telefon, Prompter arată frazele mari și bucla; o atingere trece la fraza următoare', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: 'e2e-results/owner.json', viewport: PHONE, hasTouch: true, isMobile: true })
    const phone = await ctx.newPage()
    await phone.goto('/telecomanda')
    await phone.getByTestId('remote-mode-prompter').click()
    await phone.getByTestId('remote-jump-fraza').click()
    await expect(phone.getByTestId('remote-step-title')).toHaveText('O frază')
    const lines = phone.getByTestId('prompter-line')
    await expect(lines).toHaveCount(2)
    await expect(lines.nth(0)).toHaveAttribute('data-current', 'true')
    await expect(lines.nth(1)).toContainText('Poate un singur om să conducă o seară ca asta de pe telefon?')
    await expect(phone.locator('[data-testid="prompter-loop"] [aria-current="step"]')).toHaveAttribute('data-beat', 'miza')
    await lines.nth(0).click()
    await expect(lines.nth(1)).toHaveAttribute('data-current', 'true')
    // the whole screen, word by word, at a steady pace
    await phone.getByTestId('prompter-open').click()
    await expect(phone.getByTestId('prompter-stage')).toBeVisible()
    await expect(phone.locator('[data-testid="prompter-word"][data-state="now"]')).toHaveText(/^Așa/)
    await phone.getByTestId('prompter-pace-pace').click()
    await expect(phone.locator('[data-testid="prompter-word"][data-state="said"]').first()).toBeVisible({ timeout: 5_000 })
    await phone.getByTestId('prompter-play').click()
    await phone.getByTestId('prompter-stage-close').click()
    await expect(phone.getByTestId('prompter-stage')).toHaveCount(0)
    // the choice stays on this phone
    await phone.reload()
    await expect(phone.getByTestId('prompter')).toBeVisible()
    await phone.getByTestId('remote-mode-remote').click()
    await expect(phone.getByTestId('prompter')).toHaveCount(0)
    if (await phone.getByTestId('remote-stop').isEnabled().catch(() => false)) await phone.getByTestId('remote-stop').click()
    await ctx.close()
  })
})
