import { test as setup, expect } from './base'
import { PASSWORD } from './helpers'

/** One owner login for the whole suite: the password goes in the form field `parola`, the cookie is kept in e2e-results/owner.json (git-ignored). */
setup('owner login', async ({ page }) => {
  expect(PASSWORD.length, 'E2E_PASSWORD must come from e2e/run.mjs').toBeGreaterThan(0)
  await page.goto('/parola')
  await page.locator('input[name="parola"]').fill(PASSWORD)
  await page.locator('input[name="parola"]').press('Enter')
  // the front door after the password is the ticket shop (the organisers' own look), whose „Log in” leads into Orbit Nibiru
  await page.waitForURL('**/magazin')
  await page.context().storageState({ path: 'e2e-results/owner.json' })
})
