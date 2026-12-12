import { expect, test, type Browser, type BrowserContext, type Page } from './base'
import { clientSub, freshContext, watch, answerCheckout } from './helpers'
import { ROLE_COOKIE, verifyRoleSession } from '../src/domain/acces/token'
import { tt, type Lang } from './t'

const BASE = process.env.E2E_BASE_URL ?? 'http://localhost'
const NO_DASH = /[—–]/

/** A buyer of the stand-in shop with one ticket: the order page is where the shop plays the platform the customer is signed in to. */
async function buy(browser: Browser, email: string): Promise<{ context: BrowserContext; page: Page; order: string; barcode: string }> {
  const context = await browser.newContext({ storageState: 'e2e-results/owner.json', baseURL: BASE })
  const page = await context.newPage()
  await page.goto('/magazin')
  await page.getByRole('button', { name: /^(Adaugă în coș|Add to cart)/ }).first().click()
  await expect(page.getByRole('link', { name: /^(Coș|Cart), 1/ })).toBeVisible()
  await page.goto('/cos')
  await page.getByRole('textbox', { name: 'E-mail pentru bilete' }).fill(email)
  await answerCheckout(page)
  await page.getByRole('button', { name: 'Continuă spre plată' }).click()
  await page.getByRole('button', { name: 'Plătește (simulat)' }).click()
  await expect(page).toHaveURL(/\/comanda\/SCN-\d+/)
  const order = decodeURIComponent(new URL(page.url()).pathname.split('/').pop() as string)
  const barcode = ((await page.getByRole('link', { name: 'Biletul meu' }).first().getAttribute('href')) ?? '').split('/').pop() as string
  expect(barcode).toMatch(/^[A-Z0-9]+$/)
  return { context, page, order, barcode }
}

/** Posts a form to the hand-off route from a page of the site itself (a browser navigation, as a platform's page would make it) and returns the page it lands on. */
async function postHandoff(page: Page, fields: Record<string, string>): Promise<void> {
  await page.goto('/parola')
  await page.evaluate((f) => {
    const form = document.createElement('form')
    form.method = 'post'
    form.action = '/intra/platforma'
    for (const [name, value] of Object.entries(f)) {
      const input = document.createElement('input')
      input.type = 'hidden'
      input.name = name
      input.value = value
      form.appendChild(input)
    }
    document.body.appendChild(form)
    form.submit()
  }, fields)
  await page.waitForURL(/\/intra\/platforma/)
}

test.describe('28. Trecerea clientului de la platformă (stand-in) în Scena', () => {
  test('din magazin la o sesiune de client: un formular semnat, nimic în adresă, biletul lui se vede și al altuia nu', async ({ browser }) => {
    const email = `trecere-${Date.now()}@example.test`
    const mine = await buy(browser, email)
    const other = await buy(browser, `alt-${Date.now()}@example.test`)
    await other.context.close()
    const problems = watch(mine.page)
    const visited: string[] = []
    mine.page.on('framenavigated', (f) => visited.push(f.url()))
    let posted: { url: string; body: string } | null = null
    mine.page.on('request', (r) => {
      if (r.method() === 'POST' && new URL(r.url()).pathname === '/intra/platforma') posted = { url: r.url(), body: r.postData() ?? '' }
    })

    await mine.page.goto(`/comanda/${mine.order}`)
    await expect(mine.page.getByTestId('handoff')).toContainText(tt('ro', 'integ.shop.label'))
    await expect(mine.page.getByTestId('handoff')).toContainText(tt('ro', 'hand.note'))
    await expect(mine.page.getByTestId('handoff-button')).toHaveText(tt('ro', 'hand.button'))
    await mine.page.getByTestId('handoff-button').click()
    await expect(mine.page).toHaveURL(new RegExp(`/bilet/${mine.barcode}$`))

    // the token went in a posted form, never in an address, and the address carries no e-mail either
    expect(posted, 'the hand-off form was posted').not.toBeNull()
    const form = new URLSearchParams(posted!.body)
    const token = form.get('jeton') as string
    expect(token.split('.')).toHaveLength(3)
    expect(new URL(posted!.url).search).toBe('')
    expect(form.get('inapoi')).toBe(`/bilet/${mine.barcode}`)
    for (const url of visited) {
      expect(url).not.toContain(token)
      expect(url).not.toContain(encodeURIComponent(email))
      expect(url).not.toContain(email)
    }
    expect(Buffer.from(token.split('.')[1], 'base64url').toString('utf8')).not.toContain('@')

    // the browser now holds a Scena client session for that buyer
    const secret = process.env.E2E_SESSION_SECRET ?? ''
    const cookie = (await mine.context.cookies()).find((c) => c.name === ROLE_COOKIE)
    expect(cookie, 'a role cookie was set').toBeDefined()
    expect(cookie!.httpOnly).toBe(true)
    expect(await verifyRoleSession(secret, cookie!.value, Math.floor(Date.now() / 1000))).toEqual({ role: 'client', sub: clientSub(email) })
    expect(problems.console, problems.console.join('\n')).toEqual([])

    // and that session alone (no password at all) opens this buyer's ticket and order, and not another's, and not the console
    const client = await freshContext(browser)
    await client.addCookies([{ name: ROLE_COOKIE, value: cookie!.value, url: BASE }])
    const view = await client.newPage()
    for (const path of [`/bilet/${mine.barcode}`, `/comanda/${mine.order}`]) {
      await view.goto(path)
      await expect(view.getByTestId('not-found'), path).toHaveCount(0)
      await expect(view.locator('main:visible').first()).toContainText(path.startsWith('/bilet') ? mine.barcode : mine.order)
    }
    // a page that is not this buyer's does not exist for the session (the shell answers 200 and streams the not-found view)
    for (const path of [`/bilet/${other.barcode}`, `/comanda/${other.order}`]) {
      await view.goto(path)
      await expect(view.getByTestId('not-found'), path).toBeVisible()
    }
    expect((await client.request.get('/consola/integrare', { maxRedirects: 0, failOnStatusCode: false })).status()).toBe(403)
    await client.close()
    await mine.context.close()
  })

  test('același link a doua oară este refuzat, în română și în engleză, și un GET nu face nimic', async ({ browser }) => {
    const mine = await buy(browser, `reluare-${Date.now()}@example.test`)
    let body = ''
    mine.page.on('request', (r) => {
      if (r.method() === 'POST' && new URL(r.url()).pathname === '/intra/platforma') body = r.postData() ?? ''
    })
    await mine.page.goto(`/comanda/${mine.order}`)
    await mine.page.getByTestId('handoff-button').click()
    await expect(mine.page).toHaveURL(new RegExp(`/bilet/${mine.barcode}$`))
    const token = new URLSearchParams(body).get('jeton') as string
    await mine.context.close()

    for (const lang of ['ro', 'en'] as Lang[]) {
      const context = await freshContext(browser)
      await context.addCookies([{ name: 'scena_lang', value: lang, url: BASE }])
      const page = await context.newPage()
      await postHandoff(page, { jeton: token, inapoi: `/bilet/${mine.barcode}` })
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(tt(lang, 'hand.refuse.used.title'))
      await expect(page.locator('body')).toContainText(tt(lang, 'hand.refuse.used.body'))
      expect(await page.locator('body').innerText()).not.toMatch(NO_DASH)
      if (lang === 'en') expect(await page.locator('body').innerText()).not.toMatch(/[ăâîșțĂÂÎȘȚ]/)
      expect((await context.cookies()).find((c) => c.name === ROLE_COOKIE)).toBeUndefined()
      await context.close()
    }

    // a signature that is wrong, a link opened from the address bar
    const context = await freshContext(browser)
    const bad = await context.request.post('/intra/platforma', { form: { jeton: `${token.slice(0, -2)}xx` }, maxRedirects: 0, failOnStatusCode: false })
    expect(bad.status()).toBe(403)
    expect(bad.headers()['set-cookie']).toBeUndefined()
    const page = await context.newPage()
    const opened = await page.goto(`/intra/platforma?jeton=${encodeURIComponent(token)}`)
    expect(opened?.status()).toBe(405)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(tt('ro', 'hand.refuse.method.title'))
    expect((await context.cookies()).find((c) => c.name === ROLE_COOKIE)).toBeUndefined()
    await context.close()
  })

  test('pagina de comandă în engleză: butonul și nota sunt în limba paginii', async ({ browser }) => {
    const mine = await buy(browser, `en-${Date.now()}@example.test`)
    await mine.context.addCookies([{ name: 'scena_lang', value: 'en', url: BASE }])
    await mine.page.goto(`/comanda/${mine.order}`)
    await expect(mine.page.getByTestId('handoff-button')).toHaveText(tt('en', 'hand.button'))
    await expect(mine.page.getByTestId('handoff')).toContainText(tt('en', 'hand.note'))
    await mine.context.addCookies([{ name: 'scena_lang', value: 'ro', url: BASE }])
    await mine.context.close()
  })
})
