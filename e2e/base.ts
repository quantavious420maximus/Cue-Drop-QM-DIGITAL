import { test as base } from '@playwright/test'
import { SILENCE_SCRIPT } from './silence'

export * from '@playwright/test'

/**
 * The suite's `test`: the same as Playwright's, except that every browser context it makes (the `page` fixture and the ones a spec opens with
 * `browser.newContext`) carries the silence script, so nothing the suite runs is ever heard on the machine's speakers.
 */
export const test = base.extend<object, { browser: import('@playwright/test').Browser }>({
  browser: [
    async ({ browser }, use) => {
      const made = browser.newContext.bind(browser)
      browser.newContext = (async (options?: Parameters<typeof made>[0]) => {
        const context = await made(options)
        await context.addInitScript(SILENCE_SCRIPT)
        return context
      }) as typeof browser.newContext
      await use(browser)
    },
    { scope: 'worker' },
  ],
})
