import { mkdirSync, writeFileSync } from 'node:fs'
import { expect, test, type Locator, type Page } from './base'
import { DEMO_CLOCK_MUTATION } from '../src/lib/control-client'
import { STEPS, type TourStep } from '../src/domain/tour/steps'
import { PASSWORD, main, watch, answerCheckout } from './helpers'
import { tt } from './t'

/**
 * 29. The rehearsal: the whole stage walk the way the owner does it, in ONE session (one browser context, one store, nothing reset in between):
 * the password, the 14 steps of the tour, Event Control with QM (a question and two orders in one message, then „Da”), people walking on the map,
 * a simulated camera with its proposal, the Integrare page while the demo emitter sends, the hand-off button of an order page, each emergency
 * switch on and off with the page still usable, then the copy, „Pornește de la zero” and „Adu înapoi”.
 *
 * Every step is timed. The audit gives no budget, so the rule is: 8 s for a navigation or an action, 12 s for a QM answer without a key (the
 * model switch is off and no key is set here, so QM answers from its rules). A step over its budget fails the test, after the whole table is
 * printed (and written to e2e-results/repetitie-timing.md). The same file runs against plan B (`npm run scena:plan-b`, see
 * docs/REPETITIE-SI-PLAN-B.md) with E2E_BASE_URL pointing at it.
 */

const NAV_MS = 8_000
const QM_MS = 12_000

interface Row {
  n: number
  step: string
  kind: 'nav' | 'qm' | 'act'
  ms: number
  budget: number
}
const rows: Row[] = []
let printed = false

/** Runs a step and records how long it took. A throw inside still records the row (so the table shows where it stopped). */
async function timed<T>(step: string, kind: Row['kind'], run: () => Promise<T>): Promise<T> {
  const t0 = performance.now()
  try {
    return await run()
  } finally {
    rows.push({ n: rows.length + 1, step, kind, ms: Math.round(performance.now() - t0), budget: kind === 'qm' ? QM_MS : NAV_MS })
  }
}

function tableText(): string {
  const w = Math.max(...rows.map((r) => r.step.length), 4)
  const line = (r: Row): string => `${String(r.n).padStart(2)}  ${r.step.padEnd(w)}  ${(r.ms / 1000).toFixed(1).padStart(5)} s  (budget ${r.budget / 1000} s)${r.ms > r.budget ? '  OVER' : ''}`
  return ['', 'Rehearsal timing', ...rows.map(line), `Total ${(rows.reduce((a, r) => a + r.ms, 0) / 1000).toFixed(1)} s`, ''].join('\n')
}

/** The last answer QM shows. */
const lastAnswer = async (page: Page): Promise<string> => ((await page.getByTestId('qm-answer').last().textContent({ timeout: 1000 }).catch(() => null)) ?? '').trim()

/** Sends a message to QM and waits for an answer that is not the one on screen. */
async function ask(page: Page, text: string): Promise<string> {
  const before = await lastAnswer(page)
  await page.getByTestId('qm-input').fill(text)
  await page.getByTestId('qm-input').press('Enter')
  await expect.poll(async () => (await lastAnswer(page)) !== '' && (await lastAnswer(page)) !== before, { timeout: 30_000, intervals: [50, 100, 200] }).toBe(true)
  return lastAnswer(page)
}

async function openControl(page: Page): Promise<void> {
  const t0 = performance.now()
  const lap = (what: string): void => void (process.env.E2E_LAPS === '1' && console.log(`  lap ${what} ${Math.round(performance.now() - t0)} ms`))
  await page.goto('/control')
  lap('goto')
  await expect(page.getByTestId('control-map')).toBeVisible({ timeout: 30_000 })
  lap('map')
  await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Event Control')
  lap('h1')
  if (!(await page.getByTestId('qm-panel').isVisible())) await page.locator('.qm-orb').click()
  await expect(page.getByTestId('qm-panel')).toBeVisible()
  lap('panel')
}

/** How many people walk on the map right now: the flat map lists them, the 3D map says it on its canvas. */
async function walking(page: Page): Promise<number> {
  const map = page.getByTestId('control-map')
  if ((await map.getAttribute('data-mode')) === 'flat') return page.getByTestId('ground-map').locator('[data-walker]').count()
  return Number((await map.locator('canvas').getAttribute('data-people-walking')) ?? '0')
}

async function foundTarget(page: Page, step: TourStep): Promise<boolean> {
  return page.evaluate((targets) => targets.some((name) => document.querySelector(`[data-tour="${name}"]`) !== null), step.targets as string[])
}

async function setSwitch(page: Page, id: 'ai_off' | 'voice_off' | 'emitter_off' | 'clock_paused' | 'read_only', want: boolean): Promise<void> {
  await page.goto('/regie#comutatoare')
  const card = page.getByTestId(`switch-${id}`)
  await expect(card).toBeVisible()
  if ((await card.getAttribute('data-on')) !== String(want)) await page.getByTestId(`switch-${id}-toggle`).click()
  await expect(card).toHaveAttribute('data-on', String(want))
}

const chip = (page: Page): Locator => page.getByTestId('ops-chip')

test.describe('29. Repetiția: tot drumul pe scenă, într-o singură sesiune, cu timpii', () => {
  test.afterAll(() => {
    if (rows.length === 0) return
    const text = tableText()
    if (!printed) console.log(text)
    mkdirSync('e2e-results', { recursive: true })
    writeFileSync('e2e-results/repetitie-timing.md', `${text}\n`)
  })

  test('parola, turul de 14 pași, QM cu trei lucruri odată, oamenii pe hartă, camera, Integrare, trecerea, comutatoarele, copia, resetul și readucerea', async ({ browser }) => {
    test.setTimeout(900_000)
    expect(PASSWORD.length, 'E2E_PASSWORD must come from e2e/run.mjs (or the plan B run command)').toBeGreaterThan(0)
    // a browser that has never been here: no cookie, no saved state
    const context = await browser.newContext({ storageState: { cookies: [], origins: [] }, baseURL: process.env.E2E_BASE_URL, viewport: { width: 1280, height: 720 }, locale: 'ro-RO' })
    const page = await context.newPage()
    const benign = (m: string): boolean => /WebGL|GL Driver|THREE|preloaded/i.test(m)

    // 1. the password
    await timed('Intrare cu parola', 'nav', async () => {
      await page.goto('/parola')
      await page.locator('input[name="parola"]').fill(PASSWORD)
      await page.locator('input[name="parola"]').press('Enter')
      // the front door is the ticket shop drawn like theirs; its „Intră în cont” → „Organizator” leads into Orbit Nibiru's start page
      await page.waitForURL('**/magazin')
      await page.getByTestId('shop-login').click()
      await page.getByTestId('shop-login-organiser').click()
      await page.waitForURL('**/start')
      await expect(page.getByRole('button', { name: tt('ro', 'tour.start') }).first()).toBeVisible()
    })

    // from here on the console is watched: before the password the banner of the stage's mode asks a gated route and gets its 401, by design (not signed in, no strip)
    const problems = watch(page)

    // 2. the tour: 14 steps in order, each with its page, its card and the thing it points at
    expect(STEPS).toHaveLength(14)
    const card = page.getByTestId('tour-card')
    for (let i = 0; i < STEPS.length; i++) {
      const step = STEPS[i]
      await timed(`Tur ${i + 1}/14 ${step.id}`, 'nav', async () => {
        if (i === 0) await page.getByRole('button', { name: tt('ro', 'tour.start') }).first().click()
        else await page.getByTestId('tour-next').click()
        await expect(card).toHaveAttribute('data-step', step.id, { timeout: 30_000 })
        const wanted = step.where.path === '/demo/bilet' ? /\/bilet\/[A-Z0-9]+(\?.*)?$/ : new RegExp(`${step.where.path}(\\?.*)?$`)
        await expect(page).toHaveURL(wanted)
        await expect(card.getByRole('heading', { name: tt('ro', step.title) })).toBeVisible()
        await expect.poll(() => foundTarget(page, step), { timeout: 30_000, intervals: [50, 100, 200] }).toBe(true)
        await expect(card.getByTestId('tour-missing')).toHaveCount(0)
      })
      if (step.prefill) {
        // the presenter sends the prepared question with Enter
        await expect(page.getByRole('textbox', { name: tt('ro', 'qm.inputAria') })).toHaveValue(tt('ro', step.prefill))
        await timed('QM: întrebarea din tur', 'qm', async () => {
          await page.getByTestId('qm-input').press('Enter')
          await expect(page.getByTestId('qm-answer').last()).not.toHaveText('', { timeout: 30_000 })
        })
      }
    }
    await page.getByTestId('tour-next').click()
    await expect(card).toHaveCount(0)

    // 3. Event Control: a question and two orders in one message, one „Da”, people leave their posts and walk
    await timed('Event Control: deschidere', 'nav', () => openControl(page))
    const three = await timed('QM: o întrebare și două comenzi', 'qm', () => ask(page, 'trimite o echipă la barul numărul 6, și o echipă care să aprovizioneze stocul la blocul sanitar numărul 5, și spune-mi cine se ocupă de lumini la scena Beach, Please'))
    expect(three, 'one answer holds the question and the two orders').toMatch(/2 (orders|comenzi)/i)
    await expect(page.getByRole('button', { name: /^Da/ })).toBeVisible()
    await timed('QM: „Da” pentru cele două comenzi', 'qm', async () => {
      await page.getByRole('button', { name: /^Da/ }).click()
      await expect.poll(async () => await lastAnswer(page), { timeout: 30_000, intervals: [50, 100, 200] }).toMatch(/I (have )?asked|Am cerut|requested/i)
    })
    await timed('Hartă: oamenii pleacă de la posturi', 'nav', async () => {
      await expect.poll(() => walking(page), { timeout: 30_000, intervals: [100, 250, 500] }).toBeGreaterThanOrEqual(1)
    })
    const mapMode = await page.getByTestId('control-map').getAttribute('data-mode')

    // 4. a simulated camera: at the busiest minute of the programme, the gate queue is over the threshold and QM proposes people
    const clock = async (day: string | null, minute: number | null): Promise<void> => {
      const r = await page.request.post('/api/graphql', { data: { query: DEMO_CLOCK_MUTATION, variables: { day, minute } } })
      expect(r.ok()).toBe(true)
      expect(((await r.json()) as { data?: { scena_setDemoClock?: { ok: boolean } } }).data?.scena_setDemoClock?.ok).toBe(true)
    }
    await ask(page, 'rechemă oamenii')
    await clock('2026-07-09', 17 * 60 + 30)
    await timed('Event Control: ceasul demo la 9 iulie, 17:30', 'nav', () => openControl(page))
    const cam = await timed('QM: întrebarea către cameră', 'qm', () => ask(page, 'cât de aglomerat e la intrarea de nord-vest'))
    expect(cam).toMatch(/camera C-\d+/i)
    await expect(page.getByTestId('qm-camera-tag')).toHaveText(/cameră simulată|simulated camera/)
    await expect(page.getByRole('button', { name: /^Da/ }), 'the camera gives a proposal, not an order').toBeVisible()
    await timed('QM: „Da” pentru propunerea camerei', 'qm', async () => {
      await page.getByRole('button', { name: /^Da/ }).click()
      await expect.poll(async () => await lastAnswer(page), { timeout: 30_000, intervals: [50, 100, 200] }).toMatch(/I (have )?asked|Am cerut|requested/i)
    })
    await ask(page, 'rechemă oamenii')
    await clock(null, null)

    // 5. Integrare while the demo emitter runs: the emitter beats in another tab (it only runs while a /regie page is open), a ticket is bought in the
    // stand-in shop, and the page shows the order arriving through the door. (The gates' and tills' events of the simulation go to „Surse de date”;
    // this page counts the platform's four kinds of ticket events, and the stand-in shop is the only one that sends them in a demo.)
    const beat = await context.newPage()
    await timed('Regie: emițătorul pornit', 'act', async () => {
      await beat.goto('/regie#date')
      await expect(beat.getByTestId('emitter-panel')).toBeVisible()
      if ((await beat.getByTestId('emitter-state').innerText()) !== tt('ro', 'emitter.running')) await beat.getByTestId('emitter-toggle').click()
      await expect(beat.getByTestId('emitter-state')).toHaveText(tt('ro', 'emitter.running'))
    })
    // the count is the first words of the line; the rest of the line is the time of the last event, whose digits are not a count
    const total = async (): Promise<number> => Number((await page.getByTestId('integ-recent-total').locator('span').first().innerText()).replace(/\D/g, '') || '0')
    let before = 0
    await timed('Integrare: deschidere', 'nav', async () => {
      await page.goto('/consola/integrare')
      await expect(page.getByTestId('integrare')).toBeVisible()
      before = await total()
    })
    const order = await timed('Magazin: un bilet cumpărat până la comandă', 'nav', async () => {
      await page.goto('/magazin')
      await page.getByRole('button', { name: /^(Adaugă în coș|Add to cart)/ }).first().click()
      await expect(page.getByRole('link', { name: /^(Coș|Cart), 1/ })).toBeVisible()
      await page.goto('/cos')
      await page.getByRole('textbox', { name: 'E-mail pentru bilete' }).fill('repetitie@example.test')
      await answerCheckout(page)
      await page.getByRole('button', { name: 'Continuă spre plată' }).click()
      await page.getByRole('button', { name: 'Plătește (simulat)' }).click()
      await expect(page).toHaveURL(/\/comanda\/SCN-\d+/)
      return decodeURIComponent(new URL(page.url()).pathname.split('/').pop() as string)
    })
    await timed('Integrare: comanda sosește prin ușă', 'act', async () => {
      await expect
        .poll(
          async () => {
            await page.goto('/consola/integrare')
            await expect(page.getByTestId('integrare')).toBeVisible()
            return total()
          },
          { timeout: 30_000, intervals: [500] },
        )
        .toBeGreaterThan(before)
    })
    await expect(page.getByTestId('integ-recent-list')).toContainText(tt('ro', 'integ.recent.from.standin'))
    await timed('Regie: emițătorul oprit', 'act', async () => {
      await beat.getByTestId('emitter-toggle').click()
      await expect(beat.getByTestId('emitter-state')).toHaveText(tt('ro', 'emitter.stopped'))
    })
    await beat.close()

    // 6. the hand-off button on the order page, then the owner's own pages still open
    await timed('Comandă: butonul de trecere în Scena', 'nav', async () => {
      await page.goto(`/comanda/${order}`)
      await expect(page.getByTestId('handoff-button')).toHaveText(tt('ro', 'hand.button'))
      await page.getByTestId('handoff-button').click()
      await expect(page).toHaveURL(/\/bilet\/[A-Z0-9]+$/)
    })
    await timed('După trecere: Regie se deschide la fel', 'nav', async () => {
      await page.goto('/regie#comutatoare')
      await expect(page.getByTestId('switches')).toBeVisible()
    })

    // 7. each emergency switch on and off, the page usable in between
    const usable: Record<string, () => Promise<void>> = {
      ai_off: async () => {
        await openControl(page)
        await expect(chip(page)).toHaveAttribute('data-level', 'amber')
        expect(await ask(page, 'cât stoc are bar 6')).not.toBe('')
      },
      voice_off: async () => {
        await openControl(page)
        await expect(chip(page)).toHaveAttribute('data-level', 'amber')
        expect(await ask(page, 'cât stoc are bar 6')).not.toBe('')
        // the browser voice was given the sentence (the test browser makes no sound: the script records it)
        await expect.poll(async () => (await page.evaluate(() => (window as unknown as { __spoken?: string[] }).__spoken ?? [])).length, { timeout: 8_000 }).toBeGreaterThan(0)
      },
      emitter_off: async () => {
        await page.goto('/regie#date')
        await expect(page.getByTestId('emitter-switched-off')).toBeVisible()
        await page.goto('/consola/integrare')
        await expect(page.getByTestId('integrare')).toBeVisible()
      },
      clock_paused: async () => {
        await openControl(page)
        await expect(chip(page)).toHaveAttribute('data-level', 'amber')
        expect(await ask(page, 'cât stoc are bar 6')).not.toBe('')
      },
      read_only: async () => {
        await page.goto('/consola/oameni')
        await expect(main(page).getByRole('heading', { level: 1 })).toBeVisible()
        await openControl(page)
        expect(await ask(page, 'cât stoc are bar 6')).not.toBe('')
      },
    }
    for (const id of ['ai_off', 'voice_off', 'emitter_off', 'clock_paused', 'read_only'] as const) {
      await timed(`Comutator ${id}: pornit`, 'act', () => setSwitch(page, id, true))
      await timed(`Comutator ${id}: pagina merge`, 'qm', usable[id])
      await timed(`Comutator ${id}: oprit`, 'act', () => setSwitch(page, id, false))
    }
    await timed('Event Control: indicatorul e din nou liniștit', 'nav', async () => {
      await page.goto('/control')
      await expect(page.getByTestId('control-map')).toBeVisible({ timeout: 30_000 })
      await expect(chip(page)).toHaveAttribute('data-level', 'ok')
    })

    // 8. the copy, „Pornește de la zero” and „Adu înapoi”
    await openControl(page)
    await ask(page, 'cât stoc are bar 6 sentinela-repetitiei')
    await page.goto('/consola/qm')
    await expect(main(page)).toContainText('sentinela-repetitiei')
    await page.goto('/regie#date')
    await timed('Reset: cele două confirmări și gata', 'act', async () => {
      await page.getByTestId('reset-open').click()
      await page.getByRole('alertdialog').getByRole('button', { name: tt('ro', 'rs.next') }).click()
      await expect(page.getByRole('alertdialog')).toContainText(tt('ro', 'rs.final.text'))
      await page.getByRole('alertdialog').getByRole('button', { name: tt('ro', 'rs.yes') }).click()
      await expect(page.getByTestId('reset-result')).toHaveText(tt('ro', 'rs.done'), { timeout: 30_000 })
    })
    await page.goto('/consola/qm')
    await expect(main(page)).not.toContainText('sentinela-repetitiei')
    await timed('Starea scenei: copia de dinainte de reset e în listă', 'nav', async () => {
      await page.goto('/regie/stare')
      await expect(page.getByTestId('stare')).toBeVisible()
      await expect(page.getByTestId('stare-backups').locator('li').first()).toBeVisible()
    })
    await page.goto('/regie#date')
    await timed('Adu înapoi: copia revine', 'act', async () => {
      await page.getByTestId('restore-open').click()
      await expect(page.getByTestId('restore-text')).toContainText(/înregistrări/)
      await page.getByRole('alertdialog').getByRole('button', { name: tt('ro', 'rs.restore.yes') }).click()
      await expect(page.getByTestId('restore-result')).toHaveText(tt('ro', 'rs.restore.done'), { timeout: 30_000 })
    })
    await page.goto('/consola/qm')
    await expect(main(page)).toContainText('sentinela-repetitiei')
    await timed('După readucere: Event Control se deschide', 'nav', () => openControl(page))

    // the table, then the verdict
    console.log(tableText())
    printed = true
    const over = rows.filter((r) => r.ms > r.budget).map((r) => `${r.step}: ${(r.ms / 1000).toFixed(1)} s > ${r.budget / 1000} s`)
    expect(over, `steps over their budget (map mode ${mapMode})`).toEqual([])
    expect(problems.console.filter((m) => !benign(m)), problems.console.join('\n')).toEqual([])
    await context.close()
  })
})
