import { expect, test, type Page } from './base'
import { main, postSub, roleContext, setQmLang, watch } from './helpers'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
/** `1998-07-01` as QM says it in English: `1 July 1998`. */
const english = (iso: string): string => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`

const panel = (page: Page) => page.getByTestId('qm-panel')

async function openQm(page: Page): Promise<void> {
  await page.goto('/control')
  await expect(page.getByTestId('control-map')).toBeVisible({ timeout: 90_000 })
  await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Event Control')
  if (!(await panel(page).isVisible())) await page.locator('.qm-orb').click()
  await expect(panel(page)).toBeVisible()
}

async function ask(page: Page, text: string): Promise<string> {
  const last = async (): Promise<string> => ((await page.getByTestId('qm-answer').last().textContent().catch(() => '')) ?? '').trim()
  const before = await last()
  await page.getByTestId('qm-input').fill(text)
  await page.getByTestId('qm-input').press('Enter')
  // the panel shows the newest answer: wait until it is another one
  await expect.poll(last, { timeout: 60_000 }).not.toBe(before)
  await expect.poll(last, { timeout: 60_000 }).not.toBe('')
  return last()
}

/** The day a date row of a record page holds. */
const dayOf = async (page: Page, field: string): Promise<string> => (await page.locator(`[data-testid="dosar-${field}"] time`).first().getAttribute('datetime')) ?? ''
const textOf = async (page: Page, field: string): Promise<string> => ((await page.getByTestId(`dosar-${field}`).first().textContent()) ?? '').trim()

test.describe('26. QM știe tot despre oameni și contracte: aceleași valori ca paginile', () => {
  // QM answers in English whatever language the question is in
  test.beforeAll(async ({ browser }) => setQmLang(browser, 'en'))

  test('proprietarul întreabă în română: nașterea, contractul și semnarea, semnatarii unui contract; răspunsurile sunt în engleză și au valorile paginilor', async ({ page }) => {
    const problems = watch(page)
    // the values as the pages show them
    await page.goto('/consola/oameni/64a.3')
    await expect(page.getByTestId('dosar-persoana')).toBeVisible()
    await expect(page.getByTestId('dosar-persoana').getByText('Date de demo, inventate').first()).toBeVisible()
    const name = (await main(page).getByRole('heading', { level: 1 }).textContent())?.trim() ?? ''
    expect(name).not.toBe('')
    const born = await dayOf(page, 'date_of_birth')
    const firmContract = /CTR-\d{4}-\d{3}/.exec(await textOf(page, 'contract_number'))?.[0] ?? ''
    const firmSigned = await dayOf(page, 'firm_contract_signed_at')
    expect([born, firmContract, firmSigned].every((v) => v !== '')).toBe(true)
    await page.goto('/consola/contracte/ctr-033')
    await expect(page.getByTestId('dosar-contract')).toBeVisible()
    const contractSigned = await dayOf(page, 'signed_at')
    const organiser = await textOf(page, 'org_signatory_name')
    const firmSigner = await textOf(page, 'firm_signatory_name')
    const number = await textOf(page, 'number')
    expect(number).toBe('CTR-2026-033')

    await openQm(page)
    const bornSaid = await ask(page, `Când s-a născut ${name.split(' ')[0]} de la blocul sanitar 3?`)
    expect(bornSaid).toContain(english(born))
    expect(bornSaid).toContain(name)
    const contractSaid = await ask(page, `Ce contract are ${name} și când a fost semnat?`)
    expect(contractSaid).toContain(firmContract)
    expect(contractSaid).toContain(english(firmSigned))
    const signedSaid = await ask(page, 'Cine a semnat contractul cu firma Sanitar Demo Șase și la ce dată?')
    for (const v of [number, organiser, firmSigner, english(contractSigned)]) expect(signedSaid).toContain(v)
    // the answers are in English
    expect(signedSaid).toMatch(/signed on .* for the organiser/)
    expect(await ask(page, 'Numărul contractului cu firma Curat Demo Cinci?')).toMatch(/CTR-2026-029/)
    expect(problems.console.filter((m) => !/WebGL|GL Driver|THREE|preloaded/i.test(m))).toEqual([])
  })

  test('jurnalul QM arată marcajul „date personale” pe schimburile cu date personale, cu cine a întrebat', async ({ page }) => {
    await page.goto('/consola/qm')
    const log = page.getByTestId('qm-log')
    const row = log.getByRole('row', { name: /s-a născut/ }).first()
    await expect(row).toBeVisible()
    await expect(row).toContainText('Proprietar')
    await expect(row.getByTestId('qm-log-personal')).toHaveText('date personale')
    // an answer with no personal data carries no mark
    expect(await log.getByRole('row').filter({ hasText: 'Numărul contractului cu firma Curat' }).first().getByTestId('qm-log-personal').count()).toBe(0)
  })

  test('un șef de departament: omul din afara părții lui e refuzat, al lui e văzut fără nașterea și plata, în pagină și în QM', async ({ browser, page }) => {
    // the values the owner sees, to be sure none of them reaches the head
    await page.goto('/consola/oameni/F46')
    const outsideName = (await main(page).getByRole('heading', { level: 1 }).textContent())?.trim() ?? ''
    const outsideBorn = await dayOf(page, 'date_of_birth')
    await page.goto('/consola/oameni/64a.3.1.1')
    const ownBorn = await dayOf(page, 'date_of_birth')
    const ownPhone = await textOf(page, 'work_phone')

    const context = await roleContext(browser, { role: 'post', sub: postSub('F64') })
    const head = await context.newPage()
    // a person out of the head's part does not exist for the head: the app's own „nu există” page
    await head.goto('/consola/oameni/F46')
    await expect(head.getByTestId('not-found').getByRole('heading', { level: 1 })).toHaveText('Pagina nu există')
    await head.goto('/consola/oameni/64a.3.1.1')
    await expect(head.getByTestId('dosar-work_phone')).toHaveText(ownPhone)
    await expect(head.getByTestId('dosar-date_of_birth')).toHaveCount(0)
    await expect(head.getByTestId('dosar-pay_basis')).toHaveCount(0)
    await head.goto('/consola/contracte/ctr-001')
    await expect(head.getByTestId('not-found').getByRole('heading', { level: 1 })).toHaveText('Pagina nu există')

    await openQm(head)
    const refused = await ask(head, `Când s-a născut ${outsideName}?`)
    expect(refused).toMatch(/not in your part/)
    expect(refused).not.toContain(english(outsideBorn))
    const own = await ask(head, 'Când s-a născut Nelu Scânteieru?')
    expect(own).toMatch(/can be seen only by the owner and the organiser/)
    expect(own).not.toContain(english(ownBorn))
    await context.close()
  })

  test('Creierul și exportul: datele personale doar în sesiunea proprietarului', async ({ page }) => {
    await page.goto('/consola/creierul?q=Paula')
    await expect(page.getByTestId('creierul-hit').first()).toBeVisible()
    await expect(page.getByTestId('creierul-personal').first()).toBeVisible()
    const zip = await page.request.get('/consola/creierul/export')
    expect(zip.status()).toBe(200)
  })
})
