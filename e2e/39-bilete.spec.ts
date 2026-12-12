import { expect, test, type Page } from './base'
import { clientSub, freshContext, loginForm, PASSWORD, roleContext, setLang, watch } from './helpers'
import { tt } from './t'

const fits = (page: Page): Promise<boolean> => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

/** Opens „Intră în cont” of the shop's bar and returns the menu. */
async function openLogin(page: Page) {
  await page.getByTestId('shop-login').click()
  const menu = page.getByRole('dialog', { name: tt('ro', 'bp.login') })
  await expect(menu).toBeVisible()
  return menu
}

test.describe('39. Magazinul ca pagina lor de bilete, cu „Intră în cont” spre Orbit Nibiru', () => {
  test('după parolă: magazinul, cu titlul mare, nota de demo lângă prețuri și banda demo; „Organizator” duce proprietarul în Orbit Nibiru', async ({ browser }) => {
    const ctx = await freshContext(browser)
    const page = await ctx.newPage()
    await loginForm(page, PASSWORD)
    await expect(page).toHaveURL(/\/magazin$/)
    const problems = watch(page)
    await page.reload()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(tt('ro', 'bp.title'))
    await expect(page.getByTestId('bp-price-note')).toHaveText(tt('ro', 'bp.note.prices'))
    await expect(page.getByTestId('shop-stand-in')).toBeVisible()
    await expect(page.locator('[data-demo-banner]')).toContainText('Demo HACKSTAGE · nu este magazinul oficial')
    await expect(page.getByTestId('bp-card').first()).toBeVisible()
    const menu = await openLogin(page)
    const organiser = menu.getByRole('link', { name: new RegExp(tt('ro', 'bp.login.org')) })
    await expect(organiser).toHaveAttribute('href', '/start')
    await expect(menu.getByRole('link', { name: new RegExp(tt('ro', 'bp.login.client')) })).toHaveAttribute('href', '/bilete')
    await organiser.click()
    await expect(page).toHaveURL(/\/start$/)
    await expect(page.getByTestId('start')).toBeVisible()
    expect(problems.console, problems.console.join('\n')).toEqual([])
    await ctx.close()
  })

  test('o sesiune de client nu ajunge în consolă prin meniu: „Organizator” îi cere parola, iar consola îi răspunde 403', async ({ browser }) => {
    const buyer = await roleContext(browser, { role: 'client', sub: clientSub('meniu-bilete@example.test') })
    const page = await buyer.newPage()
    await page.goto('/magazin')
    const menu = await openLogin(page)
    const organiser = menu.getByRole('link', { name: new RegExp(tt('ro', 'bp.login.org')) })
    await expect(organiser).toHaveAttribute('href', '/parola?inapoi=%2Fstart')
    await expect(organiser).toContainText(tt('ro', 'bp.login.org.gate'))
    // the buyer's own way in stays the buyer's start page (no ticket yet)
    await expect(menu.getByTestId('shop-account')).toHaveAttribute('href', '/demo/client')
    await organiser.click()
    await expect(page).toHaveURL(/\/parola\?inapoi=%2Fstart$/)
    await expect(page.locator('input[name="parola"]')).toBeVisible()
    for (const path of ['/start', '/control', '/consola']) {
      const r = await page.request.get(path, { maxRedirects: 0 })
      expect(r.status(), path).toBe(403)
    }
    await buyer.close()
  })

  test('cardul: „+” pune în coș, „−” scoate, comanda din dreapta arată totalul și „Continuă” duce la coș', async ({ page }) => {
    await page.goto('/magazin')
    const card = page.getByTestId('bp-card').first()
    const name = (await card.getAttribute('aria-label')) as string
    await card.getByRole('button', { name: tt('ro', 'sh.add.aria', { name }) }).click()
    await expect(card.getByRole('status', { name: tt('ro', 'bp.qty.aria', { n: 1 }) })).toBeVisible()
    await expect(page.getByTestId('bp-order').getByRole('listitem')).toHaveCount(1)
    await card.getByRole('button', { name: tt('ro', 'bp.less.aria', { name }) }).click()
    await expect(card.getByRole('status', { name: tt('ro', 'bp.qty.aria', { n: 0 }) })).toBeVisible()
    await expect(page.getByTestId('bp-order')).toContainText(tt('ro', 'bp.order.empty'))
    await page.getByTestId('bp-order').getByRole('link', { name: tt('ro', 'bp.order.continue.aria') }).click()
    await expect(page).toHaveURL(/\/cos$/)
  })

  test('în engleză și pe telefon: aceleași piese, comanda e o bară jos, nimic nu iese din ecran', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: 'e2e-results/owner.json', baseURL: process.env.E2E_BASE_URL, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    const page = await ctx.newPage()
    await page.goto('/magazin')
    await setLang(page, 'EN')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(tt('en', 'bp.title'))
    await expect(page.getByTestId('bp-price-note')).toHaveText(tt('en', 'bp.note.prices'))
    await expect(page.getByTestId('bp-order')).toBeHidden()
    await expect(page.locator('.bp-orderbar').getByRole('link', { name: tt('en', 'bp.order.continue.aria') })).toBeVisible()
    await page.getByRole('tab', { name: tt('en', 'bp.tab.stay') }).click()
    await expect(page.locator('#cazare')).toBeAttached()
    await expect(page.getByRole('tabpanel').filter({ has: page.locator('#cazare') })).toBeVisible()
    expect(await fits(page)).toBe(true)
    await page.getByTestId('shop-login').click()
    await expect(page.getByRole('link', { name: new RegExp(tt('en', 'bp.login.org')) })).toBeVisible()
    await setLang(page, 'RO')
    await ctx.close()
  })
})
