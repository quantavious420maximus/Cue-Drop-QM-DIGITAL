import { expect, test } from './base'
import { addFirstTicket, enterWithLink, inviteHolder, main, answerCheckout } from './helpers'

async function scan(page: import('@playwright/test').Page, code: string, zone: string, gate = 'poarta-1'): Promise<string> {
  await page.goto('/consola/poarta')
  await page.getByRole('textbox', { name: 'Cod' }).fill(code)
  await page.getByRole('combobox', { name: 'Poarta' }).selectOption(gate)
  await page.getByRole('combobox', { name: 'Zona în care intră' }).selectOption(zone)
  await page.getByRole('combobox', { name: 'Sens' }).selectOption('in')
  await page.getByRole('button', { name: 'Validează' }).click()
  const first = page.getByRole('region', { name: 'Ultimele citiri din această sesiune' }).getByRole('listitem').first()
  await expect(first).toBeVisible()
  const text = (await first.innerText()).replace(/\s+/g, ' ')
  test.info().annotations.push({ type: 'scan', description: `${code} @ ${zone}: ${text}`.replace(/ACR-\S+/, 'ACR-…') })
  return text
}

test.describe('5. Acreditare și poartă', () => {
  let code = ''

  test('omul invitat își vede acreditarea (telefon) cu cod QR și cod scris', async ({ page, browser }) => {
    const link = await inviteHolder(page, 'Poartă Staff', 'F8')
    const { context, page: holder } = await enterWithLink(browser, link, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
    await holder.goto('/eu/acreditare')
    await expect(main(holder).getByRole('heading', { level: 1 })).toHaveText('Acreditarea mea')
    await expect(holder.getByRole('img', { name: 'Cod QR al acreditării' })).toBeVisible()
    code = (await holder.getByText(/^ACR-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/).innerText()).trim()
    expect(code).toMatch(/^ACR-/)
    await expect(main(holder)).toContainText('Staff')
    await expect(main(holder)).toContainText('Perimetrul festivalului')
    // no horizontal scroll on a phone
    expect(await holder.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    await context.close()
  })

  test('insigna e permisă în zona permisă și refuzată într-una interzisă', async ({ page }) => {
    expect(code).not.toBe('')
    expect(await scan(page, code, 'perimetru')).toContain('Permis Staff · permis în zona Perimetrul festivalului')
    const refused = await scan(page, code, 'vip-vest')
    expect(refused, refused).toContain('Refuzat Zonă nepermisă pentru această acreditare.')
  })

  test('biletul General Access intră în perimetru și e refuzat în zona VIP', async ({ page }) => {
    await addFirstTicket(page)
    await page.goto('/cos')
    await page.getByRole('textbox', { name: 'E-mail pentru bilete' }).fill('poarta-bilet@example.test')
    await answerCheckout(page)
    await page.getByRole('button', { name: 'Continuă spre plată' }).click()
    await page.getByRole('button', { name: 'Plătește (simulat)' }).click()
    await page.getByRole('link', { name: 'Biletul meu' }).first().click()
    await expect(page).toHaveURL(/\/bilet\/[A-Z0-9]+$/)
    const barcode = new URL(page.url()).pathname.split('/').pop() as string
    const vip = await scan(page, barcode, 'vip-vest', 'poarta-3')
    expect(vip, vip).toContain('Refuzat Biletul nu dă voie în zona aceasta')
    const ok = await scan(page, barcode, 'perimetru', 'poarta-3')
    expect(ok, ok).toContain('Permis')
  })

  test('o insignă retrasă este refuzată', async ({ page }) => {
    await page.goto('/consola/oameni')
    const row = page.getByRole('region', { name: 'Oameni' }).getByRole('row', { name: /Poartă Staff/ })
    await row.getByRole('button', { name: 'Retrage accesul' }).click()
    const dialog = page.getByRole('alertdialog')
    await expect(dialog).toContainText('Retragi accesul lui Poartă Staff?')
    await dialog.getByRole('button', { name: 'Retrage accesul' }).click()
    await expect(page.getByRole('region', { name: 'Oameni' }).getByRole('row', { name: /Poartă Staff/ })).toContainText('Revocat')
    const text = await scan(page, code, 'perimetru')
    expect(text, text).toContain('Refuzat Acreditarea a fost retrasă.')
  })
})
