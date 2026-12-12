import { expect, test } from './base'
import { freshContext, langRadio, loginForm, main, PASSWORD, setLang } from './helpers'

test.describe('1. Poarta cu parolă și limba', () => {
  test('o pagină cerută fără parolă duce la formular, iar API-ul răspunde 401', async ({ browser }) => {
    const ctx = await freshContext(browser)
    const page = await ctx.newPage()
    await page.goto('/magazin')
    await expect(page).toHaveURL(/\/parola\?inapoi=%2Fmagazin/)
    const api = await ctx.request.get('/api/raport')
    expect(api.status()).toBe(401)
    await ctx.close()
  })

  test('parola greșită este refuzată', async ({ browser }) => {
    const ctx = await freshContext(browser)
    const page = await ctx.newPage()
    await loginForm(page, 'parola-gresita-e2e')
    await expect(page).toHaveURL(/\/parola\?eroare=1/)
    await expect(page.locator('input[name="parola"]')).toBeVisible()
    await expect(page.locator('#parola-eroare')).toHaveText('Parola nu este cea bună.')
    // still no session: a protected page sends us back
    await page.goto('/start')
    await expect(page).toHaveURL(/\/parola/)
    await ctx.close()
  })

  test('parola corectă duce la magazinul de bilete și apoi la pagina cerută', async ({ browser }) => {
    const ctx = await freshContext(browser)
    const page = await ctx.newPage()
    await loginForm(page, PASSWORD)
    await expect(page).toHaveURL(/\/magazin$/)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await page.context().clearCookies()
    await page.goto('/magazin')
    await page.locator('input[name="parola"]').fill(PASSWORD)
    await page.locator('input[name="parola"]').press('Enter')
    await expect(page).toHaveURL(/\/magazin$/)
    await ctx.close()
  })

  test('limba se schimbă, se păstrează la reîncărcare și pe alte pagini', async ({ browser }) => {
    const ctx = await freshContext(browser)
    const page = await ctx.newPage()
    await loginForm(page, PASSWORD)
    await expect(page).toHaveURL(/\/magazin$/)
    await page.goto('/start')
    await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('De aici începe prezentarea')
    await setLang(page, 'EN')
    await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Start the presentation here')
    await page.reload()
    await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Start the presentation here')
    await page.goto('/magazin')
    await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Tickets')
    await page.goto('/start')
    await expect(langRadio(page, 'EN')).toHaveAttribute('aria-checked', 'true')
    await setLang(page, 'RO')
    await page.goto('/start')
    await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('De aici începe prezentarea')
    await ctx.close()
  })
})
