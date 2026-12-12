import { expect, test, type Page } from './base'
import { funnel, main, roleContext, clientSub, answerCheckout } from './helpers'

async function trackedPath(page: Page): Promise<string> {
  await page.goto('/consola/studio')
  const href = await page.getByRole('link', { name: /^\/c\/[a-z0-9]+$/ }).first().getAttribute('href')
  expect(href).toMatch(/^\/c\/[a-z0-9]+$/)
  return href as string
}

async function buy(page: Page, email: string): Promise<void> {
  await page.getByRole('button', { name: /^Adaugă în coș/ }).first().click()
  await expect(page.getByRole('link', { name: /^Coș, 1/ })).toBeVisible()
  await page.goto('/cos')
  await page.getByRole('textbox', { name: 'E-mail pentru bilete' }).fill(email)
  await answerCheckout(page)
  await page.getByRole('button', { name: 'Continuă spre plată' }).click()
  await page.getByRole('button', { name: 'Plătește (simulat)' }).click()
  await expect(page).toHaveURL(/\/comanda\/SCN-\d+/)
}

test.describe('11. Bucla: de la clip la comandă', () => {
  test('o sesiune nouă prin linkul urmărit adaugă exact una la fiecare treaptă, niciodată peste 100%', async ({ page, browser }) => {
    const code = await trackedPath(page)
    const before = await funnel(page)
    const buyer = await roleContext(browser, { role: 'client', sub: clientSub('bucla@example.test') })
    const visitor = await buyer.newPage()
    const landed = await visitor.goto(code)
    expect(landed?.status()).toBe(200)
    await expect(visitor).toHaveURL(/\/magazin/)
    // the same session opening the link again, or making a second cart, is still one session
    await visitor.goto(code)
    await buy(visitor, 'bucla@example.test')
    const after = await funnel(page)
    expect(after['Deschideri'] - before['Deschideri']).toBe(1)
    expect(after['Adăugări în coș'] - before['Adăugări în coș']).toBe(1)
    expect(after['Comenzi aduse'] - before['Comenzi aduse']).toBe(1)
    expect(after['Comenzi aduse']).toBeLessThanOrEqual(after['Adăugări în coș'])
    expect(after['Adăugări în coș']).toBeLessThanOrEqual(after['Deschideri'])
    // no percentage of the step-by-step list goes over 100
    const percents = await main(page).locator('li strong').allInnerTexts()
    const numeric = percents.filter((p) => /%$/.test(p)).map((p) => Number(p.replace('%', '').replace(',', '.')))
    expect(numeric.length).toBeGreaterThan(0)
    for (const n of numeric) expect(n).toBeLessThanOrEqual(100)
    await buyer.close()
  })

  test('un fan înscris în campanie, cu linkul lui, ajunge în clasament, iar șeful îi acordă avantajul', async ({ page, browser }) => {
    // the approved clip is tied to the campaign
    await page.goto('/consola/studio')
    await page.getByRole('button', { name: 'Leagă de campanie' }).click()
    await expect(page.getByText(/legat de campanie|Legat de campanie|Material oficial/).first()).toBeVisible()
    // the fan enrols
    await page.goto('/campanii/campaign%3Abeach-please-2027-clipuri/inscriere')
    await page.getByRole('textbox', { name: 'Cum să te numim în clasament' }).fill('FanE2E')
    await page.getByRole('textbox', { name: 'E-mail' }).fill('fan-e2e@example.test')
    await page.getByRole('spinbutton', { name: /Anul nașterii/ }).fill('1995')
    await page.getByRole('checkbox').check()
    await page.getByRole('button', { name: 'Înscrie-mă' }).click()
    await expect(page.getByText('Ești înscris ca')).toBeVisible()
    await page.getByRole('link', { name: 'Pagina ta de participant' }).click()
    await page.getByRole('button', { name: 'Ia-mi linkul' }).click()
    const link = page.getByRole('region', { name: 'Clipuri oficiale, cu linkul tău' }).getByRole('link', { name: /^\/c\// })
    await expect(link).toBeVisible()
    const personal = (await link.getAttribute('href')) as string

    const buyer = await roleContext(browser, { role: 'client', sub: clientSub('perk@example.test') })
    const visitor = await buyer.newPage()
    await visitor.goto(personal)
    await buy(visitor, 'perk@example.test')
    await buyer.close()

    await page.goto('/consola/bucla')
    const ranking = page.getByRole('table', { name: 'Fanii care au adus comenzi' })
    const row = ranking.getByRole('row', { name: /FanE2E/ })
    await expect(row).toContainText('propus, așteaptă un om')
    await row.getByRole('button', { name: 'Acordă avantajul' }).click()
    await expect(ranking.getByRole('row', { name: /FanE2E/ })).toContainText(/acordat/i)
    await expect(ranking.getByRole('row', { name: /FanE2E/ }).getByRole('button', { name: 'Acordă avantajul' })).toHaveCount(0)
  })
})
