import { join } from 'node:path'
import { roleAllowsPath } from '../src/domain/acces/paths'
import { expect, test, type Page } from './base'
import { main, postSub, roleContext, watch } from './helpers'

const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } as const
const TREE = '/consola/structura?vedere=arbore'

const fits = (page: Page): Promise<boolean> => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

/** With E2E_SHOTS set to a folder, the walk leaves its pictures there (for looking at the screen); without it, nothing is written. */
async function shot(page: Page, name: string): Promise<void> {
  const dir = process.env.E2E_SHOTS
  if (!dir) return
  await page.evaluate(() => document.fonts.ready)
  // the whole page in one picture, with the bars that stay on the screen where they belong: the window is made as tall as the page for the shot
  const size = page.viewportSize() ?? { width: 1280, height: 720 }
  const tall = await page.evaluate(() => Math.max(document.documentElement.scrollHeight, ...[...document.querySelectorAll('main, [data-scroll]')].map((el) => el.scrollHeight + 200)))
  await page.setViewportSize({ width: size.width, height: Math.max(size.height, Math.min(tall, 4000)) })
  await page.screenshot({ path: join(dir, `${name}.png`), animations: 'disabled' })
  await page.setViewportSize(size)
}

const tree = (page: Page) => page.getByRole('tree', { name: 'Arborele echipei' })
const item = (page: Page, name: string | RegExp) => tree(page).getByRole('treeitem', { name })
const team = (page: Page) => page.getByTestId('arbore-echipa')
const crumbs = (page: Page) => page.getByRole('navigation', { name: 'Unde ești în arbore' })

test.describe('36. Arborele echipei', () => {
  test('proprietarul: lista rămâne cum era, arborele se deschide nivel cu nivel până la oameni, duce la pagina unui om și caută', async ({ page }) => {
    const problems = watch(page)

    // the tree is what the page opens on; the list is one press away and still works
    await page.goto('/consola/structura')
    await expect(page.getByRole('radio', { name: 'Arbore' })).toHaveAttribute('aria-checked', 'true')
    await expect(tree(page).getByTestId('arbore-direction')).toHaveCount(12)
    await page.getByRole('radio', { name: 'Listă' }).click()
    await expect(page).toHaveURL(/[?&]vedere=lista/)
    await expect(page.getByRole('radio', { name: 'Listă' })).toHaveAttribute('aria-checked', 'true')
    await expect(main(page).getByRole('heading', { name: 'Organizația, nivel cu nivel' })).toBeVisible()
    await expect(main(page).getByRole('button', { name: /Producție tehnică/ }).first()).toBeVisible()
    await expect(page.getByTestId('arbore')).toHaveCount(0)

    // back to the tree: the default needs nothing in the address
    await page.getByRole('radio', { name: 'Arbore' }).click()
    await expect(page).not.toHaveURL(/[?&]vedere=lista/)
    await expect(page.getByRole('radio', { name: 'Arbore' })).toHaveAttribute('aria-checked', 'true')
    await expect(main(page).getByRole('heading', { name: 'Organizația, nivel cu nivel' })).toHaveCount(0)

    // collapsed: the event and its twelve directions, nothing else, and the people are labelled as test data
    await expect(tree(page).getByTestId('arbore-root')).toContainText('Evenimentul')
    await expect(tree(page).getByTestId('arbore-root')).toContainText(/\d+ de oameni · 12 direcții/)
    await expect(tree(page).getByTestId('arbore-direction')).toHaveCount(12)
    await expect(tree(page).getByTestId('arbore-department')).toHaveCount(0)
    await expect(page.getByTestId('arbore')).toContainText('Date de test')
    await expect(page.getByTestId('arbore')).toContainText('Oamenii sunt inventați.')
    await expect(team(page)).toHaveCount(0)
    expect(await fits(page), 'the collapsed tree overflows horizontally').toBe(true)
    await shot(page, '1-desktop-strans')

    // a direction opens its departments in place
    const technical = item(page, /Producție tehnică/)
    await technical.click()
    await expect(technical).toHaveAttribute('aria-expanded', 'true')
    await expect(tree(page).getByTestId('arbore-department')).toHaveCount(9)
    await expect(crumbs(page)).toContainText('Producție tehnică')

    // opening a sibling closes what the first had open: one branch at a time
    const safety = item(page, /Siguranță și medical/)
    await safety.click()
    await expect(technical).toHaveAttribute('aria-expanded', 'false')
    await expect(safety).toHaveAttribute('aria-expanded', 'true')
    await expect(tree(page).getByTestId('arbore-department')).toHaveCount(7)
    await expect(crumbs(page)).not.toContainText('Producție tehnică')

    // a department shows its head, its people and its two sub-departments
    const security = tree(page).getByTestId('arbore-department').filter({ hasText: 'Securitate' }).first()
    await expect(security).toContainText(/\d+ (de )?oameni · 2 subdepartamente/)
    await security.click()
    await expect(security).toHaveAttribute('aria-expanded', 'true')
    await expect(tree(page).getByTestId('arbore-sub')).toHaveCount(2)
    await expect(team(page)).toHaveCount(0)
    await shot(page, '2-desktop-departament')

    // a sub-department opens „Cunoaște echipa”: a card for every person
    const first = tree(page).getByTestId('arbore-sub').first()
    const subName = (await first.locator('.arb-node-name').innerText()).trim()
    await first.click()
    await expect(team(page)).toBeVisible()
    await expect(team(page).getByRole('heading', { level: 2 })).toHaveText(subName)
    await expect(team(page)).toContainText('Date de test')
    await expect(team(page)).toContainText('Răspunde către')
    // the team sits inside the tree, under its own branch
    await expect(tree(page).getByTestId('arbore-echipa')).toBeVisible()
    const people = team(page).getByTestId('arbore-om')
    expect(await people.count()).toBeGreaterThanOrEqual(3)
    expect(await people.count()).toBeLessThanOrEqual(24)
    await expect(people.first()).toContainText('Șef de echipă')
    await expect(people.first()).toContainText(/De tură acum|În afara turei/)
    // initials, never a photo
    await expect(team(page).locator('img')).toHaveCount(0)
    await expect(people.first().locator('.arb-avatar')).toHaveText(/^\p{Lu}{1,2}$/u)
    await expect(crumbs(page)).toContainText(subName)
    await expect(page).toHaveURL(/[?&]nod=sub-/)
    expect(await fits(page), 'the open tree overflows horizontally').toBe(true)
    await shot(page, '3-desktop-echipa')

    // a card leads to the page of that person, and the way back lands in the same open team
    const second = people.nth(1)
    const name = (await second.locator('.arb-person-name').innerText()).trim()
    const title = (await second.locator('.arb-person-title').innerText()).trim()
    await second.click()
    await expect(page).toHaveURL(/\/consola\/oameni\/[^/?]+$/)
    await expect(page.getByTestId('dosar-persoana').getByRole('heading', { level: 1 })).toHaveText(name)
    await expect(page.getByTestId('dosar-persoana')).toContainText(title)
    await page.goBack()
    await expect(team(page).getByRole('heading', { level: 2 })).toHaveText(subName)
    await expect(team(page).getByTestId('arbore-om').nth(1)).toContainText(name)

    // „Strânge tot” goes back to the twelve directions
    await page.getByRole('button', { name: 'Strânge tot' }).click()
    await expect(tree(page).getByTestId('arbore-department')).toHaveCount(0)
    await expect(team(page)).toHaveCount(0)
    await expect(tree(page).locator('[data-kind="direction"][aria-expanded="true"]')).toHaveCount(0)
    await expect(page).not.toHaveURL(/nod=/)

    // the keyboard: arrows move, Enter opens, the right arrow steps in, Escape closes the last open level
    await tree(page).getByTestId('arbore-root').focus()
    await page.keyboard.press('ArrowDown')
    const firstDirection = tree(page).getByTestId('arbore-direction').first()
    await expect(firstDirection).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(tree(page).getByTestId('arbore-direction').nth(1)).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('Enter')
    await expect(firstDirection).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('ArrowRight')
    await expect(tree(page).getByTestId('arbore-department').first()).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(tree(page).getByTestId('arbore-department').first()).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('Escape')
    await expect(tree(page).getByTestId('arbore-department').first()).toHaveAttribute('aria-expanded', 'false')
    await expect(tree(page).getByTestId('arbore-department').first()).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(firstDirection).toHaveAttribute('aria-expanded', 'false')
    await expect(firstDirection).toBeFocused()

    // the search: a role opens the path to the first match and marks it
    const search = page.getByRole('searchbox', { name: 'Caută un om, un rol sau un departament' })
    await search.fill('operator cue sheets')
    const results = page.getByRole('region', { name: 'Rezultatele căutării' })
    await expect(results.getByRole('button').first()).toContainText('Operator cue sheets')
    await expect(crumbs(page)).toContainText('Comenzi spectacol')
    await expect(item(page, /Comenzi spectacol/)).toHaveAttribute('aria-expanded', 'true')
    await expect(team(page).locator('[data-testid="arbore-om"][data-hit]').first()).toContainText('Operator cue sheets')
    await shot(page, '5-desktop-cautare')

    // a department by name, without diacritics
    await search.fill('productie executiva')
    await expect(results.getByRole('button').first()).toContainText('Producție executivă')
    await expect(item(page, /Producție executivă/)).toHaveAttribute('aria-expanded', 'true')
    await expect(tree(page).locator('[data-testid="arbore-department"][data-hit]')).toContainText('Producție executivă')

    // nothing found says so and leaves the tree where it was
    await search.fill('zzzzqqq')
    await expect(results).toContainText('Nu am găsit nimic.')
    await expect(item(page, /Producție executivă/)).toHaveAttribute('aria-expanded', 'true')
    await page.getByRole('button', { name: 'Șterge căutarea' }).click()
    await expect(results).toHaveCount(0)

    // back to the list: the same page as before
    await page.getByRole('radio', { name: 'Listă' }).click()
    await expect(page).not.toHaveURL(/vedere=/)
    await expect(main(page).getByRole('heading', { name: 'Organizația, nivel cu nivel' })).toBeVisible()

    expect(problems.console, problems.console.join('\n')).toEqual([])
    expect(problems.requests, problems.requests.join('\n')).toEqual([])
  })

  test('o echipă mare arată primii 24 de oameni și restul la cerere; adresa deschide direct echipa', async ({ page }) => {
    // „Servire” (barurile) is the largest team of the demo structure; the address alone opens the path down to it
    await page.goto(`${TREE}&nod=sub-60a`)
    await expect(crumbs(page)).toContainText('Servire')
    await expect(item(page, /Servire/)).toHaveAttribute('aria-expanded', 'true')
    await expect(team(page).getByRole('heading', { level: 2 })).toHaveText('Servire')
    const total = Number((await team(page).locator('.arb-team-head .arb-quiet').innerText()).match(/\d+/)?.[0] ?? 0)
    expect(total).toBeGreaterThan(24)
    const all = team(page).getByTestId('arbore-toti')
    await expect(team(page).getByTestId('arbore-om')).toHaveCount(24)
    await expect(all).toHaveText(`Arată toți (${total})`)
    await all.click()
    await expect(team(page).getByTestId('arbore-om')).toHaveCount(total)
    await expect(all).toHaveText('Arată mai puțini')
    await all.click()
    await expect(team(page).getByTestId('arbore-om')).toHaveCount(24)
    // an address that names something the tree does not hold opens nothing
    await page.goto(`${TREE}&nod=nu-exista`)
    await expect(tree(page).getByTestId('arbore-direction')).toHaveCount(12)
    await expect(tree(page).getByTestId('arbore-department')).toHaveCount(0)
  })

  test('un șef de departament nu deschide structura, deci nici arborele: verificarea de pe server rămâne aceeași', async ({ browser }) => {
    const claim = { role: 'post' as const, sub: postSub('F46') }
    for (const path of ['/consola/structura', TREE, `${TREE}&nod=dep-30`]) expect(roleAllowsPath(claim, path.split('?')[0]), path).toBe(false)
    const context = await roleContext(browser, claim)
    for (const path of ['/consola/structura', TREE, `${TREE}&nod=dep-30`]) {
      const r = await context.request.get(path, { maxRedirects: 0, failOnStatusCode: false })
      expect(r.status(), path).toBe(403)
      expect(await r.text(), path).not.toContain('arbore-echipa')
    }
    await context.close()
  })

  test.describe('pe telefon (390x844)', () => {
    test.use(PHONE)

    test('arborele e o listă indentată cu aceleași cartonașe, fără derulare pe orizontală', async ({ page }) => {
      const problems = watch(page)
      await page.goto(TREE)
      await expect(tree(page).getByTestId('arbore-direction')).toHaveCount(12)
      expect(await fits(page), 'the collapsed tree overflows horizontally on a phone').toBe(true)
      // no drawn connectors on a phone: the rail of the outline does that job
      await expect(page.locator('.arb-links')).toBeHidden()

      await item(page, /Siguranță și medical/).click()
      const security = tree(page).getByTestId('arbore-department').filter({ hasText: 'Securitate' }).first()
      await security.click()
      // each level sits under its parent, further in
      const direction = await item(page, /Siguranță și medical/).boundingBox()
      const department = await security.boundingBox()
      expect(department!.y).toBeGreaterThan(direction!.y)
      expect(department!.x).toBeGreaterThan(direction!.x)
      await tree(page).getByTestId('arbore-sub').first().click()
      // the team opens right under its card, inside the outline
      await expect(tree(page).getByTestId('arbore-echipa')).toBeVisible()
      await expect(tree(page).getByTestId('arbore-om').first()).toBeVisible()
      const card = await tree(page).getByTestId('arbore-om').first().boundingBox()
      expect(card!.x).toBeGreaterThanOrEqual(0)
      expect(card!.x + card!.width).toBeLessThanOrEqual(390)
      expect(await fits(page), 'the open tree overflows horizontally on a phone').toBe(true)
      await tree(page).getByTestId('arbore-echipa').scrollIntoViewIfNeeded()
      await shot(page, '4-telefon')

      // the search does not push the page sideways either
      await page.getByRole('searchbox', { name: 'Caută un om, un rol sau un departament' }).fill('operator cue sheets')
      await expect(crumbs(page)).toContainText('Comenzi spectacol')
      expect(await fits(page), 'the search overflows horizontally on a phone').toBe(true)
      expect(problems.console, problems.console.join('\n')).toEqual([])
    })
  })
})
