import { expect, test, type Page } from './base'
import { STEPS, type TourStep } from '../src/domain/tour/steps'
import { setLang } from './helpers'
import { tt, type Lang } from './t'

/** Which of the step's targets is on the page, if any. */
async function foundTarget(page: Page, step: TourStep): Promise<{ name: string; empty: boolean; done: boolean } | null> {
  return page.evaluate((targets) => {
    for (const name of targets) {
      const el = document.querySelector(`[data-tour="${name}"]`)
      if (el) return { name, empty: el.getAttribute('data-tour-empty') === 'true', done: el.getAttribute('data-tour-done') === 'true' }
    }
    return null
  }, step.targets as string[])
}

/** What the card of a step says: its body, the empty sentence (nothing there yet) or the done sentence (its work was already done). */
type State = 'body' | 'empty' | 'done'

/** Walks all steps from /start. `expectState`: the state the page must be in at a step (undefined: do not check which, only that the text matches it). */
async function walkTour(page: Page, lang: Lang, expectState: (step: TourStep) => State | undefined): Promise<void> {
  await page.goto('/start')
  await setLang(page, lang === 'ro' ? 'RO' : 'EN')
  await page.getByRole('button', { name: tt(lang, 'tour.start') }).first().click()
  const card = page.getByTestId('tour-card')
  for (let i = 0; i < STEPS.length; i++) {
    const step = STEPS[i]
    await expect(card, `step ${i + 1} ${step.id}`).toHaveAttribute('data-step', step.id, { timeout: 90_000 })
    // the page of the step (the demo ticket redirects to the ticket itself)
    const wanted = step.where.path === '/demo/bilet' ? /\/bilet\/[A-Z0-9]+$/ : new RegExp(`${step.where.path}$`)
    await expect(page).toHaveURL(new RegExp(wanted.source.replace(/\$$/, '(\\?.*)?$')))
    await expect(page.getByTestId('tour-progress')).toHaveText(tt(lang, 'tour.progress', { at: i + 1, of: STEPS.length }))
    await expect(card.getByRole('heading', { name: tt(lang, step.title) })).toBeVisible()
    await expect(card.getByTestId('tour-part')).toHaveText(tt(lang, `tour.part.${step.part}`))
    // the target the card points at is really on the page (the map takes a while in 3D)
    await expect.poll(() => foundTarget(page, step), { message: `target of step ${step.id}: ${step.targets.join(' | ')}`, timeout: 90_000 }).not.toBeNull()
    const found = await foundTarget(page, step)
    await expect(card.getByTestId('tour-missing')).toHaveCount(0)
    // the text matches the state: the done sentence when the page says the work was already done, the empty one when it has nothing, else the body
    const done = !!found?.done && !!step.done
    const empty = !done && !!found?.empty && !!step.empty
    const state: State = done ? 'done' : empty ? 'empty' : 'body'
    const want = expectState(step)
    if (want !== undefined) expect(state, `step ${step.id}: card state ${state}, expected ${want}`).toBe(want)
    const key = done ? (step.done as NonNullable<typeof step.done>) : empty ? (step.empty as NonNullable<typeof step.empty>) : step.body
    await expect(card).toContainText(tt(lang, key))
    if (step.where.full) await expect(page).toHaveURL(/ecran=complet/)
    // QM's step: the prepared question is written in its field and nothing was sent (the presenter presses Enter)
    if (step.prefill) {
      await expect(page.getByRole('textbox', { name: tt(lang, 'qm.inputAria') })).toHaveValue(tt(lang, step.prefill))
      await expect(page.getByTestId('qm-answer')).toHaveCount(0)
    }
    const next = page.getByTestId('tour-next')
    await expect(next).toHaveText(tt(lang, i === STEPS.length - 1 ? 'tour.finish' : 'tour.next'))
    await next.click()
  }
  await expect(card).toHaveCount(0)
}

for (const lang of ['ro', 'en'] as Lang[]) {
  test.describe(`12. Turul de 14 pași (${lang.toUpperCase()})`, () => {
    test.afterEach(async ({ page }) => {
      await page.goto('/start')
      await setLang(page, 'RO')
    })
    test('de la /start prin toți cei 14 pași (cu „Cum se leagă” și întrebarea pentru QM), cu ținta pe pagină și textul potrivit stării', async ({ page }) => {
      test.setTimeout(600_000)
      expect(STEPS).toHaveLength(14)
      // the clip of journeys 10 and 11 exists and is approved: Montage and the tracked link have something to show, and the approval queue is empty
      // because its only clip was already approved, which the card says in its own words (not „nothing is waiting”).
      // Frontrow: the queue of its console is not checked for which state it is in (the journeys 17 and 18 decided its posts), only that the text matches.
      await walkTour(page, lang, (step) => (['montage', 'tracked'].includes(step.id) ? 'body' : step.id === 'approval' ? 'done' : undefined))
    })
  })
}
