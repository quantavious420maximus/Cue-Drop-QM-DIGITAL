import { expect, test, type Browser, type Page } from './base'
import { clientSub, freshContext, main, roleContext, watch, answerCheckout } from './helpers'
import { tt } from './t'

const ORGANISER = { role: 'organizator', sub: '-' } as const

async function toggle(page: Page, id: 'ai_off' | 'voice_off' | 'emitter_off' | 'clock_paused' | 'read_only', want: boolean): Promise<void> {
  // the switches are a tab of Regie now: the address opens it
  await page.goto('/regie#comutatoare')
  const card = page.getByTestId(`switch-${id}`)
  if ((await card.getAttribute('data-on')) !== String(want)) await page.getByTestId(`switch-${id}-toggle`).click()
  await expect(card).toHaveAttribute('data-on', String(want))
}

/** One ticket bought through the shop by a fresh buyer; returns the page of the ticket. */
async function buyTicket(browser: Browser): Promise<{ page: Page; close: () => Promise<void> }> {
  const context = await freshContext(browser, { storageState: 'e2e-results/owner.json' })
  const page = await context.newPage()
  await page.goto('/magazin')
  await page.getByRole('button', { name: /^(Adaugă în coș|Add to cart)/ }).first().click()
  await expect(page.getByRole('link', { name: /^(Coș|Cart), 1/ })).toBeVisible()
  await page.goto('/cos')
  await page.getByRole('textbox', { name: 'E-mail pentru bilete' }).fill('siguranta@example.test')
  await answerCheckout(page)
  await page.getByRole('button', { name: 'Continuă spre plată' }).click()
  await page.getByRole('button', { name: 'Plătește (simulat)' }).click()
  await expect(page).toHaveURL(/\/comanda\/SCN-\d+/)
  await page.getByRole('link', { name: 'Biletul meu' }).first().click()
  await expect(page).toHaveURL(/\/bilet\/[A-Z0-9]+$/)
  return { page, close: () => context.close() }
}

test.describe('25. Scena sigură: resetul, comutatoarele, starea, QM în engleză', () => {
  test('proprietarul pornește de la zero și apoi aduce înapoi; organizatorul nu poate nici una, nici alta și vede de ce', async ({ page, browser }) => {
    test.setTimeout(300_000)
    // something to lose: an exchange with QM is kept in its log, and the reset empties the log
    const asked = await page.request.post('/api/qm/ask', { data: { text: 'cât stoc are bar 6 sentinela-resetului' } })
    expect(asked.ok()).toBe(true)
    await page.goto('/consola/qm')
    await expect(main(page)).toContainText('sentinela-resetului')

    // the organiser: no buttons, the reason in words, and the pages of the owner do not exist for it
    const org = await roleContext(browser, ORGANISER)
    const op = await org.newPage()
    await op.goto('/regie#comutatoare')
    await expect(op.getByTestId('reset-owner-only')).toHaveText(tt('ro', 'rs.ownerOnly'))
    await expect(op.getByTestId('reset-open')).toHaveCount(0)
    await expect(op.getByTestId('restore-open')).toHaveCount(0)
    await expect(op.getByTestId('ops-owner-only')).toBeVisible()
    await expect(op.getByTestId('switches')).toHaveCount(0)
    await op.goto('/regie/stare')
    await expect(op.getByTestId('stare')).toHaveCount(0)
    await expect(op.getByTestId('qm-lang')).toHaveCount(0)
    expect((await org.request.get('/api/regie/stare', { failOnStatusCode: false })).status()).toBe(403)
    await org.close()

    // the owner resets (two confirmations) and the data is gone
    await page.goto('/regie#date')
    await page.getByTestId('reset-open').click()
    await page.getByRole('alertdialog').getByRole('button', { name: tt('ro', 'rs.next') }).click()
    await expect(page.getByRole('alertdialog')).toContainText(tt('ro', 'rs.final.text'))
    await page.getByRole('alertdialog').getByRole('button', { name: tt('ro', 'rs.yes') }).click()
    await expect(page.getByTestId('reset-result')).toHaveText(tt('ro', 'rs.done'), { timeout: 60_000 })
    await page.goto('/consola/qm')
    await expect(main(page)).not.toContainText('sentinela-resetului')

    // „Adu înapoi” says what it replaces, and brings the copy made before the reset back
    await page.goto('/regie#date')
    await page.getByTestId('restore-open').click()
    await expect(page.getByTestId('restore-text')).toContainText(/înregistrări/)
    await page.getByRole('alertdialog').getByRole('button', { name: tt('ro', 'rs.restore.yes') }).click()
    await expect(page.getByTestId('restore-result')).toHaveText(tt('ro', 'rs.restore.done'), { timeout: 60_000 })
    await page.goto('/consola/qm')
    await expect(main(page)).toContainText('sentinela-resetului')
  })

  test('pagina de stare, indicatorul din Event Control și comutatoarele', async ({ page, browser }) => {
    test.setTimeout(240_000)
    const problems = watch(page)
    await page.goto('/regie/stare')
    await expect(page.getByTestId('stare')).toBeVisible()
    await expect(page.getByTestId('stare-backend')).toContainText(tt('ro', 'ops.status.backend.memory'))
    await expect(page.getByTestId('stare-key-anthropic')).toHaveText(tt('ro', 'ops.status.key.unset'))
    await expect(page.getByTestId('stare-health')).toContainText(tt('ro', 'ops.status.health.ok', { ms: 0 }).split(' (')[0])
    expect(await page.getByTestId('stare').innerText()).not.toMatch(/sk-ant|el-|@/)
    // the indicator of Event Control: quiet when all is well, amber when a switch is on; the organiser never gets it
    await page.goto('/control')
    await expect(page.getByTestId('ops-chip')).toHaveAttribute('data-level', 'ok')
    await toggle(page, 'clock_paused', true)
    await page.goto('/control')
    await expect(page.getByTestId('ops-chip')).toHaveAttribute('data-level', 'amber')
    await page.getByTestId('ops-chip').click()
    await expect(page.getByTestId('stare-switches')).toContainText(tt('ro', 'ops.sw.clock_paused.title'))
    await toggle(page, 'clock_paused', false)
    const org = await roleContext(browser, ORGANISER)
    const op = await org.newPage()
    await op.goto('/control')
    await expect(op.getByTestId('control-map')).toBeVisible({ timeout: 90_000 })
    await expect(op.getByTestId('ops-chip')).toHaveCount(0)
    await org.close()
    expect(problems.console.filter((m) => !/WebGL|GL Driver|THREE|preloaded/i.test(m))).toEqual([])
  })

  test('cu „fără model”, asistentul de bilet răspunde din reguli și spune asta', async ({ page, browser }) => {
    test.setTimeout(240_000)
    const ticket = await buyTicket(browser)
    try {
      await toggle(page, 'ai_off', true)
      await ticket.page.getByRole('button', { name: 'Pot transfera biletul altcuiva?' }).click()
      await expect(ticket.page.getByText(/Transferul biletului nu e acoperit/)).toBeVisible()
      await expect(ticket.page.getByTestId('ask-model-note')).toContainText('oprite de organizator')
    } finally {
      await toggle(page, 'ai_off', false)
      await ticket.close()
    }
  })

  test('în modul doar-citire un organizator nu poate scrie și vede bannerul; proprietarul scrie', async ({ page, browser }) => {
    test.setTimeout(240_000)
    const org = await roleContext(browser, ORGANISER)
    const mutation = { data: { query: 'mutation { scena_startScenario(id: "lansare-cu-boti", mode: "manual") { run { status } user_errors { code } } }' } }
    try {
      await toggle(page, 'read_only', true)
      const op = await org.newPage()
      await op.goto('/regie')
      await expect(op.getByTestId('readonly-banner')).toBeVisible({ timeout: 30_000 })
      const refused = await org.request.post('/api/graphql', { ...mutation, failOnStatusCode: false })
      expect(refused.status()).toBe(423)
      // nothing was started: the owner still sees no running scenario
      await page.goto('/regie')
      await expect(page.getByTestId('progres')).toHaveCount(0)
      const done = await page.request.post('/api/graphql', mutation)
      expect(done.ok()).toBe(true)
      expect(((await done.json()) as { data: { scena_startScenario: { run: { status: string } | null } } }).data.scena_startScenario.run?.status).toBe('in_curs')
      await page.request.post('/api/graphql', { data: { query: 'mutation { scena_stopScenario { run { status } } }' } })
    } finally {
      await toggle(page, 'read_only', false)
      await org.close()
    }
    const after = await roleContext(browser, ORGANISER)
    const ap = await after.newPage()
    await ap.goto('/regie')
    await expect(ap.getByTestId('readonly-banner')).toHaveCount(0)
    await after.close()
  })

  test('QM vorbește engleza implicit: întrebare în română, răspuns în engleză, copia rostită cu „liters” și fără „0,5”', async ({ page }) => {
    test.setTimeout(240_000)
    await page.goto('/control')
    await expect(page.getByTestId('control-map')).toBeVisible({ timeout: 90_000 })
    if (!(await page.getByTestId('qm-panel').isVisible())) await page.locator('.qm-orb').click()
    // the greeting, once, with the part of the day and the state of the systems
    await expect(page.getByTestId('qm-greeting')).toHaveText(/^Good (morning|afternoon|evening)\. All systems are online\.$/)
    // a restock order for a bar whose water is low: the product is „Apă plată 0,5 L”, which must be heard as „zero point five liters”
    let body: { text: string; spoken: string; lang: string } | null = null
    for (const bar of ['bar 7', 'bar 5', 'bar 4', 'bar 3', 'bar 2', 'bar 1', 'bar 8', 'bar 9']) {
      const r = await page.request.post('/api/qm/ask', { data: { text: `cere reaprovizionare la ${bar}` } })
      const j = (await r.json()) as { text: string; spoken: string; lang: string }
      if (/Apă plată/.test(j.text)) {
        body = j
        break
      }
    }
    expect(body, 'a bar whose water was ordered').not.toBeNull()
    expect(body?.lang).toBe('en')
    expect(body?.text).toMatch(/I asked for stock at Bar \d/)
    expect(body?.text).toMatch(/0,5 L/)
    expect(body?.text).not.toMatch(/Am cerut|Cer marfă/)
    expect(body?.spoken).toMatch(/zero point five liters/)
    expect(body?.spoken).not.toMatch(/0,5|\d/)
    // in the window: a question in Romanian, an answer in English, and the browser voice is given the spoken copy
    await page.getByTestId('qm-input').fill('cât stoc are bar 6')
    await page.getByTestId('qm-input').press('Enter')
    await expect(page.getByTestId('qm-answer').last()).toContainText('Bar 6 has its stock at')
    await expect.poll(async () => (await page.evaluate(() => (window as unknown as { __spoken?: string[] }).__spoken ?? [])).join(' ')).toMatch(/percent/)
    expect((await page.evaluate(() => (window as unknown as { __spoken?: string[] }).__spoken ?? [])).join(' ')).not.toMatch(/0,5/)
  })
})

void clientSub
