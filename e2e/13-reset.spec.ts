import { expect, test } from './base'
import { STEPS } from '../src/domain/tour/steps'
import { main, setLang } from './helpers'
import { tt } from './t'

test.describe('13. Resetarea demo-ului', () => {
  test('două confirmări, apoi starea revine la început, iar pașii 8, 9 și 10 ai turului spun cinstit că nu e nimic', async ({ page }) => {
    test.setTimeout(400_000)
    await page.goto('/start')
    await page.getByTestId('reset-open').click()
    // first confirmation: the exact list of what goes
    const list = page.getByRole('alertdialog')
    await expect(list).toContainText(tt('ro', 'rs.list.title'))
    await expect(page.getByTestId('reset-list')).toBeVisible()
    // "No" changes nothing
    await list.getByRole('button', { name: tt('ro', 'rs.cancel') }).click()
    await expect(page.getByRole('alertdialog')).toHaveCount(0)
    await expect(page.getByTestId('reset-result')).toHaveCount(0)
    // the clip is still there
    await page.goto('/consola/studio')
    await expect(page.getByRole('link', { name: /^\/c\/[a-z0-9]+$/ }).first()).toBeVisible()

    await page.goto('/start')
    await page.getByTestId('reset-open').click()
    await page.getByRole('alertdialog').getByRole('button', { name: tt('ro', 'rs.next') }).click()
    // second confirmation, with its own warning; nothing is erased before it
    const final = page.getByRole('alertdialog')
    await expect(final).toContainText(tt('ro', 'rs.final.title'))
    await expect(final).toContainText(tt('ro', 'rs.final.text'))
    await final.getByRole('button', { name: tt('ro', 'rs.yes') }).click()
    await expect(page.getByTestId('reset-result')).toHaveText(tt('ro', 'rs.done'), { timeout: 60_000 })

    // the state is back at the start: no clip, no link, no order of the journeys
    await page.goto('/consola/studio')
    await expect(page.getByText('Niciun clip aprobat încă')).toBeVisible()
    await expect(page.getByText('Niciun clip nu așteaptă aprobarea.')).toBeVisible()
    await expect(page.getByText('Niciun artist nu are modelul gata.')).toBeVisible()
    await page.goto('/consola/oameni')
    await expect(main(page).getByText('Încă nu ai adus pe nimeni.')).toBeVisible()
    await page.goto('/consola/evenimente')
    await expect(main(page)).not.toContainText('Festival E2E Test')
    await page.goto('/consola/bucla')
    await expect(main(page).getByText('Încă nu s-a deschis niciun link.')).toBeVisible()
    // the reset says there is nothing left to erase
    await page.goto('/start')
    await page.getByTestId('reset-open').click()
    await expect(page.getByTestId('reset-clean')).toBeVisible()
    await page.getByRole('alertdialog').getByRole('button', { name: tt('ro', 'rs.cancel') }).click()
  })

  test('turul, pe date proaspete: pașii 8, 9 și 10 spun cinstit că nu e nimic de arătat, iar Frontrow arată coada de demo', async ({ page }) => {
    test.setTimeout(400_000)
    await page.goto('/start')
    await setLang(page, 'RO')
    await page.getByRole('button', { name: tt('ro', 'tour.start') }).first().click()
    const card = page.getByTestId('tour-card')
    for (let i = 0; i < STEPS.length; i++) {
      const step = STEPS[i]
      await expect(card).toHaveAttribute('data-step', step.id, { timeout: 90_000 })
      if (step.id === 'frontrow') {
        // Frontrow is seeded again by the reset: two demo posts wait in the queue, so the step shows its body and not the empty sentence
        await expect.poll(() => page.evaluate(() => document.querySelector('[data-tour="frontrow"]')?.getAttribute('data-tour-empty') ?? 'absent'), { message: 'frontrow target after reset' }).toBe('absent')
        await expect(page.getByTestId('queue-item')).toHaveCount(2)
        await expect(card).toContainText(tt('ro', step.body))
      } else if (step.empty) {
        await expect.poll(() => page.evaluate((names) => names.map((n) => document.querySelector(`[data-tour="${n}"]`)?.getAttribute('data-tour-empty') ?? 'absent'), step.targets as string[]), { message: step.id }).toContain('true')
        await expect(card, `fresh data, step ${step.id}`).toContainText(tt('ro', step.empty))
        await expect(card).not.toContainText(tt('ro', step.body))
      }
      await page.getByTestId('tour-next').click()
    }
    await expect(card).toHaveCount(0)
  })
})
