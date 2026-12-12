import { expect, test } from './base'
import { main, watch } from './helpers'

test.describe('3. Lansare', () => {
  test('sala de așteptare spune cinstit că nu e nicio lansare', async ({ page }) => {
    const problems = watch(page)
    await page.goto('/lansare')
    await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Sala de așteptare')
    await expect(page.getByText('Nicio lansare nu e în desfășurare acum')).toBeVisible()
    await expect(page.getByRole('link', { name: 'Mergi la magazin' })).toBeVisible()
    expect(problems.console, problems.console.join('\n')).toEqual([])
  })

  test('consola: încarcă exemplul și pregătește lansarea', async ({ page }) => {
    await page.goto('/consola/lansare')
    await page.getByRole('button', { name: 'Încarcă exemplul' }).click()
    await expect(page.getByRole('textbox', { name: 'Eveniment' })).toHaveValue('Festivalul Dealul Verde 2027')
    await page.getByRole('button', { name: 'Pregătește lansarea' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'Pregătit: 3 bilete, 5 produse, 8 reguli de confirmat. Nimic nu e publicat încă.' })).toBeVisible()
    // nothing is published while rules, contradictions and bad lines stand
    await expect(page.getByRole('button', { name: 'Publică' })).toBeDisabled()
    await expect(page.getByText('Lista de bilete, linia 4:')).toBeVisible()
  })
})
