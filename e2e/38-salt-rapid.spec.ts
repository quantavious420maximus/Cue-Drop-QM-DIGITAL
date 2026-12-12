import { expect, test, type Page } from './base'
import { setLang, watch } from './helpers'

/** Ctrl+K puts the cursor in the quick jump. The shortcut is listened for once the page is hydrated, so a press that lands before that is tried again. */
async function openJump(page: Page): Promise<void> {
  await expect(async () => {
    await page.keyboard.press('Control+k')
    await expect(page.getByTestId('quickjump')).toBeFocused({ timeout: 1_500 })
  }).toPass({ timeout: 30_000 })
}

/**
 * UX-018: the quick jump of the top bar finds things, not only pages. The server decides what the session may open (tests/ui/quick-find.test.ts
 * holds the permission matrix); here the owner finds a place of the map and a person from the keyboard and lands on the right address.
 */
test.describe('38. Saltul rapid găsește locuri și oameni', () => {
  test('proprietarul: „Bar 6” duce la nivelul lui din Event Control, un nume duce la dosarul omului, iar felurile au nume și în engleză', async ({ page }) => {
    const problems = watch(page)
    await page.goto('/consola/oameni')
    const jump = page.getByTestId('quickjump')
    const list = page.getByTestId('quickjump-list')
    await expect(jump).toBeVisible()

    // the shortcut puts the cursor in the field; with no text the list is the menu, as before
    await openJump(page)
    await expect(jump).toBeFocused()
    await expect(jump).toHaveAttribute('aria-expanded', 'true')
    await expect(list.getByTestId('quickjump-option-oameni')).toBeVisible()
    await expect(list.locator('[data-testid^="quickjump-hit-"]')).toHaveCount(0)

    // a person: two letters find people, grouped under their own heading, at most five
    await page.keyboard.type('an')
    await expect(list.getByTestId('quickjump-kind-person')).toHaveText('Oameni')
    const people = list.getByTestId('quickjump-hit-person')
    await expect(people.first()).toBeVisible()
    expect(await people.count()).toBeLessThanOrEqual(5)
    // the pages come first: the first result of any kind stands after the last page
    const order = await list.locator('[role="option"]').evaluateAll((els) => els.map((e) => (e.getAttribute('data-testid') ?? '').startsWith('quickjump-option-')))
    expect(order.lastIndexOf(true)).toBeLessThan(order.indexOf(false) === -1 ? order.length : order.indexOf(false))
    const name = (await people.first().locator('.ds-quickjump-label').textContent()) ?? ''
    const personHref = (await people.first().getAttribute('data-href')) ?? ''
    expect(name.trim().length).toBeGreaterThan(3)
    expect(personHref).toMatch(/^\/consola\/oameni\/[^/]+$/)

    // the whole name, then the arrows and Enter: the record of that person opens
    await jump.fill(name)
    const exact = list.getByTestId('quickjump-hit-person').filter({ hasText: name }).first()
    await expect(exact).toBeVisible()
    for (let i = 0; i < 40 && (await exact.getAttribute('aria-selected')) !== 'true'; i++) await page.keyboard.press('ArrowDown')
    await expect(exact).toHaveAttribute('aria-selected', 'true')
    await expect(jump).toHaveAttribute('aria-activedescendant', (await exact.getAttribute('id')) ?? '-')
    const target = (await exact.getAttribute('data-href')) ?? ''
    await page.keyboard.press('Enter')
    await page.waitForURL((url) => url.pathname === target)
    await expect(page.getByTestId('dosar-persoana')).toBeVisible()
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()

    // a place of the map: „Bar 6” is found without a page of that name in the way, and Enter opens Event Control at the bar
    await openJump(page)
    await page.keyboard.type('Bar 6')
    await expect(list.getByTestId('quickjump-kind-place')).toHaveText('Locuri pe hartă')
    const bar = list.getByTestId('quickjump-hit-place').filter({ hasText: /^Bar 6/ }).first()
    await expect(bar).toBeVisible()
    await expect(page.getByTestId('quickjump-status')).toHaveText(/^Rezultate: \d+$/)
    for (let i = 0; i < 40 && (await bar.getAttribute('aria-selected')) !== 'true'; i++) await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await page.waitForURL((url) => url.pathname === '/control' && url.searchParams.get('loc') === 'bar-6')
    expect(new URL(page.url()).searchParams.get('zona')).toBeTruthy()

    // English: the same search, the names of the kinds in English
    await page.goto('/consola/oameni')
    await setLang(page, 'EN')
    await openJump(page)
    await page.keyboard.type('Bar 6')
    await expect(list.getByTestId('quickjump-kind-place')).toHaveText('Places on the map')
    await expect(page.getByTestId('quickjump')).toHaveAttribute('aria-label', 'Search a page, a person, a post or a place')
    // Escape closes the list and keeps the cursor in the field
    await page.keyboard.press('Escape')
    await expect(jump).toHaveAttribute('aria-expanded', 'false')
    await setLang(page, 'RO')

    expect(problems.console, problems.console.join('\n')).toEqual([])
    expect(problems.requests, problems.requests.join('\n')).toEqual([])
  })

  test('tastatura în consolă: „Sari la conținut” e primul pas, un buton arată focusul, un popover dă focusul înapoi, căutarea din tabel spune câte rânduri rămân', async ({ page }) => {
    const problems = watch(page)
    await page.goto('/consola/oameni')
    await expect(page.getByTestId('quickjump')).toBeVisible()

    // the first Tab is the skip link, in view; Enter takes the keyboard past the menu and the top bar
    await page.keyboard.press('Tab')
    const skip = page.getByTestId('skip-link')
    await expect(skip).toBeFocused()
    await expect(skip).toHaveText('Sari la conținut')
    await expect(skip).toBeInViewport()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Tab')
    const where = await page.evaluate(() => ({ main: !!document.activeElement?.closest('main'), bar: !!document.activeElement?.closest('.ds-shellbar'), nav: !!document.activeElement?.closest('nav[aria-label]') }))
    expect(where).toEqual({ main: true, bar: false, nav: false })

    // a button reached with the keyboard has an outline of its own, whatever shadow its variant draws
    const add = page.getByTestId('add-people')
    for (let i = 0; i < 40 && !(await add.evaluate((el) => el === document.activeElement)); i++) await page.keyboard.press('Tab')
    await expect(add).toBeFocused()
    const ring = await add.evaluate((el) => ({ style: getComputedStyle(el).outlineStyle, width: getComputedStyle(el).outlineWidth, visible: el.matches(':focus-visible') }))
    expect(ring).toEqual({ style: 'solid', width: '2px', visible: true })

    // the search of a table says how many rows are left, for a screen reader
    await page.goto('/consola/contracte')
    await page.getByTestId('table-search').fill('zzzz-nimic')
    await expect(page.getByTestId('table-search-status')).toHaveText('Rânduri găsite: 0')
    await page.getByTestId('table-search').fill('')
    await expect(page.getByTestId('table-search-status')).toHaveText('')

    // a popover: Escape from inside closes it and the focus is back on its button; Tab that walks out closes it
    await page.goto('/regie')
    const more = page.getByRole('button', { name: 'Mai multe acțiuni' }).first()
    await more.focus()
    await page.keyboard.press('Enter')
    const pop = page.getByRole('dialog', { name: 'Mai multe acțiuni' })
    await expect(pop).toBeVisible()
    await page.keyboard.press('Tab')
    expect(await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))).toBe(true)
    await page.keyboard.press('Escape')
    await expect(pop).toHaveCount(0)
    await expect(more).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(pop).toBeVisible()
    for (let i = 0; i < 6 && (await pop.count()) > 0; i++) await page.keyboard.press('Tab')
    await expect(pop).toHaveCount(0)

    expect(problems.console, problems.console.join('\n')).toEqual([])
    expect(problems.requests, problems.requests.join('\n')).toEqual([])
  })
})
