import { expect, test, type Page } from './base'
import { addFirstTicket, enterWithLink, inviteHolder, watch, answerCheckout } from './helpers'

const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } as const

const fits = (page: Page): Promise<boolean> => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

test.describe('16. Pe telefon (390x844)', () => {
  test.use(PHONE)

  test('cumpărătorul: magazin, coș, plată, confirmare, bilet, asistent, fără derulare pe orizontală', async ({ page }) => {
    const problems = watch(page)
    await addFirstTicket(page)
    expect(await fits(page), '/magazin overflows horizontally').toBe(true)
    await page.goto('/cos')
    expect(await fits(page), '/cos overflows horizontally').toBe(true)
    await page.getByRole('textbox', { name: 'E-mail pentru bilete' }).fill('telefon@example.test')
    await answerCheckout(page)
    await page.getByRole('button', { name: 'Continuă spre plată' }).click()
    expect(await fits(page), '/plata-simulata overflows horizontally').toBe(true)
    await page.getByRole('button', { name: 'Plătește (simulat)' }).click()
    await expect(page).toHaveURL(/\/comanda\/SCN-\d+/)
    expect(await fits(page), '/comanda overflows horizontally').toBe(true)
    await page.getByRole('link', { name: 'Biletul meu' }).first().click()
    await expect(page).toHaveURL(/\/bilet\/[A-Z0-9]+$/)
    expect(await fits(page), '/bilet overflows horizontally').toBe(true)
    await page.getByRole('button', { name: 'Pot transfera biletul altcuiva?' }).click()
    await expect(page.getByText(/Transferul biletului nu e acoperit/)).toBeVisible()
    expect(await fits(page), '/bilet after the answer overflows horizontally').toBe(true)
    await page.goto('/demo/client')
    expect(await fits(page), '/demo/client overflows horizontally').toBe(true)
    expect(problems.console, problems.console.join('\n')).toEqual([])
  })

  test('omul de pe post: pagina postului, acreditarea și pagina evenimentului pregătit', async ({ page, browser }) => {
    const link = await inviteHolder(page, 'Om Telefon', 'F10')
    const { context, page: phone } = await enterWithLink(browser, link, PHONE)
    const problems = watch(phone)
    await expect(phone).toHaveURL(/\/consola\/departament\/dep-/)
    expect(await fits(phone), 'the department home overflows horizontally').toBe(true)
    await phone.getByRole('link', { name: 'Postul meu' }).click()
    await expect(phone).toHaveURL(/\/eu$/)
    await expect(phone.getByRole('button', { name: 'Sunt la post' })).toBeVisible()
    expect(await fits(phone), '/eu overflows horizontally').toBe(true)
    // the check-in goes through the ingest handler with the server's own key
    await phone.getByRole('button', { name: 'Sunt la post' }).click()
    await expect(phone.getByText('Pontaj dat la Comandă.')).toBeVisible()
    await expect(phone.getByText(/Pontajul nu este configurat|Pontajul nu a putut|Pontajul a fost respins/)).toHaveCount(0)
    await phone.goto('/eu/acreditare')
    await expect(phone.getByRole('img', { name: 'Cod QR al acreditării' })).toBeVisible()
    expect(await fits(phone), '/eu/acreditare overflows horizontally').toBe(true)
    const box = await phone.getByRole('img', { name: 'Cod QR al acreditării' }).boundingBox()
    expect(box?.width ?? 0, 'the badge QR must be big enough to scan').toBeGreaterThan(150)
    expect(problems.console, problems.console.join('\n')).toEqual([])
    await context.close()
  })
})
