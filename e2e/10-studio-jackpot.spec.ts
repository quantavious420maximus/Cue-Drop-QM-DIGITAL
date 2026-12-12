import { expect, test } from './base'
import { main, roleContext } from './helpers'

const ACT = 'duo-umbrela-rosie'

test.describe('10. Studio și Jackpot', () => {
  test('artistul dă acordul și trimite cele trei imagini de test', async ({ browser }) => {
    const context = await roleContext(browser, { role: 'artist', sub: ACT })
    const page = await context.newPage()
    await page.goto(`/artist/${ACT}`)
    await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Duo Umbrela Roșie')
    const consent = page.getByRole('region', { name: 'Pasul 1 · Acordul' })
    await expect(consent.getByRole('button', { name: 'Dau acordul' })).toBeDisabled()
    await consent.getByRole('checkbox', { name: /Am citit textul/ }).check()
    await consent.getByRole('button', { name: 'Dau acordul' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Acordul tău e înregistrat' })).toBeVisible()
    await page.getByRole('button', { name: 'Folosește cele 3 imagini de test' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Scanarea a ajuns la organizator' })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('region', { name: 'Unde a ajuns' })).toContainText('Primită, așteaptă organizatorul')
    await context.close()
  })

  test('organizatorul aprobă scanarea, iar modelul simulat ajunge „gata”', async ({ page }) => {
    test.setTimeout(240_000)
    await page.goto('/consola/studio')
    await expect(page.getByText('Duo Umbrela Roșie trimisă la')).toBeVisible()
    await page.getByRole('button', { name: 'Aprobă scanarea' }).click()
    await expect(page.getByText('Duo Umbrela Roșie: Aprobată de organizator')).toBeVisible()
    // the simulated training takes about 51 seconds from the approval
    await expect
      .poll(
        async () => {
          await page.goto('/consola/studio/jackpot/montaj')
          // the page streams: wait for its last heading before counting anything
          await expect(page.getByRole('heading', { name: 'Clipuri de montaj trimise' })).toBeVisible()
          return page.getByRole('combobox', { name: 'Artistul (doar nume)' }).count()
        },
        { timeout: 120_000, intervals: [5_000] },
      )
      .toBe(1)
    await expect(page.getByRole('combobox', { name: 'Artistul (doar nume)' })).toContainText('Duo Umbrela Roșie')
  })

  test('montajul cu sunet și imagini de demo face un clip MP4, îl trimite și șeful îl aprobă', async ({ page }) => {
    test.setTimeout(240_000)
    await page.goto('/consola/studio/jackpot/montaj')
    await expect(page.getByText('material de demo').first()).toBeVisible()
    await page.getByRole('combobox', { name: 'Câte clipuri' }).selectOption('2')
    await page.getByRole('button', { name: 'Fă variantele' }).click()
    const clip = page.getByRole('listitem').filter({ hasText: 'Clipul 1' }).first()
    await expect(clip).toBeVisible()
    await expect(page.getByRole('listitem').filter({ hasText: 'Clipul 2' }).first()).toBeVisible()
    await clip.getByRole('button', { name: 'Fă fișierul video' }).click()
    await expect(clip.getByText(/^Fișier gata: /)).toBeVisible({ timeout: 150_000 })
    const note = (await clip.getByText(/^Fișier gata: /).innerText()).replace(/\s+/g, ' ')
    test.info().annotations.push({ type: 'encoder', description: note })
    expect(note, note).toMatch(/MP4/)
    // the draft downloads as a real MP4 (an "ftyp" box right at the start)
    const [download] = await Promise.all([page.waitForEvent('download'), clip.getByRole('button', { name: 'Descarcă ciorna' }).click()])
    const path = await download.path()
    const { readFileSync } = await import('node:fs')
    const bytes = readFileSync(path)
    expect(bytes.length).toBeGreaterThan(100_000)
    expect(bytes.subarray(4, 8).toString('latin1')).toBe('ftyp')
    await clip.getByRole('button', { name: 'Trimite la aprobare' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Clipul a fost trimis la aprobare' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Clipuri de montaj trimise' })).toBeVisible()

    await page.goto('/consola/studio')
    await page.getByRole('button', { name: 'Aprobă clipul' }).click()
    const tracked = page.getByRole('link', { name: /^\/c\/[a-z0-9]+$/ })
    await expect(tracked).toBeVisible()
    await expect(page.getByText('Link urmărit către magazin:')).toBeVisible()
    await expect(page.getByRole('link', { name: /^\/consola\/studio\/jackpot\/clip\/clip-/ })).toBeVisible()
  })
})
