import { expect, test } from './base'
import { enterWithLink, inviteHolder, main } from './helpers'

const csv = ['nume,e-mail,firmă,cod post', 'Maria Csv,maria-csv@example.test,Firma Demo SRL,F4', 'Ion Mână,ion-mana@example.test,Firma Demo SRL,F5', 'Rând greșit,nu-e-o-adresa,Firma Demo SRL,cod-care-nu-exista'].join('\n')

test.describe('4. Oameni', () => {
  test('adaugă un om de mână', async ({ page }) => {
    await page.goto('/consola/oameni')
    await page.getByRole('button', { name: 'Adaugă oameni' }).click()
    const form = page.getByRole('form', { name: 'Adaugă un om' })
    await form.getByRole('textbox', { name: 'Nume' }).fill('Ion Mână')
    await form.getByRole('textbox', { name: 'E-mail' }).fill('ion-mana@example.test')
    await form.getByRole('button', { name: 'Adaugă' }).click()
    const row = page.getByRole('row', { name: /Ion Mână/ })
    await expect(row).toContainText('Fără post')
  })

  test('importul CSV arată erorile și nu scrie nimic înainte de confirmare', async ({ page }) => {
    await page.goto('/consola/oameni')
    const before = await page.getByRole('row', { name: /Maria Csv/ }).count()
    expect(before).toBe(0)
    await page.getByRole('button', { name: 'Adaugă oameni' }).click()
    await page.getByRole('radio', { name: 'Din fișier CSV' }).click()
    await page.getByRole('textbox', { name: 'Tabelul CSV' }).fill(csv)
    await page.getByRole('button', { name: 'Previzualizează' }).click()
    await expect(page.getByRole('status').filter({ hasText: /Nimic nu e scris încă/ })).toBeVisible()
    const rows = page.getByRole('table', { name: 'Rânduri' })
    await expect(rows.getByRole('row', { name: /Maria Csv/ })).toContainText('Se adaugă')
    await expect(rows.getByRole('row', { name: /Rând greșit/ })).not.toContainText('Se adaugă')
    await expect(rows.getByRole('row', { name: /Ion Mână/ })).toContainText('Persoana e deja în listă.')
    await expect(rows.getByRole('row', { name: /Rând greșit/ })).toContainText('Postul nu există.')
    await expect(page.getByRole('button', { name: 'Confirmă importul (1)' })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('row', { name: /Maria Csv/ })).toHaveCount(0)
  })

  test('confirmarea scrie doar rândurile bune, apoi omul intră pe link și devine Activ', async ({ page, browser }) => {
    await page.goto('/consola/oameni')
    await page.getByRole('button', { name: 'Adaugă oameni' }).click()
    await page.getByRole('radio', { name: 'Din fișier CSV' }).click()
    await page.getByRole('textbox', { name: 'Tabelul CSV' }).fill(csv)
    await page.getByRole('button', { name: 'Previzualizează' }).click()
    await expect(page.getByRole('table', { name: 'Rânduri' })).toBeVisible()
    await page.getByRole('button', { name: 'Confirmă importul (1)' }).click()
    await expect(page.getByRole('row', { name: /Maria Csv/ })).toBeVisible()
    await expect(page.getByRole('row', { name: /Rând greșit/ })).toHaveCount(0)

    const link = await inviteHolder(page, 'Persoana Link', 'F7')
    const { context, page: holder } = await enterWithLink(browser, link)
    await expect(holder).toHaveURL(/\/consola\/departament\/dep-/)
    await expect(main(holder).getByRole('heading', { level: 1 })).toBeVisible()
    await page.goto('/consola/oameni')
    await expect(page.getByRole('region', { name: 'Oameni' }).getByRole('row', { name: /Persoana Link/ })).toContainText('Activ')
    await context.close()
  })
})
