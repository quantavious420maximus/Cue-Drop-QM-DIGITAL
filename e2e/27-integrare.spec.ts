import { expect, test, type Browser, type Page } from './base'
import { INGEST_KEY, clientSub, main, roleContext, watch, answerCheckout } from './helpers'
import { tt, type Key, type Lang } from './t'

const ORG = { role: 'organizator', sub: '-' } as const
const PHONE = { width: 390, height: 844 }
const DESKTOP = { width: 1280, height: 720 }
const NO_DASH = /[—–]/

/** A screenshot into docs/screens/integrare, only when asked for (E2E_SHOTS=1), after the page's fade-in has finished. */
async function shot(page: Page, name: string, fullPage = true): Promise<void> {
  if (process.env.E2E_SHOTS !== '1') return
  await page.waitForTimeout(900)
  await page.screenshot({ path: `docs/screens/integrare/${name}.png`, fullPage })
}

/** The language of the next page loads: the cookie the language switch writes (the switch itself is covered by the other journeys, and is not in the phone's row). */
async function lang(page: Page, l: Lang): Promise<void> {
  await page.context().addCookies([{ name: 'scena_lang', value: l, url: process.env.E2E_BASE_URL ?? 'http://localhost' }])
}

const fits = (page: Page): Promise<boolean> => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
const headers = (producer: string, key: string) => ({ 'x-scena-producer': producer, authorization: `Bearer ${key}`, 'content-type': 'application/json' })

/** The numbers of a row of the table "what comes from your platform", by the words of the language: `In the mirror: N (stand-in M, platform P)`. */
async function mirrorOf(page: Page, row: 'orders' | 'tickets', lang: Lang): Promise<{ total: number; standIn: number; platform: number }> {
  const text = await page.getByTestId(`integ-row-${row}`).innerText()
  const m = (lang === 'ro' ? /În oglindă: ([\d.,]+) \(stand-in ([\d.,]+), platformă ([\d.,]+)\)/ : /In the mirror: ([\d.,]+) \(stand-in ([\d.,]+), platform ([\d.,]+)\)/).exec(text)
  expect(m, `the mirror line of ${row}: ${text}`).not.toBeNull()
  const n = (s: string): number => Number(s.replace(/\D/g, ''))
  return { total: n(m![1]), standIn: n(m![2]), platform: n(m![3]) }
}
const receivedTotal = async (page: Page): Promise<number> => Number((await page.getByTestId('integ-recent-total').innerText()).replace(/\D/g, '') || '0')

async function buyOne(browser: Browser): Promise<void> {
  const context = await browser.newContext({ storageState: 'e2e-results/owner.json', baseURL: process.env.E2E_BASE_URL })
  const page = await context.newPage()
  await page.goto('/magazin')
  await page.getByRole('button', { name: /^(Adaugă în coș|Add to cart)/ }).first().click()
  await expect(page.getByRole('link', { name: /^(Coș|Cart), 1/ })).toBeVisible()
  await page.goto('/cos')
  await page.getByRole('textbox', { name: 'E-mail pentru bilete' }).fill('integrare@example.test')
  await answerCheckout(page)
  await page.getByRole('button', { name: 'Continuă spre plată' }).click()
  await page.getByRole('button', { name: 'Plătește (simulat)' }).click()
  await expect(page).toHaveURL(/\/comanda\/SCN-\d+/)
  await expect(page.getByTestId('shop-stand-in')).toBeVisible()
  await context.close()
}

test.describe('27. Integrare: povestea pe ecran', () => {
  test.afterEach(async ({ page }) => {
    await lang(page, 'ro')
  })

  test('pagina Integrare, în română: cinci părți, ce e stand-in și ce nu e conectat, fără cifre pe care nu le are', async ({ page }) => {
    const problems = watch(page)
    await page.setViewportSize(DESKTOP)
    await lang(page, 'ro')
    await page.goto('/consola/integrare')
    await expect(page.getByRole('heading', { level: 1, name: tt('ro', 'integ.title') })).toBeVisible()
    for (const id of ['flow', 'from', 'adds', 'standin', 'not', 'outbox', 'recent']) await expect(page.getByTestId(`integ-section-${id}`)).toBeVisible()
    // the road in three boxes
    for (const id of ['platform', 'door', 'scena']) await expect(page.getByTestId(`integ-flow-${id}`)).toBeVisible()
    await expect(page.getByTestId('integ-flow-door')).toContainText('/api/ingest/events')
    // what is a stand-in and what is not connected, said on the rows
    for (const row of ['catalog', 'orders', 'tickets']) await expect(page.getByTestId(`integ-row-${row}`)).toContainText(tt('ro', 'integ.st.standin'))
    await expect(page.getByTestId('integ-row-identity')).toContainText(tt('ro', 'integ.st.standin'))
    await expect(page.getByTestId('integ-row-identity')).toContainText(tt('ro', 'integ.row.identity.how'))
    await expect(page.getByTestId('integ-standin-on')).toHaveText(tt('ro', 'integ.top.standin'))
    await expect(page.getByTestId('integ-not').getByText(tt('ro', 'integ.st.notconnected'), { exact: true })).toHaveCount(5)
    await expect(page.getByTestId('integ-not')).toContainText(tt('ro', 'integ.not.platform'))
    // the page is of the organiser and the owner, and the demo banner stays
    await expect(page.locator('[data-demo-banner]')).toBeVisible()
    // the numbers are the ones of the store: the port counts match the line that sums them up, and the empty parts say they are empty
    const port = await page.getByTestId('integ-port').innerText()
    const ports = /Produse: ([\d.]+)\. Comenzi: ([\d.]+)\. Bilete: ([\d.]+)\./.exec(port)
    expect(ports, port).not.toBeNull()
    const rowOrders = await page.getByTestId('integ-row-orders').innerText()
    expect(rowOrders).toContain(`În stand-in, prin port: ${ports![2]}`)
    const rowTickets = await page.getByTestId('integ-row-tickets').innerText()
    expect(rowTickets).toContain(`În stand-in, prin port: ${ports![3]}`)
    for (const type of ['grant_ticket', 'issue_coupon', 'open_refund_case']) await expect(page.getByTestId(`integ-outbox-count-${type}`)).toContainText(tt('ro', 'integ.out.count', { n: '0' }))
    const text = await main(page).innerText()
    expect(text).not.toMatch(NO_DASH)
    expect(await fits(page)).toBe(true)
    await shot(page, '01-integrare-desktop-ro')
    expect(problems.console, problems.console.join('\n')).toEqual([])
  })

  test('aceeași pagină în engleză: titlul, etichetele și nicio diacritică românească în text', async ({ page }) => {
    await page.setViewportSize(DESKTOP)
    await lang(page, 'en')
    await page.goto('/consola/integrare')
    await expect(page.getByRole('heading', { level: 1, name: tt('en', 'integ.title') })).toBeVisible()
    await expect(page.getByTestId('integ-row-orders')).toContainText(tt('en', 'integ.st.standin'))
    await expect(page.getByTestId('integ-row-identity')).toContainText(tt('en', 'integ.st.standin'))
    await expect(page.getByTestId('integ-row-identity')).toContainText(tt('en', 'integ.row.identity.how'))
    await expect(page.getByTestId('integ-platform')).toHaveText(tt('en', 'integ.top.off'))
    await expect(page.getByTestId('integ-section-outbox')).toContainText(tt('en', 'integ.out.type.grant_ticket'))
    const text = await main(page).innerText()
    expect(text).not.toMatch(/[ăâîșțĂÂÎȘȚ]/)
    expect(text).not.toMatch(NO_DASH)
    await shot(page, '02-integrare-desktop-en')
  })

  test('pe telefon (390x844), în română și în engleză, fără derulare pe orizontală', async ({ page }) => {
    await page.setViewportSize(PHONE)
    await lang(page, 'ro')
    await page.goto('/consola/integrare')
    await expect(page.getByTestId('integrare')).toBeVisible()
    expect(await fits(page), 'RO overflows horizontally').toBe(true)
    await shot(page, '03-integrare-telefon-ro')
    await lang(page, 'en')
    await page.reload()
    await expect(page.getByRole('heading', { level: 1, name: tt('en', 'integ.title') })).toBeVisible()
    expect(await fits(page), 'EN overflows horizontally').toBe(true)
    await shot(page, '04-integrare-telefon-en')
  })

  test('drumul întreg: o comandă din magazin ajunge prin ușă în oglindă, una de la „platformă” la fel, iar „Surse de date” arată ultimul eveniment', async ({ page, browser, request }) => {
    test.setTimeout(240_000)
    await page.setViewportSize(DESKTOP)
    await lang(page, 'ro')
    await page.goto('/consola/integrare')
    await expect(page.getByTestId('integ-platform')).toHaveText(tt('ro', 'integ.top.off'))
    const before = { orders: await mirrorOf(page, 'orders', 'ro'), total: await receivedTotal(page) }

    // the shop buys, the demo emitter tells the door about it (the stand-in announces itself as demo-emitter)
    await buyOne(browser)
    expect((await page.request.post('/api/regie/emitator', { data: { action: 'start' } })).ok()).toBe(true)
    const tick = await page.request.post('/api/regie/emitator', { data: { action: 'tick' } })
    expect(tick.ok(), await tick.text()).toBe(true)
    expect((await page.request.post('/api/regie/emitator', { data: { action: 'stop' } })).ok()).toBe(true)

    await page.goto('/consola/integrare')
    const afterShop = await mirrorOf(page, 'orders', 'ro')
    expect(afterShop.standIn).toBeGreaterThan(before.orders.standIn)
    expect(afterShop.platform).toBe(0)
    expect(await receivedTotal(page)).toBeGreaterThan(before.total)
    await expect(page.getByTestId('integ-recent-list')).toContainText(tt('ro', 'integ.recent.from.standin'))
    await expect(page.getByTestId('integ-recent-list')).toContainText(tt('ro', 'integ.recent.kind.order_placed'))
    // still no platform: a stand-in is not one
    await expect(page.getByTestId('integ-platform')).toHaveText(tt('ro', 'integ.top.off'))

    // a platform tells the same door, with its own producer key
    const ref = `E2E-PLAT-${Date.now()}`
    const order = { id: `e2e-integ-${Date.now()}`, source: 'ticketing', kind: 'order_placed', ts: new Date().toISOString(), order_ref: ref, customer_ref: 'c'.repeat(40), total: 12900, lines: [{ sku: 'bilet-demo', qty: 1 }] }
    const sent = await request.post('/api/ingest/events', { headers: headers('ticketing', INGEST_KEY), data: { events: [order] } })
    expect(sent.status(), await sent.text()).toBe(200)
    expect((await sent.json()).accepted).toBe(1)
    await page.goto('/consola/integrare')
    const afterPlatform = await mirrorOf(page, 'orders', 'ro')
    expect(afterPlatform.platform).toBe(1)
    expect(afterPlatform.total).toBe(afterShop.total + 1)
    await expect(page.getByTestId('integ-platform')).toHaveText(tt('ro', 'integ.top.on'))
    await expect(page.getByTestId('integ-recent-list')).toContainText(ref)
    await expect(page.getByTestId('integ-recent-list')).toContainText('Platformă: ticketing')
    await expect(page.getByTestId('integ-kind-order_placed')).toContainText(String(afterPlatform.total))
    await shot(page, '05-integrare-cu-evenimente-ro')

    // „Surse de date”: the last event of the platform producer is read from the mirror, no longer „niciodată”
    await page.goto('/consola/surse')
    const row = page.getByTestId('producer-ticketing')
    await expect(row).toContainText('acum')
    await expect(row).not.toContainText('niciodată')
    await page.getByTestId('producer-ticketing').scrollIntoViewIfNeeded()
    await shot(page, '06-surse-ultimul-eveniment', false)
  })

  test('meniul are cinci grupuri: Command Center deschis, restul pliate, nicio cale redenumită, grupul paginii curente se deschide singur', async ({ page }) => {
    await page.setViewportSize(DESKTOP)
    await lang(page, 'ro')
    await page.goto('/consola/qm')
    const sidebar = page.getByTestId('app-sidebar')
    const ids = ['acum', 'oameni', 'bani', 'vanzari', 'fani'] as const
    for (const id of ids) await expect(sidebar.getByTestId(`nav-group-btn-${id}`)).toHaveText(tt('ro', `nav.group.${id}` as Key))
    const tabs = page.getByTestId('section-nav')
    await expect(sidebar.getByRole('link', { name: 'Setări', exact: true })).toHaveAttribute('aria-current', 'page')
    await expect(tabs.getByRole('link', { name: 'Jurnal QM', exact: true })).toHaveAttribute('aria-current', 'page')
    await expect(sidebar.locator('.ds-sidebar-group a')).toHaveCount(18)
    await expect(sidebar.locator('a[href="/consola/poarta"]')).toHaveCount(0)
    await expect(sidebar.locator('a[href="/consola/bilete"]')).toHaveCount(1)
    // a click opens a folded group and a second click folds it again
    await sidebar.getByTestId('nav-group-btn-bani').click()
    await expect(sidebar.getByRole('link', { name: 'Dashboard financiar', exact: true })).toBeVisible()
    await sidebar.getByTestId('nav-group-btn-bani').click()
    await expect(sidebar.getByRole('link', { name: 'Dashboard financiar', exact: true })).toBeHidden()
    await shot(page, '07-meniu-grupuri-ro', false)
    // „Integrare” leads to the page, and the old page of the contract is where it was
    await tabs.getByRole('link', { name: 'Integrări', exact: true }).click()
    await expect(page).toHaveURL(/\/consola\/integrare$/)
    await expect(tabs.getByRole('link', { name: 'Integrări', exact: true })).toHaveAttribute('aria-current', 'page')
    await page.getByTestId('integ-surse-link').click()
    await expect(page).toHaveURL(/\/consola\/surse$/)
    // in English
    await lang(page, 'en')
    await page.goto('/consola/frontrow')
    const sidebarEn = page.locator('[data-testid="app-sidebar"]:visible')
    for (const id of ids) await expect(sidebarEn.getByTestId(`nav-group-btn-${id}`)).toHaveText(tt('en', `nav.group.${id}` as Key))
    await expect(sidebarEn.getByRole('link', { name: 'FrontRow', exact: true })).toHaveAttribute('aria-current', 'page')
    await shot(page, '08-meniu-grupuri-en', false)
  })

  test('pe telefon meniul e o bară de jos cu trei locuri și „Mai mult”, care deschide aceleași grupuri într-o foaie', async ({ page }) => {
    await page.setViewportSize(PHONE)
    await lang(page, 'ro')
    await page.goto('/consola/qm')
    // the sidebar is only its brand row on a phone: the folding headings and the links are not drawn there
    const sidebar = page.getByTestId('app-sidebar')
    await expect(sidebar.getByTestId('nav-group-btn-bani')).toBeHidden()
    await expect(sidebar.getByRole('link', { name: 'Dashboard financiar', exact: true })).toBeHidden()
    // the tab bar: the first three links of Command Center and „Mai mult”; the page is none of the three, so „Mai mult” is the marked one
    const bar = page.getByTestId('mobile-nav')
    await expect(bar).toBeVisible()
    await expect(bar.getByRole('link')).toHaveText(['Control', 'Alerte', 'Mesaje'])
    const more = bar.getByTestId('mobile-more')
    await expect(more).toHaveText(tt('ro', 'nav.more'))
    await expect(more).toHaveAttribute('data-current', 'true')
    expect(await fits(page)).toBe(true)
    // „Mai mult” opens the whole menu: the five groups with their headings, the tools and the language
    await more.click()
    const sheet = page.getByTestId('mobile-sheet')
    await expect(sheet).toBeVisible()
    for (const id of ['acum', 'oameni', 'bani', 'vanzari', 'fani'] as const) await expect(sheet.getByTestId(`mnav-group-btn-${id}`)).toHaveText(tt('ro', `nav.group.${id}` as Key))
    // the group of the page is open and the page is marked; a folded group opens on a tap, and every link is reachable
    await expect(sheet.getByRole('link', { name: 'Setări', exact: true })).toHaveAttribute('aria-current', 'page')
    await expect(sheet.getByRole('link', { name: 'Integrări', exact: true })).toHaveCount(0)
    await expect(sheet.getByRole('link', { name: 'Dashboard financiar', exact: true })).toBeHidden()
    await sheet.getByTestId('mnav-group-btn-bani').click()
    await expect(sheet.getByRole('link', { name: 'Dashboard financiar', exact: true })).toBeVisible()
    await expect(sheet.getByRole('link', { name: 'Presentation Mode', exact: true })).toBeVisible()
    await expect(sheet.getByRole('radio', { name: 'EN', exact: true })).toBeVisible()
    expect(await fits(page)).toBe(true)
    // Escape closes it; a link closes it too and takes you there, where its tab is the marked one
    await page.keyboard.press('Escape')
    await expect(sheet).toBeHidden()
    await more.click()
    await sheet.getByRole('link', { name: 'Incidente & Alerte', exact: true }).click()
    await expect(page).toHaveURL(/\/consola\/semnale$/)
    await expect(sheet).toBeHidden()
    await expect(bar.getByRole('link', { name: 'Incidente & Alerte', exact: true })).toHaveAttribute('aria-current', 'page')
    await expect(more).not.toHaveAttribute('data-current', 'true')
    expect(await fits(page)).toBe(true)
  })

  test('magazinul stand-in poartă eticheta pe cele patru pagini, în română și în engleză', async ({ page, browser }) => {
    test.setTimeout(240_000)
    await page.setViewportSize(DESKTOP)
    await lang(page, 'ro')
    await page.goto('/magazin')
    const note = page.getByTestId('shop-stand-in')
    await expect(note).toBeVisible()
    await expect(note).toContainText(tt('ro', 'integ.shop.label'))
    await expect(note).toContainText(tt('ro', 'integ.shop.note'))
    await expect(note).toHaveAttribute('role', 'note')
    await shot(page, '09-magazin-eticheta-ro', false)
    await page.getByRole('button', { name: /^Adaugă în coș/ }).first().click()
    await expect(page.getByRole('link', { name: /^Coș, 1/ })).toBeVisible()
    await page.goto('/cos')
    await expect(page.getByTestId('shop-stand-in')).toContainText(tt('ro', 'integ.shop.label'))
    await page.getByRole('textbox', { name: 'E-mail pentru bilete' }).fill('eticheta@example.test')
    await answerCheckout(page)
    await page.getByRole('button', { name: 'Continuă spre plată' }).click()
    await expect(page).toHaveURL(/\/plata-simulata/)
    await expect(page.getByTestId('shop-stand-in')).toContainText(tt('ro', 'integ.shop.note'))
    await page.getByRole('button', { name: 'Plătește (simulat)' }).click()
    await expect(page).toHaveURL(/\/comanda\/SCN-\d+/)
    await expect(page.getByTestId('shop-stand-in')).toContainText(tt('ro', 'integ.shop.label'))
    await lang(page, 'en')
    await page.reload()
    await expect(page.getByTestId('shop-stand-in')).toContainText(tt('en', 'integ.shop.label'))
    await expect(page.getByTestId('shop-stand-in')).toContainText(tt('en', 'integ.shop.note'))
    await page.goto('/magazin')
    await expect(page.getByTestId('shop-stand-in')).toContainText(tt('en', 'integ.shop.note'))
    await shot(page, '10-magazin-eticheta-en', false)
    expect((await page.getByTestId('shop-stand-in').innerText()).match(NO_DASH)).toBeNull()
    // the demo banner is still there, and the label is not on a page that is not the shop
    await expect(page.locator('[data-demo-banner]')).toBeVisible()
    await page.goto('/start')
    await expect(page.getByTestId('shop-stand-in')).toHaveCount(0)
    await page.setViewportSize(PHONE)
    await page.goto('/magazin')
    expect(await fits(page), 'the shop overflows horizontally with the label').toBe(true)
    await shot(page, '11-magazin-eticheta-telefon-en', false)
    void browser
  })

  test('cine vede pagina: organizatorul da, un client nu', async ({ browser }) => {
    const org = await roleContext(browser, ORG)
    const op = await org.newPage()
    const ok = await op.goto('/consola/integrare')
    expect(ok?.status()).toBe(200)
    await expect(op.getByTestId('integrare')).toBeVisible()
    await org.close()
    const client = await roleContext(browser, { role: 'client', sub: clientSub('integrare@example.test') })
    const r = await client.request.get('/consola/integrare', { maxRedirects: 0, failOnStatusCode: false })
    expect(r.status()).toBe(403)
    await client.close()
  })
})
