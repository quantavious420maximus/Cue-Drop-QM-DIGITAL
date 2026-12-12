import { expect, test, type Page } from './base'
import { postSub, roleContext } from './helpers'

const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } as const
const SHOTS = process.env.E2E_SHOT_DIR ?? ''
const shot = async (page: Page, name: string): Promise<void> => {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` })
}

interface Sent {
  /** Requests of the report mutation that left the page. */
  requests: number
  /** What the server answered to each one that got an answer. */
  answers: { ok: boolean; merged: boolean }[]
}

/** Counts every report the page really sends and what the server says to it. */
function watchReports(page: Page): Sent {
  const sent: Sent = { requests: 0, answers: [] }
  page.on('request', (r) => {
    if (r.url().includes('/api/graphql') && (r.postData() ?? '').includes('scena_euReport')) sent.requests += 1
  })
  page.on('response', async (r) => {
    if (!r.url().includes('/api/graphql') || !(r.request().postData() ?? '').includes('scena_euReport')) return
    const body = (await r.json().catch(() => null)) as { data?: { scena_euReport?: { ok: boolean; data: { merged?: boolean } | null } } } | null
    const a = body?.data?.scena_euReport
    if (a) sent.answers.push({ ok: a.ok, merged: a.data?.merged === true })
  })
  return sent
}

const queued = (page: Page) => page.getByTestId('eu-queued')
const conn = (page: Page) => page.getByTestId('eu-conn')

async function report(page: Page, kind: 'coada' | 'stoc' | 'incident'): Promise<void> {
  await page.getByTestId('tab-raport').click()
  await page.getByTestId(`kind-${kind}`).click()
  await page.getByTestId('report-send').click()
}

test.describe('37. Pe telefon, fără semnal: ce nu a ajuns la server așteaptă, se vede și pleacă o singură dată', () => {
  test('postul rămâne fără semnal, raportează, vede raportul în așteptare, semnalul revine și raportul ajunge o singură dată', async ({ browser }) => {
    const context = await roleContext(browser, { role: 'post', sub: postSub('F2') }, PHONE)
    const page = await context.newPage()
    const sent = watchReports(page)
    await page.goto('/eu')
    await expect(page.getByTestId('eu-page')).toBeVisible()
    // the connection in words: how old what the page shows is
    await expect(conn(page)).toHaveText(/actualizat acum \d+ s/)
    await expect(conn(page)).toHaveAttribute('data-state', 'fresh')
    await shot(page, 'after-eu-acum-390')

    // every target of the page is at least 44 px tall, on the first section and on the report form
    const small = () =>
      page.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('.eu button, .eu a, .eu summary, .eu select, .eu textarea')]
          .filter((el) => el.offsetParent !== null && el.getBoundingClientRect().height < 44)
          .map((el) => `${el.tagName} "${(el.textContent ?? '').trim().slice(0, 30)}" ${Math.round(el.getBoundingClientRect().height)}px`),
      )
    expect(await small(), 'targets under 44 px on „Acum”').toEqual([])
    await page.getByTestId('tab-raport').click()
    await page.getByTestId('kind-coada').click()
    expect(await small(), 'targets under 44 px on „Raport”').toEqual([])
    await shot(page, 'after-eu-raport-390')
    await page.getByTestId('tab-acum').click()

    await context.setOffline(true)
    // a read that fails is a reconnection, said in words
    await expect(conn(page)).toContainText('se reconectează…')
    await expect(conn(page)).toHaveAttribute('data-state', 'reconnecting')

    await report(page, 'coada')
    // kept on the phone, said as not arrived, and never as sent
    await expect(page.getByTestId('report-msg')).toHaveText('Serverul nu a confirmat. Am păstrat-o pe telefon și o trimitem când revine semnalul.')
    await expect(queued(page)).toHaveCount(1)
    await expect(queued(page)).toContainText('Raport: Coadă mare · Comandă')
    await expect(queued(page).getByTestId('eu-queued-state')).toContainText('În așteptare, se trimite când revine semnalul.')
    await expect(queued(page)).toHaveAttribute('data-state', 'waiting')
    await expect(page.getByText(/Raportul a plecat|A ajuns:/)).toHaveCount(0)
    expect(sent.requests, 'nothing leaves a phone that knows it is offline').toBe(0)
    // it is on the phone's storage, under the post's own key, so closing the page does not lose it
    const stored = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('scena.eu.queue.')).map((k) => (JSON.parse(localStorage.getItem(k) ?? '{}') as { items?: unknown[] }).items?.length ?? 0))
    expect(stored).toEqual([1])
    // the same report tapped again while it waits is still one
    await report(page, 'coada')
    await expect(queued(page)).toHaveCount(1)

    // the data gets old: said in words, in the warning tone, with a sign, and with its age
    await expect(conn(page)).toHaveText(/date vechi de \d+ s/, { timeout: 30_000 })
    await expect(conn(page)).toHaveAttribute('data-state', 'stale')
    await expect(conn(page).locator('svg')).toBeVisible()
    await page.getByTestId('tab-acum').click()
    await shot(page, 'after-eu-offline-390')
    expect(sent.requests).toBe(0)

    await context.setOffline(false)
    // the signal is back: the report goes by itself, and the page says it arrived only now
    await expect(queued(page)).toHaveCount(0)
    await expect(page.getByTestId('eu-delivered')).toHaveText('A ajuns: Raport: Coadă mare · Comandă')
    await expect(conn(page)).toHaveText(/actualizat acum \d+ s/)
    await shot(page, 'after-eu-delivered-390')
    // several reads later it has still been sent exactly once, and the server took it as one new report
    await page.waitForTimeout(8000)
    expect(sent.requests, 'the queued report is sent exactly once').toBe(1)
    expect(sent.answers).toEqual([{ ok: true, merged: false }])
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('scena.eu.queue.')))).toEqual([])
    await context.close()
  })

  test('un raport anulat cât aștepta nu mai pleacă deloc', async ({ browser }) => {
    const context = await roleContext(browser, { role: 'post', sub: postSub('F2') }, PHONE)
    const page = await context.newPage()
    const sent = watchReports(page)
    await page.goto('/eu')
    await expect(conn(page)).toHaveText(/actualizat acum \d+ s/)
    await context.setOffline(true)
    await report(page, 'incident')
    await expect(queued(page)).toHaveCount(1)
    await queued(page).getByTestId('eu-queued-cancel').click()
    await expect(queued(page)).toHaveCount(0)
    await context.setOffline(false)
    await expect(conn(page)).toHaveText(/actualizat acum \d+ s/)
    await page.waitForTimeout(7000)
    expect(sent.requests, 'a cancelled action is never sent').toBe(0)
    await context.close()
  })

  test('răspunsul serverului se pierde pe drum: raportul e retrimis singur și serverul îl ține drept unul', async ({ browser }) => {
    const context = await roleContext(browser, { role: 'post', sub: postSub('F2') }, PHONE)
    const page = await context.newPage()
    const sent = watchReports(page)
    let lost = false
    // the first report reaches the server, and its answer is cut before it reaches the phone
    await page.route('**/api/graphql', async (route) => {
      if (!lost && (route.request().postData() ?? '').includes('scena_euReport')) {
        lost = true
        await route.fetch()
        await route.abort('connectionreset')
      } else await route.fallback()
    })
    await page.goto('/eu')
    await expect(conn(page)).toHaveText(/actualizat acum \d+ s/)
    await report(page, 'stoc')
    // the phone does not know: it says so, it does not say sent
    await expect(page.getByTestId('report-msg')).toHaveText('Serverul nu a confirmat. Am păstrat-o pe telefon și o trimitem când revine semnalul.')
    // the next read works, so the report is tried again inside the window in which the server folds a repeat into the first
    await expect(page.getByTestId('eu-delivered')).toHaveText('A ajuns: Raport: Lipsă stoc · Comandă')
    await expect(queued(page)).toHaveCount(0)
    await page.waitForTimeout(5000)
    expect(sent.requests).toBe(2)
    // the one answer that reached the phone says the server already had it: one report, not two
    expect(sent.answers).toEqual([{ ok: true, merged: true }])
    await context.close()
  })

  test('pastila de conexiune a unui ecran de consolă: prospețimea în cuvinte, reconectare, date vechi cu semn, iar fila ascunsă nu e o eroare', async ({ page, context }) => {
    await page.goto('/consola')
    const pill = page.getByTestId('live-dot').first()
    await expect(pill).toHaveText(/actualizat acum \d+ s/)
    await expect(pill).toHaveAttribute('data-state', 'fresh')

    // the tab is hidden for longer than the threshold: a pause, never „date vechi” and never a reconnection
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await expect(pill).toHaveAttribute('data-state', 'paused')
    await page.waitForTimeout(17_000)
    await expect(pill).toHaveAttribute('data-state', 'paused')
    await expect(pill).toHaveAttribute('data-online', 'true')
    const states: string[] = []
    await page.exposeFunction('noteConnState', (s: string) => void states.push(s))
    await page.evaluate(() => {
      const el = document.querySelector('[data-testid="live-dot"]')
      if (el) new MutationObserver(() => (window as unknown as { noteConnState(s: string): void }).noteConnState(el.getAttribute('data-state') ?? '')).observe(el, { attributes: true, attributeFilter: ['data-state'] })
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => false })
      document.dispatchEvent(new Event('visibilitychange'))
    })
    await expect(pill).toHaveAttribute('data-state', 'fresh')
    expect(states.filter((s) => s === 'stale' || s === 'reconnecting'), `states after the pause: ${states.join(', ')}`).toEqual([])

    await context.setOffline(true)
    await expect(pill).toContainText('se reconectează…')
    await expect(pill).toHaveText(/date vechi de \d+ s/, { timeout: 30_000 })
    await expect(pill).toHaveAttribute('data-state', 'stale')
    await expect(pill.locator('svg')).toBeVisible()
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/after-consola-date-vechi-1280.png` })
    await context.setOffline(false)
    await expect(pill).toHaveText(/actualizat acum \d+ s/)
  })
})
