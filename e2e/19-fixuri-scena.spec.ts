import { expect, test, type Page } from './base'
import { addFirstTicket, clientSub, freshContext, main, PASSWORD, roleContext, setLang, watch, answerCheckout } from './helpers'
import { tt, type Lang } from './t'

const lei = (text: string): number => Number(text.replace(/[^\d,]/g, '').replace(',', '.'))
/** The amount on the line of a summary list that starts with `label` (the `dd` that follows its `dt`). */
const line = (page: Page, label: string) =>
  main(page).locator('dt').filter({ hasText: new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }).first().locator('xpath=following-sibling::dd[1]')

for (const lang of ['ro', 'en'] as Lang[]) {
  test.describe(`19. Cupon (${lang.toUpperCase()})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/start')
      await setLang(page, lang === 'ro' ? 'RO' : 'EN')
    })
    test.afterEach(async ({ page }) => {
      await page.goto('/start')
      await setLang(page, 'RO')
    })

    test('un cupon scade totalul în coș, la plata simulată și pe confirmare; un cod necunoscut sau expirat nu schimbă nimic', async ({ page }) => {
      const problems = watch(page)
      await addFirstTicket(page)
      await page.goto('/cos')
      const total = () => line(page, tt(lang, 'cf.cart.total'))
      const before = lei(await total().last().innerText())

      // the demo codes are shown, and said to be demo
      await expect(page.getByTestId('coupon-demo')).toContainText('SCENA20')
      await expect(page.getByTestId('coupon-demo')).toContainText('ANDRU27')
      await expect(page.getByTestId('coupon-demo')).toContainText('BONUS50')
      await expect(page.getByTestId('coupon-demo')).not.toContainText('VARA25')
      await expect(page.getByText(/nu dă reducere|gives no discount/)).toHaveCount(0)

      // unknown and expired: a clear message, nothing changes
      const code = page.getByRole('textbox', { name: tt(lang, 'cf.coupon.label') })
      await code.fill('NUEXISTA')
      await page.getByRole('button', { name: tt(lang, 'cf.coupon.apply') }).click()
      await expect(page.locator('#err-cupon')).toHaveText(lang === 'ro' ? 'Codul NUEXISTA nu există.' : 'The code NUEXISTA does not exist.')
      await code.fill('VARA25')
      await page.getByRole('button', { name: tt(lang, 'cf.coupon.apply') }).click()
      await expect(page.locator('#err-cupon')).toHaveText(lang === 'ro' ? 'Codul VARA25 a expirat.' : 'The code VARA25 has expired.')
      await expect(page.getByTestId('coupon-applied')).toHaveCount(0)
      expect(lei(await total().last().innerText())).toBe(before)

      // a real one
      await code.fill('scena20')
      await page.getByRole('button', { name: tt(lang, 'cf.coupon.apply') }).click()
      await expect(page.getByTestId('coupon-applied')).toContainText('SCENA20')
      const discount = line(page, tt(lang, 'cf.cart.discount', { code: 'SCENA20' }))
      await expect(discount).toBeVisible()
      const off = lei(await discount.innerText())
      const after = lei(await total().last().innerText())
      expect(off).toBeGreaterThan(0)
      expect(after).toBeCloseTo(before - off, 2)
      expect(after).toBeLessThan(before)

      // the payment page and the confirmation show the same reduced total
      await page.getByRole('textbox', { name: tt(lang, 'cf.co.email') }).fill(`cupon-${lang}@example.test`)
      await answerCheckout(page)
      await page.getByRole('button', { name: tt(lang, 'cf.co.continue') }).click()
      await expect(page).toHaveURL(/\/plata-simulata/)
      expect(lei(await total().last().innerText())).toBeCloseTo(after, 2)
      await page.getByRole('button', { name: tt(lang, 'cf.pay.btn') }).click()
      await expect(page).toHaveURL(/\/comanda\/SCN-\d+/)
      expect(lei(await total().last().innerText())).toBeCloseTo(after, 2)
      expect(lei(await line(page, tt(lang, 'cf.cart.discount', { code: 'SCENA20' })).innerText())).toBeCloseTo(off, 2)
      expect(problems.console, problems.console.join('\n')).toEqual([])
    })
  })
}

test.describe('19. Plătește rata', () => {
  test('cumpărătorul plătește rata de pe biletul lui: se văd plătit, rămas și următoarea scadență, iar la ultima rată butonul dispare', async ({ page }) => {
    const problems = watch(page)
    await addFirstTicket(page)
    await page.goto('/cos')
    await page.getByRole('textbox', { name: tt('ro', 'cf.co.email') }).fill('rate-e2e@example.test')
    await page.locator('input[name="installments"]:not([value="1"])').first().check()
    const n = Number(await page.locator('input[name="installments"]:checked').getAttribute('value'))
    expect(n).toBeGreaterThanOrEqual(2)
    await answerCheckout(page)
    await page.getByRole('button', { name: tt('ro', 'cf.co.continue') }).click()
    await page.getByRole('button', { name: tt('ro', 'cf.pay.btn') }).click()
    await expect(page).toHaveURL(/\/comanda\/SCN-\d+/)
    await page.getByRole('link', { name: tt('ro', 'cf.or.myTicket') }).first().click()
    await expect(page).toHaveURL(/\/bilet\/[A-Z0-9]+$/)

    const plan = page.locator('[aria-labelledby="rate"]')
    await expect(plan).toContainText(tt('ro', 'tk.plan.paid', { paid: 1, count: n, total: '' }).split(' Totalul')[0])
    await expect(plan.getByTestId('plan-sums')).toContainText('Rămas de plătit')
    const paidBefore = lei((await plan.getByTestId('plan-sums').innerText()).split('Plătit:')[1].split('.')[0].replace(/\./g, ''))
    await expect(plan.getByText(tt('ro', 'tk.plan.sim'))).toBeVisible()

    for (let k = 2; k <= n; k++) {
      await plan.getByTestId('pay-installment').click()
      await expect(plan.getByTestId('installment-paid')).toContainText(`Rata ${k} este plătită (simulat)`)
      await expect(plan).toContainText(tt('ro', 'tk.plan.paid', { paid: k, count: n, total: '' }).split(' Totalul')[0])
    }
    // the plan is complete: it says so, nothing is left, the button is gone and the confirmation stays
    await expect(plan.getByTestId('pay-installment')).toHaveCount(0)
    await expect(plan).toContainText(tt('ro', 'tk.plan.complete'))
    await expect(plan.getByTestId('installment-paid')).toContainText(tt('ro', 'tk.plan.doneAll', { n }))
    const left = (await plan.getByTestId('plan-sums').innerText()).split('Rămas de plătit:')[1]
    expect(lei(left.replace(/\./g, ''))).toBe(0)
    expect(paidBefore).toBeGreaterThan(0)
    await page.reload()
    await expect(plan.getByTestId('pay-installment')).toHaveCount(0)
    expect(problems.console, problems.console.join('\n')).toEqual([])
  })

  test('sesiunea de client a cumpărătorului plătește rata; pagina nu există pentru sesiunea altui cumpărător', async ({ page, browser }) => {
    await addFirstTicket(page)
    await page.goto('/cos')
    await page.getByRole('textbox', { name: tt('ro', 'cf.co.email') }).fill('rate-alt@example.test')
    await page.locator('input[name="installments"]:not([value="1"])').first().check()
    await answerCheckout(page)
    await page.getByRole('button', { name: tt('ro', 'cf.co.continue') }).click()
    await page.getByRole('button', { name: tt('ro', 'cf.pay.btn') }).click()
    await expect(page).toHaveURL(/\/comanda\/SCN-\d+/)
    await page.getByRole('link', { name: tt('ro', 'cf.or.myTicket') }).first().click()
    await expect(page).toHaveURL(/\/bilet\/[A-Z0-9]+$/)
    const path = new URL(page.url()).pathname

    const other = await roleContext(browser, { role: 'client', sub: clientSub('altcineva@example.test') })
    const op = await other.newPage()
    await op.goto(path)
    await op.waitForLoadState('networkidle')
    await expect(op.getByTestId('ticket-code')).toHaveCount(0)
    await expect(op.locator('[aria-labelledby="rate"]')).toHaveCount(0)
    await expect(op.getByTestId('pay-installment')).toHaveCount(0)
    await other.close()

    const buyer = await roleContext(browser, { role: 'client', sub: clientSub('rate-alt@example.test') })
    const bp = await buyer.newPage()
    await bp.goto(path)
    const plan = bp.locator('[aria-labelledby="rate"]')
    await expect(plan.getByTestId('pay-installment')).toBeVisible()
    await plan.getByTestId('pay-installment').click()
    await expect(plan.getByTestId('installment-paid')).toContainText('Rata 2 este plătită (simulat)')
    await buyer.close()
  })
})

test.describe('19. Programul, într-o singură poveste', () => {
  test('/program, pagina unui artist și Event Control spun ce ediție arată și ce e inventat', async ({ page }) => {
    const problems = watch(page)
    await page.goto('/program')
    const sub = main(page)
    await expect(sub).toContainText(tt('ro', 'pg.prog.sub').slice(0, 60))
    await expect(sub).toContainText('2027')
    await expect(sub).toContainText('inventate')
    // every slot is marked as a made-up act and every day carries its year
    const slots = page.locator('[data-testid^="slot-slot:"]')
    expect(await slots.count()).toBeGreaterThan(0)
    expect(await page.getByTestId('slot-demo').count()).toBe(await slots.count())
    for (const h of await main(page).locator('h2').allInnerTexts()) expect(h).toMatch(/2027$/)

    await page.goto('/artist/duo-umbrela-rosie')
    await expect(page.getByTestId('artist-edition')).toContainText('2027')
    await expect(page.getByTestId('artist-edition')).toContainText('2026')
    await expect(page.getByTestId('artist-edition')).toContainText('inventat')

    await page.goto('/control')
    await expect(page.getByTestId('control-map')).toBeVisible({ timeout: 90_000 })
    await expect(main(page)).toContainText(/program reluat, ediția 2026/)
    // no real act of the 2026 line-up appears on the demo pages
    await page.goto('/program')
    for (const real of ['Alex Velea', 'Playboi Carti', 'Erika Isac']) await expect(main(page)).not.toContainText(real)
    expect(problems.console.filter((m) => !/WebGL|GL Driver|THREE|preloaded/i.test(m)), problems.console.join('\n')).toEqual([])
  })
})

test.describe('19. Invitația prin link, pentru un prieten fără sesiune', () => {
  test('linkul trece prin /parola și invitația ajunge la pagina de intrare', async ({ browser, page }) => {
    // the owner's session has no fan yet: enter as one to get a personal link
    await page.goto('/frontrow/intra')
    await page.locator('input[name="name"]').fill(`Invitator ${Date.now() % 100_000}`)
    await page.getByRole('button', { name: tt('ro', 'fr.enter.go'), exact: true }).click()
    await page.getByRole('link', { name: tt('ro', 'fr.enter.codeGo') }).click()
    const link = (await page.getByTestId('ref-link').innerText()).trim()
    const code = link.split('/').pop() as string

    const ctx = await freshContext(browser)
    const friend = await ctx.newPage()
    await friend.goto(`/frontrow/r/${code}`)
    await expect(friend).toHaveURL(/\/parola\?inapoi=%2Ffrontrow%2Fr%2F/)
    await friend.locator('input[name="parola"]').fill(PASSWORD)
    await friend.locator('input[name="parola"]').press('Enter')
    await expect(friend).toHaveURL(/\/frontrow\/intra$/)
    await expect(friend.getByTestId('invited')).toBeVisible()
    await ctx.close()
  })
})
