import { expect, test, type Page } from './base'
import { fanSub } from '../src/domain/frontrow/actor'
import { roleContext, watch } from './helpers'
import { tt } from './t'

const fanClaim = (fanId: string) => ({ role: 'client', sub: fanSub(fanId) }) as const

/** One read at the gate reader (the owner's session): the code, the zone, the direction; returns the card the reader draws. */
async function read(page: Page, code: string, zone: string, dir: 'in' | 'out' = 'in'): Promise<{ allowed: boolean; line: string; card: string }> {
  await page.goto('/consola/poarta')
  await page.getByTestId('gate-code').fill(code)
  await page.getByTestId('gate-gate').selectOption('poarta-1')
  await page.getByTestId('gate-zone').selectOption(zone)
  await page.getByTestId('gate-dir').selectOption(dir)
  await page.getByTestId('gate-go').click()
  const result = page.getByTestId('gate-result')
  await expect(result).toBeVisible()
  return { allowed: (await result.getAttribute('data-allowed')) === 'yes', line: (await page.getByTestId('gate-line').innerText()).trim(), card: (await result.innerText()).replace(/\s+/g, ' ') }
}

/** The code of the badge of f-5's approved backstage request (made in 18 when the organiser approved it), read from the fan's own panel on a phone. */
async function fanCode(page: Page): Promise<string> {
  await page.goto('/frontrow/eu')
  const card = page.getByTestId('requests').locator('[data-testid^="request-"]', { hasText: 'Acces backstage' }).getByTestId('demo-accreditation')
  return (await card.getByTestId('accred-code').innerText()).trim()
}

test.describe('21. Frontrow: acreditarea la poartă', () => {
  test('fanul arată codul, poarta îl acceptă în zona lui și îl refuză în alta, organizatorul îl retrage, poarta îl refuză și panoul spune că e retras', async ({ browser, page }) => {
    // the fan, on a phone: the QR and the code are on his own panel, readable at 390 px, with no scroll sideways
    const fan = await roleContext(browser, fanClaim('f-5'), { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
    const phone = await fan.newPage()
    const problems = watch(phone)
    const code = await fanCode(phone)
    expect(code).toMatch(/^ACR-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/)
    expect(await phone.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    const accred = phone.getByTestId('demo-accreditation').first()
    await expect(accred).toContainText(tt('ro', 'fr.req.accred'))
    await expect(accred.getByRole('img', { name: tt('ro', 'fr.req.accredQr') })).toBeVisible()
    const box = await accred.getByTestId('accred-code').boundingBox()
    expect(box && box.x >= 0 && box.x + box.width <= 390).toBe(true)

    // the gate: backstage opens the VIP west zone, so the reader says yes there and shows the fan and the demo label
    const yes = await read(page, code, 'vip-vest')
    expect(yes.allowed, yes.card).toBe(true)
    expect(yes.line).toContain(tt('ro', 'acr.type.fan'))
    await expect(page.getByTestId('gate-frontrow-tag')).toHaveText(tt('ro', 'acr.frontrow.tag'))
    await expect(page.getByTestId('gate-who')).toContainText('Fan: ')
    // the camping is not a zone of this badge: refused for the zone, whatever else is right
    const no = await read(page, code, 'camping')
    expect(no.allowed, no.card).toBe(false)
    expect(no.card).toContain(tt('ro', 'acr.refuse.ZONE_NOT_ALLOWED'))
    // out again, so the badge can be read in later
    expect((await read(page, code, 'vip-vest', 'out')).allowed).toBe(true)

    // the console lists it as Frontrow and demo, named by the fan; the organiser stops it
    await page.goto('/consola/acreditari')
    const row = page.locator('tr[data-source="frontrow"]').first()
    await expect(row.getByTestId('acr-frontrow-tag')).toHaveText(tt('ro', 'acr.frontrow.tag'))
    await expect(row).toContainText(tt('ro', 'acr.type.fan'))
    await expect(page.getByTestId('acr-frontrow-count')).toBeVisible()
    await row.getByRole('button', { name: tt('ro', 'acr.frontrow.revoke') }).click()
    await expect(page.getByTestId('acr-frontrow-revoked')).toBeVisible()
    await expect(page.locator('tr[data-source="frontrow"]').first()).toHaveAttribute('data-state', 'retrasa')

    // the gate now refuses it, in the zone it used to open
    const stopped = await read(page, code, 'vip-vest')
    expect(stopped.allowed, stopped.card).toBe(false)
    expect(stopped.card).toContain(tt('ro', 'acr.refuse.REVOKED'))

    // and the fan's panel says it is stopped
    await phone.goto('/frontrow/eu')
    const card = phone.getByTestId('requests').locator('[data-testid^="request-"]', { hasText: 'Acces backstage' }).getByTestId('demo-accreditation')
    await expect(card.getByTestId('accred-state')).toHaveText(tt('ro', 'fr.req.accredState.retrasa'))
    await expect(card).toContainText(tt('ro', 'fr.req.accredRevoked'))
    await expect(card.getByTestId('accred-code')).toHaveText(code)
    expect(await phone.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

    const real = problems.console.filter((m) => !m.includes('?_rsc='))
    expect(real, real.join('\n')).toEqual([])
    await fan.close()
  })

  test('lista de acreditări numără separat acreditarea Frontrow, în afara cifrelor de staff', async ({ page }) => {
    await page.goto('/consola/acreditari')
    await expect(page.getByTestId('acr-frontrow-count')).toHaveText(tt('ro', 'acr.frontrow.count', { n: 1 }))
    await expect(page.getByTestId('acr-table').locator('tr[data-source="frontrow"]')).toHaveCount(1)
  })
})
