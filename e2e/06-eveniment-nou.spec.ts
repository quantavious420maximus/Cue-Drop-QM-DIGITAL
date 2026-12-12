import { expect, test } from './base'
import { freshContext, main } from './helpers'

/** What the demo event shows on the People page: the counts only, so that "unchanged" means something. */
async function demoFingerprint(page: import('@playwright/test').Page): Promise<string> {
  await page.goto('/consola/oameni')
  await expect(main(page).getByText('Posturi libere', { exact: true })).toBeVisible()
  const all = await main(page).locator('p').allInnerTexts()
  return all.slice(all.indexOf('Oameni'), all.indexOf('Posturi libere') + 3).join('|')
}

test.describe('6. Eveniment nou, în cinci pași', () => {
  test('asistentul face un al doilea eveniment, se poate comuta între ele, iar cel de demo rămâne neschimbat', async ({ page, browser }) => {
    const before = await demoFingerprint(page)

    // step 1: the event
    await page.goto('/consola/evenimente/nou')
    await expect(page.getByText('Pasul 1 din 5')).toBeVisible()
    await page.getByRole('textbox', { name: 'Nume' }).fill('Festival E2E Test')
    await page.getByRole('textbox', { name: 'Începe la' }).fill('2027-08-05')
    await page.getByRole('textbox', { name: 'Se termină la' }).fill('2027-08-07')
    await page.getByRole('textbox', { name: 'Loc' }).fill('Cluj-Napoca')
    await page.getByRole('button', { name: 'Creează evenimentul și continuă' }).click()

    // step 2: template
    await expect(page.getByText('Pasul 2 din 5')).toBeVisible()
    await expect(page.getByRole('status', { name: 'Evenimentul în care lucrezi' })).toContainText('Festival E2E Test')
    await page.getByRole('radio', { name: /^Concert în arenă/ }).check()
    await page.getByRole('button', { name: /continu/i }).first().click()

    // step 3: people from a CSV, with the preview first
    await expect(page.getByText('Pasul 3 din 5')).toBeVisible()
    await page.getByRole('button', { name: 'Pune un exemplu' }).click()
    await page.getByRole('button', { name: 'Previzualizează' }).click()
    await expect(page.getByRole('status').filter({ hasText: '67 de adăugat, 1 de sărit. Nimic nu e scris încă.' })).toBeVisible()
    await page.getByRole('button', { name: /Confirmă importul/ }).click()
    await expect(page.getByText('67 oameni adăugați, 67 pe un post.')).toBeVisible()

    // step 4: invitations
    await page.getByRole('link', { name: 'Mai departe' }).click()
    await expect(page.getByText('Pasul 4 din 5')).toBeVisible()
    await page.getByRole('button', { name: 'Invită pe toți cei de pe post fără invitație' }).click()
    await expect(page).toHaveURL(/sent=67&refused=0/)
    const href = await page.getByRole('link', { name: 'Deschide linkul' }).first().getAttribute('href')
    expect(href).toMatch(/^\/intra\/post\./)

    // a link of the prepared event opens that event's own phone page, never the demo event's
    const ctx = await freshContext(browser, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    const person = await ctx.newPage()
    await person.goto(href as string)
    // a head lands on the home of the department (which says it is the prepared event), the phone page of the event is one link away
    await expect(person).toHaveURL(/\/consola\/departament\/dep-\d+$/)
    await expect(main(person)).toContainText('Ești în evenimentul pregătit „Festival E2E Test”')
    await person.goto('/eu/eveniment')
    await expect(person.getByRole('heading', { level: 1 })).toHaveText('Ai intrat în „Festival E2E Test”')
    expect(await person.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), '/eu/eveniment overflows horizontally on a phone').toBe(true)
    await ctx.close()

    // step 5: the check
    await page.getByRole('link', { name: 'Mai departe' }).click()
    await expect(page.getByText('Pasul 5 din 5')).toBeVisible()
    await expect(page.getByRole('status').filter({ hasText: 'Încă nu e gata de lucru.' })).toBeVisible()
    await expect(main(page)).toContainText('529')

    // switching: the list names both, the new one can be opened and the demo one comes back
    await page.goto('/consola/evenimente')
    await expect(main(page)).toContainText('Evenimentul de demo')
    await expect(main(page)).toContainText('Festival E2E Test')
    const whileOther = await demoFingerprint(page)
    await page.goto('/consola/evenimente/ev1?pas=5')
    await page.getByRole('button', { name: 'Înapoi la evenimentul de demo' }).click()
    await expect(page.getByRole('status', { name: 'Evenimentul în care lucrezi' })).toHaveCount(0)
    const after = await demoFingerprint(page)
    expect(after, 'demo event People page changed').toBe(before)
    // while the new event is the one we work in, the People page is its own (67 people), not the demo event's
    expect(whileOther).toContain('67')
    expect(whileOther).not.toBe(before)
  })
})
