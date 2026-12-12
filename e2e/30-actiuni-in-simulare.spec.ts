import { expect, test, type Page } from './base'
import { DEMO_CLOCK_MUTATION } from '../src/lib/control-client'
import { main, setQmLang, watch } from './helpers'

const map = (page: Page) => page.getByTestId('control-map')
const panel = (page: Page) => page.getByTestId('qm-panel')

async function openControl(page: Page, query = ''): Promise<void> {
  await page.goto(`/control${query}`)
  await expect(map(page)).toBeVisible({ timeout: 90_000 })
  await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Event Control')
}

async function openQm(page: Page): Promise<void> {
  if (!(await panel(page).isVisible())) await page.locator('.qm-orb').click()
  await expect(panel(page)).toBeVisible()
}

async function ask(page: Page, text: string): Promise<string> {
  const last = async (): Promise<string> => (await page.getByTestId('qm-answer').last().textContent({ timeout: 1000 }).catch(() => null)) ?? ''
  const before = await last()
  await page.getByTestId('qm-input').fill(text)
  await page.getByTestId('qm-input').press('Enter')
  await expect.poll(async () => (await last()) !== '' && (await last()) !== before, { timeout: 60_000 }).toBe(true)
  return last()
}

const walkerIds = (page: Page): Promise<string[]> => page.getByTestId('ground-map').evaluate((svg) => [...svg.querySelectorAll('[data-walker]')].map((c) => c.getAttribute('data-walker') ?? ''))

/** Demo clock 14:00 on a festival day: the screen can then look at 17:30 (the busy moment of spec 24) by moving the cursor 210 minutes ahead. */
const BUSY_AHEAD = '%2B210'

test.describe('30. Acțiuni în simulare: momentul privit devine prezentul', () => {
  // the QM half is about the Romanian engine; QM's default language is English
  test.beforeAll(async ({ browser }) => setQmLang(browser, 'ro'))
  test.afterAll(async ({ browser }) => setQmLang(browser, 'en'))

  test('„Lucrează de aici”: bannerul dispare, butoanele de acțiune merg, oamenii trimiși se văd pe harta plată', async ({ browser }) => {
    test.setTimeout(300_000)
    const owner = await browser.newContext({ storageState: 'e2e-results/owner.json', reducedMotion: 'reduce', viewport: { width: 1440, height: 900 }, baseURL: process.env.E2E_BASE_URL })
    const set = async (day: string | null, minute: number | null) => {
      const r = await owner.request.post('/api/graphql', { data: { query: DEMO_CLOCK_MUTATION, variables: { day, minute } } })
      expect(r.ok()).toBe(true)
    }
    try {
      const page = await owner.newPage()
      const problems = watch(page)
      await set('2026-07-09', 14 * 60)
      await openControl(page, `?t=${BUSY_AHEAD}`)
      await expect(map(page)).toHaveAttribute('data-mode', 'flat')
      // looking at 17:30: the banner says so and offers the button; the actions are frozen, and the hint points to the button
      const banner = page.getByTestId('cursor-banner')
      await expect(banner).toBeVisible({ timeout: 30_000 })
      await expect(banner).toContainText(/Vizualizezi 17:/)
      await expect(banner).toContainText('Apasă „Lucrează de aici” ca acest moment să devină prezentul.')
      const anchor = page.getByTestId('banner-anchor')
      await expect(anchor).toHaveText('Lucrează de aici')
      await expect(page.getByTestId('frozen').first()).toBeVisible()
      await expect(page.locator('.ds-tip[data-tip="Apasă „Lucrează de aici” ca să poți acționa"]').first()).toBeAttached()
      const card = page.locator('article.issue-card').first()
      await expect(card).toBeVisible({ timeout: 30_000 })
      await card.getByRole('button').first().click()
      await expect(page.getByTestId('issue-action').first()).toBeDisabled()

      // the demo clock label stays honest after the move
      await anchor.click()
      await expect(banner).toHaveCount(0, { timeout: 30_000 })
      await expect(page).not.toHaveURL(/[?&]t=/)
      await expect(page.getByTestId('sim-clock')).toContainText(/17:\d\d/)
      await expect(page.getByTestId('sim-clock')).toContainText(/ceas demo/i)

      // this moment is „acum”: an action is live and goes through (at 17:30 the card offers to open an extra lane at the gate)
      const issue = page.locator('article.issue-card').first()
      await expect(issue).toBeVisible({ timeout: 30_000 })
      if ((await page.getByTestId('issue-action').count()) === 0) await issue.getByRole('button').first().click()
      const act = page.getByTestId('issue-action').first()
      await expect(act).toBeEnabled({ timeout: 30_000 })
      const before = new Set(await walkerIds(page))
      const label = (await act.locator('.ds-title').textContent()) ?? ''
      await act.click()
      await page.getByRole('group', { name: 'Confirmare' }).getByRole('button', { name: 'Trimite', exact: true }).click()
      // done: the card shows the action in progress; when it sent people they walk on the flat map
      await expect(issue.locator('.ds-badge, [class*="badge"]').filter({ hasText: 'în lucru' }).first()).toBeVisible({ timeout: 60_000 })
      if (/^Trimite/.test(label)) await expect.poll(async () => (await walkerIds(page)).some((id) => !before.has(id)), { timeout: 60_000 }).toBe(true)
      expect(problems.console.filter((m) => !/WebGL|GL Driver|THREE|preloaded/i.test(m)), problems.console.join('\n')).toEqual([])
      // leave the shared run as found: nobody walking, the demo clock on the real hour
      await openQm(page)
      await ask(page, 'rechemă oamenii')
    } finally {
      await set(null, null)
      await owner.close()
    }
  })

  test('QM: o comandă cât ecranul privește alt moment face din el prezentul și oamenii pleacă', async ({ browser }) => {
    test.setTimeout(300_000)
    const owner = await browser.newContext({ storageState: 'e2e-results/owner.json', reducedMotion: 'reduce', viewport: { width: 1280, height: 720 }, baseURL: process.env.E2E_BASE_URL })
    const set = async (day: string | null, minute: number | null) => {
      const r = await owner.request.post('/api/graphql', { data: { query: DEMO_CLOCK_MUTATION, variables: { day, minute } } })
      expect(r.ok()).toBe(true)
    }
    try {
      const page = await owner.newPage()
      const problems = watch(page)
      await set('2026-07-09', 14 * 60)
      await openControl(page, `?t=${BUSY_AHEAD}`)
      await expect(page.getByTestId('cursor-banner')).toBeVisible({ timeout: 30_000 })
      await openQm(page)
      const before = new Set(await walkerIds(page))
      const said = await ask(page, 'trimite 2 oameni de la crowd management la poarta 1')
      expect(said).toMatch(/^Am făcut din 17:\d\d prezentul\./)
      expect(said).not.toMatch(/adus ecranul înapoi la acum/)
      expect(said).toMatch(/Am cerut/)
      // the screen dropped its cursor: it is „acum” now, the people walk on the flat map
      await expect(page.getByTestId('cursor-banner')).toHaveCount(0, { timeout: 30_000 })
      await expect(page).not.toHaveURL(/[?&]t=/)
      await expect.poll(async () => (await walkerIds(page)).some((id) => !before.has(id)), { timeout: 60_000 }).toBe(true)
      expect(problems.console.filter((m) => !/WebGL|GL Driver|THREE|preloaded/i.test(m)), problems.console.join('\n')).toEqual([])
      await ask(page, 'rechemă oamenii')
    } finally {
      await set(null, null)
      await owner.close()
    }
  })
})
