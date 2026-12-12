import { expect, test } from './base'
import { addFirstTicket, main, setLang, watch, answerCheckout } from './helpers'
import { tt, type Lang } from './t'
import { qrSvg } from '../src/lib/qr'

for (const lang of ['ro', 'en'] as Lang[]) {
  test.describe(`2. Cumpărător (${lang.toUpperCase()})`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/start')
      await setLang(page, lang === 'ro' ? 'RO' : 'EN')
    })
    test.afterEach(async ({ page }) => {
      await page.goto('/start')
      await setLang(page, 'RO')
    })

    test('magazin, coș, plată simulată, confirmare, biletul și asistentul', async ({ page }) => {
      const problems = watch(page)
      await addFirstTicket(page)
      await page.goto('/cos')
      await expect(main(page).getByRole('heading', { level: 1 })).toHaveText(tt(lang, 'cf.cart.title'))
      await page.getByRole('textbox', { name: tt(lang, 'cf.co.email') }).fill(`cumparator-${lang}@example.test`)
      await answerCheckout(page)
      await page.getByRole('button', { name: tt(lang, 'cf.co.continue') }).click()
      await expect(page).toHaveURL(/\/plata-simulata/)
      await expect(page.getByText(tt(lang, 'cf.pp.sim'))).toBeVisible()
      await page.getByRole('button', { name: tt(lang, 'cf.pay.btn') }).click()
      await expect(page).toHaveURL(/\/comanda\/SCN-\d+/)
      await expect(main(page).getByRole('heading', { level: 1 })).toHaveText(tt(lang, 'cf.or.title'))
      await expect(page.getByText(tt(lang, 'cf.or.simulated'))).toBeVisible()
      await page.getByRole('link', { name: tt(lang, 'cf.or.myTicket') }).first().click()
      await expect(page).toHaveURL(/\/bilet\/[A-Z0-9]+$/)
      await expect(main(page).getByText(tt(lang, 'tk.eyebrow'), { exact: true })).toBeVisible()
      // the assistant answers from documents without any key
      await page.getByRole('button', { name: tt(lang, 'cf.ask.q6') }).click()
      await expect(page.getByRole('region', { name: /Întreabă|Ask/ }).getByText(lang === 'ro' ? /Transferul biletului nu e acoperit/ : /Transferring a ticket is not covered/)).toBeVisible({ timeout: 30_000 })
      // download is simulated
      await page.getByRole('button', { name: tt(lang, 'tk.download') }).click()
      await expect(page.getByText(tt(lang, 'tk.download.done'))).toBeVisible()
      expect(problems.console, problems.console.join('\n')).toEqual([])
    })
  })
}

test.describe('2. Cumpărător: codul QR pe biletul din pagină', () => {
  test('biletul arată un cod QR cu codul scris dedesubt, iar poarta primește același cod', async ({ page }) => {
    await addFirstTicket(page)
    await page.goto('/cos')
    await page.getByRole('textbox', { name: 'E-mail pentru bilete' }).fill('qr-bilet@example.test')
    await answerCheckout(page)
    await page.getByRole('button', { name: 'Continuă spre plată' }).click()
    await page.getByRole('button', { name: 'Plătește (simulat)' }).click()
    await page.getByRole('link', { name: 'Biletul meu' }).first().click()
    await expect(page).toHaveURL(/\/bilet\/[A-Z0-9]+$/)
    const barcode = new URL(page.url()).pathname.split('/').pop() as string

    const qr = page.getByTestId('ticket-qr')
    const image = qr.getByRole('img', { name: 'Cod QR al biletului' })
    await expect(image).toBeVisible()
    // the drawing is the QR of exactly the written code (the same renderer as /eu/acreditare), and the code stands under it
    // (compared by the modules of the code, the dark path: the browser re-serialises the markup, the drawing is the same)
    const modules = (svg: string): string | undefined => /stroke="#04121a" d="([^"]+)"/.exec(svg)?.[1]
    const drawn = await image.locator('svg').evaluate((e) => e.outerHTML)
    expect(modules(drawn)).toBeTruthy()
    expect(modules(drawn)).toBe(modules(await qrSvg(barcode)))
    expect(modules(drawn)).not.toBe(modules(await qrSvg(`${barcode}X`)))
    await expect(page.getByTestId('ticket-code')).toHaveText(barcode)
    const box = await image.boundingBox()
    expect(box!.width).toBeGreaterThan(150)
    // "Descarcă biletul" stays honest: it says the download is simulated
    await page.getByRole('button', { name: 'Descarcă biletul' }).click()
    await expect(page.getByText('Descărcare simulată. În demo nu se generează un fișier.')).toBeVisible()

    // the gate takes the very same code typed by hand
    await page.goto('/consola/poarta')
    await page.getByRole('textbox', { name: 'Cod' }).fill(barcode)
    await page.getByRole('combobox', { name: 'Poarta' }).selectOption('poarta-1')
    await page.getByRole('combobox', { name: 'Zona în care intră' }).selectOption('perimetru')
    await page.getByRole('combobox', { name: 'Sens' }).selectOption('in')
    await page.getByRole('button', { name: 'Validează' }).click()
    const first = page.getByRole('region', { name: 'Ultimele citiri din această sesiune' }).getByRole('listitem').first()
    await expect(first).toContainText('Permis')

    // /demo/bilet leads to a ticket page that has a QR too
    await page.goto('/demo/bilet')
    await expect(page.getByTestId('ticket-qr').getByRole('img', { name: 'Cod QR al biletului' })).toBeVisible()
  })

  test('în engleză, codul QR al biletului are numele în engleză', async ({ page }) => {
    await page.goto('/start')
    await setLang(page, 'EN')
    await page.goto('/demo/bilet')
    await expect(page.getByTestId('ticket-qr').getByRole('img', { name: tt('en', 'tk.qr.aria') })).toBeVisible()
    await expect(page.getByTestId('ticket-qr')).toContainText(tt('en', 'tk.qr.hint'))
    await page.goto('/start')
    await setLang(page, 'RO')
  })
})
