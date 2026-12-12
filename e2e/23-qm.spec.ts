import { expect, test, type Page } from './base'
import { DEMO_CLOCK_MUTATION } from '../src/lib/control-client'
import { main, setQmLang, watch } from './helpers'

const panel = (page: Page) => page.getByTestId('qm-panel')

async function openQm(page: Page, query = ''): Promise<void> {
  await page.goto(`/control${query}`)
  await expect(page.getByTestId('control-map')).toBeVisible({ timeout: 90_000 })
  await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Event Control')
  if (!(await panel(page).isVisible())) await page.locator('.qm-orb').click()
  await expect(panel(page)).toBeVisible()
}

async function ask(page: Page, text: string): Promise<string> {
  const before = await page.getByTestId('qm-answer').count()
  await page.getByTestId('qm-input').fill(text)
  await page.getByTestId('qm-input').press('Enter')
  await expect(page.getByTestId('qm-answer')).toHaveCount(before === 0 ? 1 : before, { timeout: 60_000 }).catch(() => undefined)
  await expect.poll(async () => (await page.getByTestId('qm-answer').last().textContent()) ?? '', { timeout: 60_000 }).not.toBe('')
  return (await page.getByTestId('qm-answer').last().textContent()) ?? ''
}

test.describe('23. QM: întrebări, comenzi, jurnal', () => {
  // these tests are about the Romanian engine; QM's default language is English, so the owner's setting is Romanian for their length
  test.beforeAll(async ({ browser }) => setQmLang(browser, 'ro'))
  test.afterAll(async ({ browser }) => setQmLang(browser, 'en'))

  test('întreabă în română despre salarii, nume, stoc, firme și contracte', async ({ page }) => {
    const problems = watch(page)
    await openQm(page)
    const pay = await ask(page, 'Cu cât sunt plătiți?')
    expect(pay).toMatch(/demo/i)
    expect(pay).not.toMatch(/nu am date/i)
    const names = await ask(page, 'Cum se numesc oamenii de la poarta 2?')
    expect(names).toMatch(/persoane|persoană|Nu găsesc/)
    const stock = await ask(page, 'Au fost reaprovizionate stocurile la bar 6?')
    expect(stock).toMatch(/livrare|cerere/i)
    expect(await ask(page, 'Ce firme avem?')).toMatch(/firme/)
    expect(await ask(page, 'Ce contracte sunt semnate?')).toMatch(/contracte/)
    expect(problems.console.filter((m) => !/WebGL|GL Driver|THREE|preloaded/i.test(m))).toEqual([])
  })

  test('două echipe la o poartă, cu cursorul pe altă oră: QM face din acel moment prezentul, oamenii apar și se pot rechema', async ({ page }) => {
    const hourAgo = new Date(Date.now() - 3_600_000).toISOString()
    // what the page tells QM about where it is looking: on a page opened with ?t= in the address, the first message must carry that instant. Before the fix a busy
    // browser sent null (the cursor was in the address, not yet in the room), QM ordered people on a screen that looked at the past, asked no „Da”, and the order never showed.
    const viewAt: (string | null)[] = []
    page.on('request', (r) => {
      if (r.method() === 'POST' && r.url().endsWith('/api/qm/ask')) viewAt.push((JSON.parse(r.postData() ?? '{}') as { view_at?: string | null }).view_at ?? null)
    })
    await openQm(page, `?t=${encodeURIComponent(hourAgo)}`)
    const said = await ask(page, 'trimite 2 stewarzi la poarta 3 pentru a ajuta cu coada')
    expect(viewAt[0], 'the first message to QM carries the instant the screen looks at').not.toBeNull()
    expect(Math.abs(Date.parse(viewAt[0] as string) - Date.parse(hourAgo))).toBeLessThan(60_000)
    // the owner may move the clock: the moment the screen looked at was made the present and the order was done there at once (no „Da”, nothing brought back)
    expect(said).toMatch(/^Am făcut din \d\d:\d\d prezentul\./)
    expect(said).not.toMatch(/adus ecranul înapoi la acum/)
    await expect.poll(async () => (await page.getByTestId('qm-answer').last().textContent()) ?? '', { timeout: 60_000 }).toMatch(/Am cerut 2 oameni|Am cerut/)
    // visible in the latest events, who ordered it
    await expect(main(page).getByText(/Trimite 2 oameni/).first()).toBeVisible({ timeout: 30_000 })
    const recall = await ask(page, 'rechemă oamenii')
    expect(recall).toMatch(/Am rechemat|nu am pe cine rechema/)
    // the demo clock was moved by the anchor: back to the real hour, as the later specs expect
    expect((await page.request.post('/api/graphql', { data: { query: DEMO_CLOCK_MUTATION, variables: { day: null, minute: null } } })).ok()).toBe(true)
  })

  test('linia de stare a unei comenzi: directă, trimisă, confirmată de oameni (simulat), cu decizia ei; o propunere refuzată rămâne „Anulat”', async ({ page }) => {
    test.setTimeout(240_000)
    await openQm(page)
    await ask(page, 'trimite 2 stewarzi la poarta 2')
    const life = page.getByTestId('qm-life')
    await expect(life).toBeVisible()
    // every step is read from a record: the journal's direct mark, the two requests, then their rows as the people answer
    await expect(life.locator('[data-step="approved"]')).toHaveAttribute('data-state', 'done')
    await expect(life.locator('[data-step="approved"]')).toContainText('Comandă directă a proprietarului')
    await expect(life.locator('[data-step="sent"]')).toContainText('Trimis · 2 oameni')
    await expect(life.locator('[data-step="confirmed"]')).toContainText('Confirmat de oameni · 2 din 2 (simulat)', { timeout: 30_000 })
    await expect(life.locator('[data-step="confirmed"]')).toHaveAttribute('data-state', 'done')
    await expect(life.locator('[data-step="arrived"]')).toContainText(/Pe drum · au ajuns \d din 2|Ajuns · 2 din 2/)
    // the decision of the order, by its own id: the register opens that record, not just the list
    const decision = page.getByTestId('qm-life-decision')
    const href = (await decision.getAttribute('href')) ?? ''
    expect(href).toMatch(/^\/consola\/decizii\?punct=[^#]+#decizie-\d+$/)
    const id = href.split('#')[1]

    // a heavy action is proposed first; „Nu” leaves it cancelled, in words, on the screen
    await ask(page, 'redu volumul la scena mare')
    await expect(life.locator('[data-step="proposed"]')).toHaveAttribute('data-state', 'now')
    await expect(life.locator('[data-step="proposed"]')).toContainText('Propus · așteaptă confirmarea ta')
    await expect(life.locator('[data-step="sent"]')).toHaveAttribute('data-state', 'todo')
    await panel(page).getByRole('button', { name: 'Nu', exact: true }).click()
    await expect(life.locator('[data-step="approved"]')).toHaveAttribute('data-state', 'cancelled', { timeout: 60_000 })
    await expect(life.locator('[data-step="approved"]')).toContainText('Anulat')
    await expect(panel(page).getByRole('button', { name: 'Da, confirm' })).toHaveCount(0)

    // „Ce arde azi”: the task of a person sent somewhere links the place on the map
    await page.goto('/consola/semnale')
    const place = page.getByTestId('sem-place').first()
    await expect(place).toHaveAttribute('href', /^\/control\?(loc|zona)=/)

    // the decision's own link lands on the record: open, marked, in view
    await page.goto(href)
    const record = page.locator(`details[id="${id}"]`)
    await expect(record).toHaveAttribute('data-target', 'true')
    await expect(record).toHaveAttribute('open', '')
    await expect(record).toBeInViewport()

    await openQm(page)
    expect(await ask(page, 'rechemă oamenii')).toMatch(/Am rechemat|nu am pe cine rechema/)
  })

  test('propoziția proprietarului: două comenzi și o întrebare într-un singur mesaj', async ({ page }) => {
    await openQm(page)
    const text = await ask(page, 'trimite o echipă la barul numărul 6, și o echipă care să aprovizioneze stocul la blocul sanitar numărul 5, și spune-mi cine se ocupă de lumini la scena Beach, Please')
    expect(text).toMatch(/Lumini/)
    expect(text).toMatch(/2 comenzi/)
    await page.getByRole('button', { name: /^Da/ }).click()
    await expect.poll(async () => (await page.getByTestId('qm-answer').last().textContent()) ?? '', { timeout: 60_000 }).toMatch(/Am cerut/)
    const mode = await page.getByTestId('control-map').getAttribute('data-mode')
    if (mode === 'flat') await expect(page.getByTestId('ground-map').locator('[data-person]').first()).toBeVisible()
  })

  test('camerele: marcajul „cameră simulată” și refuzul de a urmări o persoană', async ({ page }) => {
    await openQm(page)
    await ask(page, 'QM, spune-mi unde se adună oamenii în zona blocului sanitar 6')
    await expect(page.getByTestId('qm-camera-tag')).toHaveText('cameră simulată')
    const refuse = await ask(page, 'găsește-mi bărbatul cu tricou roșu de la poarta 2')
    expect(refuse).toMatch(/nu recunosc persoane/)
  })

  test('jurnalul QM: schimburile apar, „fără răspuns” filtrează, CSV-ul se descarcă', async ({ page }) => {
    await page.goto('/consola/qm')
    await expect(page.getByTestId('qm-log')).toBeVisible()
    await expect(page.getByTestId('qm-log').getByText('Cu cât sunt plătiți?').first()).toBeVisible()
    await expect(page.getByText(/întrebările adresate lui QM se păstrează/i)).toBeVisible()
    await page.getByRole('link', { name: 'Fără răspuns' }).click()
    await expect(page.getByTestId('qm-log-count')).toBeVisible()
    const res = await page.request.get('/consola/qm/export')
    expect(res.status()).toBe(200)
    expect(res.headers()['content-type']).toContain('text/csv')
  })

  test('creierul: căutare și export Obsidian', async ({ page }) => {
    await page.goto('/consola/creierul?q=Lumini')
    await expect(page.getByTestId('creierul')).toBeVisible()
    await expect(page.getByTestId('creierul-hit').first()).toBeVisible()
    const zip = await page.request.get('/consola/creierul/export')
    expect(zip.status()).toBe(200)
    expect(zip.headers()['content-type']).toContain('application/zip')
  })
})
