import { expect, test, type Browser, type Page } from './base'
import { DEMO_CLOCK_MUTATION } from '../src/lib/control-client'
import { main, setQmLang, watch } from './helpers'

const map = (page: Page) => page.getByTestId('control-map')
const panel = (page: Page) => page.getByTestId('qm-panel')

async function openControl(page: Page): Promise<void> {
  await page.goto('/control')
  await expect(map(page)).toBeVisible({ timeout: 90_000 })
  await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Event Control')
  if (!(await panel(page).isVisible())) await page.locator('.qm-orb').click()
  await expect(panel(page)).toBeVisible()
}

/** The flat map, the way 08 forces it: the person asked for less motion. */
async function flatControl(browser: Browser) {
  const context = await browser.newContext({ storageState: 'e2e-results/owner.json', reducedMotion: 'reduce', viewport: { width: 1280, height: 720 }, baseURL: process.env.E2E_BASE_URL })
  const page = await context.newPage()
  await openControl(page)
  await expect(map(page)).toHaveAttribute('data-mode', 'flat')
  return { context, page }
}

async function ask(page: Page, text: string): Promise<string> {
  const last = async (): Promise<string> => (await page.getByTestId('qm-answer').last().textContent({ timeout: 1000 }).catch(() => null)) ?? ''
  const before = await last()
  await page.getByTestId('qm-input').fill(text)
  await page.getByTestId('qm-input').press('Enter')
  // the window shows the latest exchange only: a new answer is a text that is not the old one
  await expect.poll(async () => (await last()) !== '' && (await last()) !== before, { timeout: 60_000 }).toBe(true)
  return last()
}

/**
 * The map empty of people: everybody an earlier test sent (the one-team and two-team orders of spec 23 are never recalled there) is called back and
 * the page waits until they stand at their posts again. The store is shared by the whole run and a walk takes real time, so a test that counts what
 * is walking must not start while somebody else's people still are.
 */
async function emptyMap(page: Page): Promise<void> {
  await ask(page, 'rechemă oamenii')
  await expect.poll(async () => (await walkers(page)).length + Object.keys(await gaps(page)).length, { timeout: 240_000, intervals: [1000] }).toBe(0)
}

interface Mark {
  id: string
  x: number
  y: number
  walking: boolean
  t: number
  from: string
  to: string
}
const walkers = (page: Page): Promise<Mark[]> =>
  page.getByTestId('ground-map').evaluate((svg) =>
    [...svg.querySelectorAll('[data-walker]')].map((c) => ({ id: c.getAttribute('data-walker') ?? '', x: Number(c.getAttribute('cx')), y: Number(c.getAttribute('cy')), walking: c.getAttribute('data-walking') === '1', t: Number(c.getAttribute('data-t')), from: c.getAttribute('data-from') ?? '', to: c.getAttribute('data-to') ?? '' })),
  )
const ringed = (page: Page, id: string): Promise<{ x: number; y: number } | null> =>
  page.getByTestId('ground-map').evaluate((svg, who) => {
    const c = svg.querySelector(`[data-person="${who}"]`)
    return c ? { x: Number(c.getAttribute('cx')), y: Number(c.getAttribute('cy')) } : null
  }, id)
const gaps = (page: Page): Promise<Record<string, { x: number; y: number }>> =>
  page.getByTestId('ground-map').evaluate((svg) => Object.fromEntries([...svg.querySelectorAll('[data-gap]')].map((c) => [c.getAttribute('data-gap') ?? '', { x: Number(c.getAttribute('cx')), y: Number(c.getAttribute('cy')) }])))
const lineEnd = (page: Page, from: string, to: string): Promise<{ x: number; y: number } | null> =>
  page.getByTestId('ground-map').evaluate((svg, key) => {
    const pts = svg.querySelector(`[data-walk-line="${key}"]`)?.getAttribute('points')?.trim().split(' ')
    const last = pts?.[pts.length - 1]?.split(',').map(Number)
    return last ? { x: last[0], y: last[1] } : null
  }, `${from}>${to}`)

test.describe('24. Mersul oamenilor pe harta plată și camerele pe harta 3D', () => {
  // these tests are about the Romanian engine; QM's default language is English, so the owner's setting is Romanian for their length
  test.beforeAll(async ({ browser }) => setQmLang(browser, 'ro'))
  test.afterAll(async ({ browser }) => setQmLang(browser, 'en'))

  test('harta plată: doi oameni pleacă, merg pe alei, ajung; locul de plecare arată golul; rechemarea îi aduce înapoi', async ({ browser }) => {
    test.setTimeout(420_000)
    const { context, page } = await flatControl(browser)
    const problems = watch(page)
    await emptyMap(page)
    expect(await ask(page, 'trimite 2 oameni de la crowd management la poarta 1')).toMatch(/Am cerut/)
    expect(await ask(page, 'trimite 2 oameni de la crowd management la poarta 2')).toMatch(/Am cerut/)

    // two teams at once: everyone leaves their post (a gap stays there), each leg has its route line and one label
    await expect.poll(async () => (await walkers(page)).length, { timeout: 30_000 }).toBeGreaterThanOrEqual(4)
    const start = await walkers(page)
    const legs = new Set(start.map((w) => `${w.from}>${w.to}`))
    expect(legs.size).toBeGreaterThanOrEqual(2)
    for (const leg of legs) {
      await expect(page.locator(`[data-walk-line="${leg}"]`)).toHaveCount(1)
      await expect(page.locator(`[data-walk-label="${leg}"]`)).toHaveCount(1)
      expect(await page.locator(`[data-walk-label="${leg}"]`).textContent()).toMatch(/ s/)
    }
    // where each leg ends (the last point of its route line), read while they walk: once they have arrived the line is gone
    const destination = new Map<string, { x: number; y: number }>()
    for (const leg of legs) {
      const [from, to] = leg.split('>')
      const end = await lineEnd(page, from, to)
      expect(end, `route line of ${leg}`).not.toBeNull()
      destination.set(leg, end!)
    }
    const away = await gaps(page)
    for (const w of start) expect(away[w.id], `gap of ${w.id}`).toBeDefined()
    // nobody is drawn twice: a walker is not also in a ring
    for (const w of start) expect(await ringed(page, w.id)).toBeNull()

    // the marker moves (a few discrete steps with reduced motion), and ends at the destination
    const first = start[0]
    await expect.poll(async () => (await walkers(page)).find((w) => w.id === first.id && (w.x !== first.x || w.y !== first.y)) ?? null, { timeout: 40_000 }).not.toBeNull()
    // they all arrive: the last thing seen of each is on the way (the last step with reduced motion), then the map has the person standing in the ring of the destination
    const last = new Map<string, Mark>()
    await expect
      .poll(
        async () => {
          const now = await walkers(page)
          for (const w of now) last.set(w.id, w)
          return now.length
        },
        { timeout: 150_000, intervals: [400] },
      )
      .toBe(0)
    for (const w of start) {
      const seen = last.get(w.id)!
      const to = destination.get(`${w.from}>${w.to}`)!
      const ring = await ringed(page, w.id)
      expect(ring, `${w.id} stands in the ring of the destination`).not.toBeNull()
      expect(Math.hypot(ring!.x - to.x, ring!.y - to.y), `${w.id} at the destination`).toBeLessThan(14)
      // nearer to the destination than where it started, and the last step seen was already close to it
      expect(Math.hypot(ring!.x - to.x, ring!.y - to.y)).toBeLessThan(Math.hypot(w.x - to.x, w.y - to.y))
      expect(seen.t, `${w.id} was seen late in its walk`).toBeGreaterThanOrEqual(0.6)
      // the spot it was seen at (the end of the walk when the data had not caught up yet) is the spot of the ring
      if (seen.t >= 1) expect(Math.hypot(ring!.x - seen.x, ring!.y - seen.y)).toBeLessThan(0.05)
    }
    // the gap stays at the origin while they are there
    expect(Object.keys(await gaps(page)).length).toBeGreaterThanOrEqual(4)

    // recall: they walk back, the gaps close
    expect(await ask(page, 'rechemă oamenii')).toMatch(/Am rechemat/)
    await expect.poll(async () => (await walkers(page)).some((w) => w.walking), { timeout: 30_000 }).toBe(true)
    await expect.poll(async () => Object.keys(await gaps(page)).length, { timeout: 200_000, intervals: [1000] }).toBe(0)
    for (const w of start) expect(await ringed(page, w.id), `${w.id} back at its post`).not.toBeNull()
    expect(problems.console.filter((m) => !/WebGL|GL Driver|THREE|preloaded/i.test(m)), problems.console.join('\n')).toEqual([])
    await context.close()
  })

  test('harta plată: butoanele hărții rămân apăsabile cât timp oamenii merg, fără mutarea paginii', async ({ browser }) => {
    test.setTimeout(240_000)
    const { context, page } = await flatControl(browser)
    await emptyMap(page)
    expect(await ask(page, 'trimite 2 oameni de la crowd management la poarta 3')).toMatch(/Am cerut/)
    await expect.poll(async () => (await walkers(page)).length, { timeout: 30_000 }).toBeGreaterThanOrEqual(2)
    const svg = page.getByTestId('flat-surface').locator('svg').first()
    const surface = await page.getByTestId('flat-surface').boundingBox()
    const start = await svg.getAttribute('viewBox')
    await page.getByRole('button', { name: 'Apropie' }).click()
    await expect.poll(() => svg.getAttribute('viewBox')).not.toBe(start)
    // the layer never takes a click away from a control
    const pointer = await page.getByTestId('flat-walkers').evaluate((g) => getComputedStyle(g).pointerEvents)
    expect(pointer).toBe('none')
    expect(await page.getByTestId('flat-surface').boundingBox()).toEqual(surface)
    await page.getByRole('button', { name: 'Vedere de ansamblu' }).click()
    // leave the map as found: the next test counts on an empty one
    await emptyMap(page)
    await context.close()
  })

  test('camere, momentul aglomerat: la 17:30 coada de la intrarea de nord-vest e peste prag, QM propune, „Da” trimite oameni care se văd pe harta plată și pe cea 3D', async ({ browser }) => {
    test.setTimeout(300_000)
    const owner = await browser.newContext({ storageState: 'e2e-results/owner.json', viewport: { width: 1280, height: 720 }, baseURL: process.env.E2E_BASE_URL })
    const set = async (day: string | null, minute: number | null) => {
      const r = await owner.request.post('/api/graphql', { data: { query: DEMO_CLOCK_MUTATION, variables: { day, minute } } })
      expect(r.ok()).toBe(true)
      const body = (await r.json()) as { data?: { scena_setDemoClock?: { ok: boolean } } }
      expect(body.data?.scena_setDemoClock?.ok).toBe(true)
    }
    try {
      const flat = await browser.newContext({ storageState: 'e2e-results/owner.json', reducedMotion: 'reduce', viewport: { width: 1280, height: 720 }, baseURL: process.env.E2E_BASE_URL })
      const page = await flat.newPage()
      const problems = watch(page)
      // everybody the earlier tests sent is called back on the real clock first: people sent at the real time are not on the map of a July afternoon, so a recall made after the clock moved cannot see them
      await openControl(page)
      await emptyMap(page)
      await set('2026-07-09', 17 * 60 + 30)
      await openControl(page)
      await ask(page, 'rechemă oamenii')
      // whoever the earlier tests sent has walked home by now (the gaps are closed): the proposal below starts from an empty map
      await expect.poll(async () => (await walkers(page)).length + Object.keys(await gaps(page)).length, { timeout: 150_000, intervals: [1000] }).toBe(0)
      const said = await ask(page, 'cât de aglomerat e la intrarea de nord-vest')
      expect(said).toMatch(/Accesez camera C-\d+/)
      expect(said).toMatch(/peste prag/)
      expect(said).toMatch(/Vrei să trimit/)
      expect(said).not.toMatch(/aproximativ 0 |între 0 și 1/)
      await expect(page.getByTestId('qm-camera-tag')).toHaveText('cameră simulată')
      // the proposal is really a proposal: a „Da” is asked, nothing was sent yet
      await expect(page.getByRole('button', { name: /^Da/ })).toBeVisible()
      await expect(page.locator('[data-walker]')).toHaveCount(0)
      await page.getByRole('button', { name: /^Da/ }).click()
      await expect.poll(async () => (await page.getByTestId('qm-answer').last().textContent()) ?? '', { timeout: 60_000 }).toMatch(/Am cerut/)
      // people sent: on the flat map they leave their posts and walk
      await expect.poll(async () => (await walkers(page)).length, { timeout: 30_000 }).toBeGreaterThanOrEqual(1)
      await expect.poll(async () => Object.keys(await gaps(page)).length, { timeout: 10_000 }).toBeGreaterThanOrEqual(1)

      // the same people on the 3D map, when this browser can draw it
      const wide = await owner.newPage()
      const problems3 = watch(wide)
      await openControl(wide)
      await expect.poll(() => map(wide).getAttribute('data-mode'), { timeout: 45_000 }).toBe('3d').catch(() => undefined)
      if ((await map(wide).getAttribute('data-mode')) === '3d') {
        const canvas = map(wide).locator('canvas')
        await expect.poll(async () => Number((await canvas.getAttribute('data-people-walking')) ?? '0'), { timeout: 30_000 }).toBeGreaterThanOrEqual(1)
      } else test.info().annotations.push({ type: '3d', description: 'no WebGL in this browser: the 3D map was not checked here' })
      expect(problems.console.filter((m) => !/WebGL|GL Driver|THREE|preloaded/i.test(m)), problems.console.join('\n')).toEqual([])
      expect(problems3.console.filter((m) => !/WebGL|GL Driver|THREE|preloaded/i.test(m)), problems3.console.join('\n')).toEqual([])
      await ask(page, 'rechemă oamenii')
      await flat.close()
    } finally {
      await set(null, null)
      await owner.close()
    }
  })

  test('hartă 3D: markerele camerelor și conul camerei active apar în scenă, fără erori', async ({ page }) => {
    test.setTimeout(180_000)
    const problems = watch(page)
    await openControl(page)
    await expect.poll(() => map(page).getAttribute('data-mode'), { timeout: 45_000 }).toBe('3d').catch(() => undefined)
    test.skip((await map(page).getAttribute('data-mode')) !== '3d', 'no WebGL in this browser: the 3D map cannot be checked here')
    const canvas = map(page).locator('canvas')
    // off by default
    await expect(page.getByTestId('qm-camera-marks')).not.toBeChecked()
    expect(Number((await canvas.getAttribute('data-camera-markers')) ?? '0')).toBe(0)
    // the registry as the server gives it: one marker for each camera, drawn as two instanced meshes
    const registry = (await (await page.request.get('/api/qm/cameras')).json()) as { cameras: unknown[] }
    expect(registry.cameras.length).toBeGreaterThan(50)
    await page.getByTestId('qm-camera-marks').check()
    await expect.poll(async () => Number((await canvas.getAttribute('data-camera-markers')) ?? '0'), { timeout: 30_000 }).toBe(registry.cameras.length)
    // the cone of the camera QM talks about, while its reply is on screen
    await ask(page, 'QM, spune-mi unde se adună oamenii în zona blocului sanitar 6')
    await expect(page.getByTestId('qm-camera-tag')).toHaveText('cameră simulată')
    await expect(page.getByTestId('camera-tag-map')).toContainText('cameră simulată')
    await expect.poll(async () => (await canvas.getAttribute('data-camera-cone')) ?? '', { timeout: 20_000 }).toMatch(/^C-\d+:\d+$/)
    // cleared after: the next reply is not about a camera
    await ask(page, 'cât stoc are barul 6')
    await expect.poll(async () => await canvas.getAttribute('data-camera-cone'), { timeout: 20_000 }).toBeNull()
    await expect(page.getByTestId('camera-tag-map')).toHaveCount(0)
    // switched off again: the markers are gone
    await page.getByTestId('qm-camera-marks').uncheck()
    await expect.poll(async () => Number((await canvas.getAttribute('data-camera-markers')) ?? '0'), { timeout: 20_000 }).toBe(0)
    expect(problems.console.filter((m) => !/WebGL|GL Driver|THREE|preloaded/i.test(m)), problems.console.join('\n')).toEqual([])
  })
})
