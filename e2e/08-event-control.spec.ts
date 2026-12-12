import { expect, test, type Page } from './base'
import { main, watch, answerCheckout } from './helpers'

const map = (page: Page) => page.getByTestId('control-map')

async function openControl(page: Page, query = ''): Promise<void> {
  await page.goto(`/control${query}`)
  await expect(map(page)).toBeVisible({ timeout: 90_000 })
  await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Event Control')
}

test.describe('8. Event Control', () => {
  test('pagina se încarcă, harta se desenează și pagina derulează la 1280x720', async ({ page }) => {
    const problems = watch(page)
    await openControl(page)
    // the map starts flat until the browser has been asked about WebGL: wait for it to settle on 3D, or give up and say it stayed flat
    await expect.poll(() => map(page).getAttribute('data-mode'), { timeout: 45_000 }).toBe('3d').catch(() => undefined)
    const mode = await map(page).getAttribute('data-mode')
    test.info().annotations.push({ type: 'map-mode', description: `headless Chromium got: ${mode}` })
    expect(['3d', 'flat']).toContain(mode)
    if (mode === '3d') await expect(map(page).locator('canvas')).toHaveCount(1)
    else await expect(page.getByTestId('flat-surface').locator('svg').first()).toBeVisible()
    await expect(main(page).getByRole('region', { name: 'Numere' })).toBeVisible()
    // the whole page scrolls on a laptop-size screen
    const dims = await page.evaluate(() => ({ sh: document.scrollingElement?.scrollHeight ?? 0, ih: window.innerHeight }))
    expect(dims.sh, `page height ${dims.sh} vs window ${dims.ih}`).toBeGreaterThan(dims.ih)
    await page.mouse.move(640, 600)
    await page.mouse.wheel(0, 600)
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100)
    expect(problems.console.filter((m) => !/WebGL|GL Driver|THREE|preloaded/i.test(m)), problems.console.join('\n')).toEqual([])
  })

  test('hartă 3D: butoanele și tastele mută, apropie și depărtează fără erori', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await openControl(page)
    await expect.poll(() => map(page).getAttribute('data-mode'), { timeout: 45_000 }).toBe('3d').catch(() => undefined)
    test.skip((await map(page).getAttribute('data-mode')) !== '3d', 'no WebGL in this browser: the flat map is covered by the next test')
    await expect(map(page).locator('canvas')).toBeVisible()
    for (const name of ['Mută harta spre dreapta', 'Mută harta în sus', 'Mută harta în jos', 'Mută harta spre stânga', 'Apropie', 'Depărtează']) {
      await page.getByRole('button', { name }).click()
    }
    await map(page).focus()
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('+')
    await page.keyboard.press('-')
    await page.getByRole('button', { name: 'Vedere de ansamblu' }).click()
    await expect(map(page).locator('canvas')).toBeVisible()
    expect(errors).toEqual([])
  })

  async function flatControl(browser: import('@playwright/test').Browser) {
    const context = await browser.newContext({ storageState: 'e2e-results/owner.json', reducedMotion: 'reduce', viewport: { width: 1280, height: 720 }, baseURL: process.env.E2E_BASE_URL })
    const page = await context.newPage()
    await openControl(page)
    await expect(map(page)).toHaveAttribute('data-mode', 'flat')
    return { context, page }
  }

  test('hartă plată (mișcare redusă): săgețile și zoom-ul schimbă vederea', async ({ browser }) => {
    const { context, page } = await flatControl(browser)
    const svg = page.getByTestId('flat-surface').locator('svg').first()
    const box = async () => svg.getAttribute('viewBox')
    const start = await box()
    await page.getByRole('button', { name: 'Mută harta spre dreapta' }).click()
    await expect.poll(box).not.toBe(start)
    const panned = await box()
    await page.getByRole('button', { name: 'Apropie' }).click()
    await expect.poll(box).not.toBe(panned)
    const zoomed = await box()
    await map(page).focus()
    await page.keyboard.press('ArrowLeft')
    await expect.poll(box).not.toBe(zoomed)
    await page.getByRole('button', { name: 'Depărtează' }).click()
    await page.getByRole('button', { name: 'Vedere de ansamblu' }).click()
    await context.close()
  })

  test('hartă plată: nimic nu acoperă comenzile hărții, iar anunțul rămâne citibil', async ({ browser }) => {
    const { context, page } = await flatControl(browser)
    // trial clicks run the real hit test: they fail if anything lies over the button
    for (const name of ['Mută harta spre stânga', 'Mută harta în sus', 'Mută harta în jos', 'Mută harta spre dreapta', 'Apropie', 'Depărtează', 'Vedere de ansamblu']) {
      await page.getByRole('button', { name }).click({ trial: true, timeout: 5000 })
    }
    const notice = page.getByTestId('map-notice')
    await expect(notice).toHaveText('Ai cerut mai puțină mișcare, așa că arăt harta plată.')
    const n = await notice.boundingBox()
    const controls = await page.getByTestId('map-controls').boundingBox()
    const frame = await page.getByTestId('control-map').boundingBox()
    expect(n && controls && frame).toBeTruthy()
    // inside the map, and clear of the row of controls
    expect(n!.x).toBeGreaterThanOrEqual(frame!.x)
    expect(n!.x + n!.width).toBeLessThanOrEqual(frame!.x + frame!.width)
    expect(n!.y + n!.height, 'notice must end above the row of controls').toBeLessThanOrEqual(controls!.y)
    // the controls that folded away are still one click from the row
    await page.getByTestId('more-controls').click()
    await expect(page.getByRole('button', { name: 'Pornește harta 3D' })).toBeVisible()
    await context.close()
  })

  test('„Setări hartă”: un singur meniu la orice lățime; heatmap-ul își spune acoperirea, iar legenda numește doar ce e pe hartă', async ({ browser }) => {
    const { context, page } = await flatControl(browser)
    // what is used all the time stays on the map
    for (const name of ['Apropie', 'Depărtează', 'Vedere de ansamblu', 'Ecran complet']) await expect(page.getByRole('button', { name, exact: true })).toBeVisible()
    await expect(page.getByTestId('map-mode-flat')).toBeVisible()
    await expect(page.getByTestId('map-settings')).toHaveCount(0)
    await expect(page.getByTestId('heat-toggle')).toHaveCount(0)
    await page.getByRole('button', { name: 'Setări hartă' }).click()
    const settings = page.getByRole('dialog', { name: 'Setări hartă' })
    await expect(settings).toBeVisible()
    // the location layer: its switch, and what it covers, in words (observed for a part of the people, simulated here)
    await settings.getByTestId('heat-toggle').getByRole('switch').click()
    await expect(settings.getByTestId('heat-coverage')).toHaveText(/^Acoperire: \d+% din cei din incintă au locația pornită, adică [\d.]+ oameni \(simulat\)\. Celulele arată doar acești oameni\.$/, { timeout: 30_000 })
    await expect(page.getByTestId('heat-label')).toHaveText(/Heatmap locație: \d+% acoperire \(simulat\)/)
    // the legend: only what is on the map now
    await expect(page.getByTestId('map-legend')).toHaveCount(0)
    await settings.getByTestId('legend-toggle').getByRole('switch').click()
    const legend = page.getByTestId('map-legend')
    await expect(legend).toBeVisible()
    await expect(legend).toContainText('Culoarea unui sector: cât de plin e (date simulate).')
    await expect(legend.getByTestId('legend-heat')).toHaveText(/^Heatmap locație: observat doar la \d+% din cei din incintă \(simulat\)\. Ceilalți oameni nu apar în celule\.$/)
    await expect(legend).not.toContainText('camere simulate')
    await expect(legend).not.toContainText('căile de evacuare')
    // Escape closes the settings and nothing else; the legend stays until it is closed
    await page.keyboard.press('Escape')
    await expect(settings).toHaveCount(0)
    await expect(legend).toBeVisible()
    await page.getByRole('button', { name: 'Închide legenda' }).click()
    await expect(legend).toHaveCount(0)
    // the layer off: its label leaves the map
    await page.getByRole('button', { name: 'Setări hartă' }).click()
    await settings.getByTestId('heat-toggle').getByRole('switch').click()
    await expect(page.getByTestId('heat-label')).toHaveCount(0)
    await context.close()
  })

  test('„Ultimele evenimente”: în ordine cronologică, cu ziua când nu e azi, și o comandă cu două bilete e o singură linie', async ({ page }) => {
    // an order of two tickets: two journal events at the same moment, one line with „×2”
    await page.goto('/magazin')
    const add = page.getByRole('button', { name: /^(Adaugă în coș|Add to cart)/ }).first()
    await add.click()
    await expect(page.getByRole('link', { name: /^(Coș|Cart), 1/ })).toBeVisible()
    await add.click()
    await expect(page.getByRole('link', { name: /^(Coș|Cart), 2/ })).toBeVisible()
    await page.goto('/cos')
    await page.getByRole('textbox', { name: 'E-mail pentru bilete' }).fill('ticker-doua-bilete@example.test')
    await answerCheckout(page)
    await page.getByRole('button', { name: 'Continuă spre plată' }).click()
    await page.getByRole('button', { name: 'Plătește (simulat)' }).click()
    await expect(page).toHaveURL(/\/comanda\/SCN-\d+/)
    const order = /SCN-\d+/.exec(page.url())![0]

    await openControl(page)
    const items = page.getByRole('region', { name: 'Ultimele evenimente' }).getByRole('listitem')
    await expect.poll(() => items.count()).toBeGreaterThan(3)
    const mine = items.filter({ hasText: order })
    await expect(mine, 'one order is one line').toHaveCount(1)
    await expect(mine.getByTestId('ticker-count')).toHaveText(/×\s*2/)
    // the newest line of the journal is the new order, and no order repeats
    const texts = (await items.allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim())
    expect(texts.find((t) => /^(\d{2}\.\d{2} )?\d{2}:\d{2}\b/.test(t))).toContain(order)
    // an order is never listed twice (two different support cases may read alike: those are two events)
    const orders = texts.map((t) => /comanda (SCN-\d+)/.exec(t)?.[1]).filter((o): o is string => !!o)
    expect(orders.length).toBeGreaterThan(2)
    expect(new Set(orders).size, texts.join('\n')).toBe(orders.length)

    // the stamps never go up from one line to the next: „HH:MM” is today (Bucharest), „DD.MM HH:MM” is that day
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Bucharest', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
    const [year, month, today] = day.split('-').map(Number)
    const instants = texts.map((t) => {
      const m = /^(?:(\d{2})\.(\d{2}) )?(\d{2}):(\d{2})\b/.exec(t)
      if (!m) return null // a set start has no time of its own
      return Date.UTC(year, m[2] ? Number(m[2]) - 1 : month - 1, m[1] ? Number(m[1]) : today, Number(m[3]), Number(m[4]))
    })
    const stamped = instants.filter((x): x is number => x !== null)
    expect(stamped.length).toBeGreaterThan(3)
    for (let i = 1; i < stamped.length; i++) expect(stamped[i - 1], `line ${i}: ${texts.join(' | ')}`).toBeGreaterThanOrEqual(stamped[i])
    // seeded history is days old, so at least one stamp carries its day
    expect(texts.some((t) => /^\d{2}\.\d{2} \d{2}:\d{2}/.test(t))).toBe(true)
  })

  test('cursorul de timp, comutatorul Simulare / Live și detaliul unei zone', async ({ page }) => {
    await openControl(page)
    // time slider
    await page.getByRole('button', { name: 'Deschide: Cursorul de timp' }).click()
    const slider = page.getByRole('slider', { name: 'Momentul privit' })
    await expect(slider).toBeVisible()
    expect(Number(await slider.getAttribute('max'))).toBeGreaterThan(0)
    await expect(slider).toHaveAttribute('aria-valuetext', /^acum, /)
    await slider.focus()
    await page.keyboard.press('ArrowRight')
    await expect(slider).toHaveAttribute('aria-valuetext', /nu e acum$/)
    await expect(page.getByTestId('back-to-now')).toBeVisible()
    const valueOf = async () => Number(await slider.evaluate((e) => (e as HTMLInputElement).value))
    const first = await valueOf()
    await page.keyboard.press('ArrowRight')
    await expect.poll(valueOf).toBeGreaterThan(first)
    await page.keyboard.press('ArrowRight')
    await expect.poll(valueOf).toBeGreaterThan(first + 4)
    await page.getByTestId('back-to-now').click()
    await expect(slider).toHaveAttribute('aria-valuetext', /^acum, /)
    // simulation / live
    await expect(page.getByRole('radio', { name: 'Simulare' })).toBeChecked()
    await page.getByRole('radio', { name: 'Live' }).click()
    await expect(page.getByRole('radio', { name: 'Live' })).toBeChecked()
    await expect(main(page)).toContainText(/Live/)
    await page.getByRole('radio', { name: 'Simulare' }).click()
    await expect(page.getByRole('radio', { name: 'Simulare' })).toBeChecked()
    // zone detail
    await page.getByRole('button', { name: /Zona Beach, Please! Stage: .*Arată pe hartă/ }).click()
    await expect(page.getByRole('navigation', { name: 'Nivelul hărții' })).toContainText('Zona Beach, Please! Stage')
    await expect(main(page)).toContainText('Oameni în zonă')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('navigation', { name: 'Nivelul hărții' })).not.toContainText('Zona Beach, Please! Stage')
  })

  test('liniștit de la început: un control de timp în antet, starea tehnică separat, tablourile și inspectorul în tab-uri', async ({ page }) => {
    await openControl(page)
    const head = page.getByTestId('room-head')
    // one control for the source and the moment, the clock once, the technical state apart and in words
    const time = head.getByTestId('time-control')
    await expect(time.getByRole('radio', { name: 'Simulare' })).toBeVisible()
    await expect(time.getByTestId('sim-clock')).toBeVisible()
    await expect(page.getByTestId('sim-clock')).toHaveCount(1)
    await expect(head.getByTestId('room-status')).toContainText(/actualizat acum \d+ (s|min)|se încarcă/)
    // the context lives in the „…” menu, not in the bar
    await expect(page.getByTestId('gate-hours')).toBeHidden()
    await page.getByTestId('room-more').click()
    await expect(page.getByTestId('room-menu').getByTestId('gate-hours')).toBeVisible()
    await page.keyboard.press('Escape')
    // the right column: one heading, the boards one at a time behind at most four tabs
    const attention = page.getByTestId('attention')
    await expect(attention.getByRole('heading', { level: 2 })).toHaveCount(1)
    const boards = attention.getByRole('tablist', { name: 'Cifrele locurilor' })
    expect(await boards.getByRole('tab').count()).toBeLessThanOrEqual(4)
    await expect(boards.getByRole('tab', { name: 'Sectoare' })).toHaveAttribute('aria-selected', 'true')
    await boards.getByRole('tab', { name: 'Porți' }).click()
    await expect(boards.getByRole('tab', { name: 'Porți' })).toHaveAttribute('aria-selected', 'true')
    await expect(attention.getByRole('region', { name: 'Porți' })).toBeVisible()
    await expect(attention.getByRole('region', { name: 'Sectoare' })).toHaveCount(0)
    await boards.getByRole('tab', { name: 'Sectoare' }).click()
    // a zone opens one inspector with the tabs that apply to it
    await page.getByRole('button', { name: /Zona Beach, Please! Stage: .*Arată pe hartă/ }).click()
    const inspector = page.getByRole('tablist', { name: 'Secțiunile detaliilor' })
    await expect(inspector.getByRole('tab')).toHaveText(['Pe scurt', 'Oameni', 'Resurse'])
    await expect(inspector.getByRole('tab', { name: 'Pe scurt' })).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByTestId('zone-departments')).toHaveCount(0)
    await inspector.getByRole('tab', { name: 'Oameni' }).click()
    await expect(inspector.getByRole('tab', { name: 'Oameni' })).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByTestId('zone-departments')).toBeVisible()
    // the keyboard moves between the tabs
    await page.keyboard.press('ArrowRight')
    await expect(inspector.getByRole('tab', { name: 'Resurse' })).toHaveAttribute('aria-selected', 'true')
  })

  test('?ecran=complet: harta pe tot ecranul, cu ieșire', async ({ page }) => {
    await openControl(page, '?ecran=complet')
    await expect(map(page)).toHaveAttribute('data-full', 'true')
    await expect(page.getByTestId('map-full')).toHaveAttribute('aria-pressed', 'true')
    await page.getByTestId('map-full').click()
    await expect(map(page)).toHaveAttribute('data-full', 'false')
    await expect(page).not.toHaveURL(/ecran=complet/)
    await page.getByTestId('map-full').click()
    await expect(map(page)).toHaveAttribute('data-full', 'true')
    await expect(page).toHaveURL(/ecran=complet/)
  })
})
