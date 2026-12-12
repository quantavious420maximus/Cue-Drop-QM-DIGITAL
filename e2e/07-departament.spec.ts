import { expect, test, type Page } from './base'
import { enterWithLink, inviteHolder, main } from './helpers'

/** The home of a department opens on its people; the requests are one tab away. The tab answers once the page is hydrated, so the click is tried until it is the chosen one. */
async function openRequests(page: Page, id: string): Promise<void> {
  await page.goto(`/consola/departament/${id}`)
  const tab = page.getByRole('tab', { name: /^Cereri/ })
  await expect(async () => {
    if ((await tab.getAttribute('aria-selected')) !== 'true') await tab.click()
    await expect(tab).toHaveAttribute('aria-selected', 'true', { timeout: 2_000 })
  }).toPass({ timeout: 30_000 })
}

async function sendRequest(head: Page, what: string): Promise<void> {
  await openRequests(head, 'dep-01')
  const form = head.getByRole('form', { name: 'Trimite o cerere' })
  await form.getByRole('combobox', { name: 'Către departamentul' }).selectOption({ label: '02 · Producție executivă' })
  await form.getByRole('textbox', { name: 'Ce ceri' }).fill(what)
  await form.getByRole('button', { name: 'Trimite cererea' }).click()
  await expect(head.getByRole('region', { name: /Cereri primite, Cereri trimise/ }).getByRole('listitem').filter({ hasText: what })).toBeVisible()
}

test.describe('7. Casa departamentului', () => {
  test('șeful unui departament își vede casa, trimite o cerere, celălalt o acceptă și o marchează făcută, iar un refuz cere motiv', async ({ page, browser }) => {
    const linkOne = await inviteHolder(page, 'Cap Unu', 'DG')
    const linkTwo = await inviteHolder(page, 'Cap Doi', 'F2')
    const one = await enterWithLink(browser, linkOne)
    const two = await enterWithLink(browser, linkTwo)
    const head = one.page
    const other = two.page

    // each lands on the home of its own department
    await expect(head).toHaveURL(/\/consola\/departament\/dep-01$/)
    await expect(main(head).getByRole('heading', { level: 1 })).toHaveText('01 · Direcție generală')
    await expect(main(head)).toContainText('Șef: Director general, Cap Unu.')
    await expect(other).toHaveURL(/\/consola\/departament\/dep-02$/)
    await expect(main(other).getByRole('heading', { level: 1 })).toHaveText('02 · Producție executivă')

    // a head sees its own department and the ones under it, never the one above: dep-02 answers to dep-01
    // (the app's own not-found page; its HTTP status stays 200 and the language and design are checked in 14-acces.spec.ts)
    await other.goto('/consola/departament/dep-01')
    await expect(other.getByTestId('not-found').getByRole('heading', { level: 1 })).toHaveText('Pagina nu există')
    await expect(other.getByRole('heading', { name: /Direcție generală/ })).toHaveCount(0)
    await other.goto('/consola/departament/dep-02')

    await sendRequest(head, 'zece oameni la poarta 2')
    await sendRequest(head, 'a doua cerere, de refuzat')

    await openRequests(other, 'dep-02')
    const received = other.getByRole('region', { name: /Cereri primite, Cereri trimise/ })
    const first = received.getByRole('listitem').filter({ hasText: 'zece oameni la poarta 2' })
    await expect(first).toContainText('De la Direcție generală')
    await expect(first).toContainText('Trimisă')
    await first.getByRole('button', { name: 'Acceptă' }).click()
    await expect(first).toContainText('Acceptată')
    await first.getByRole('button', { name: 'Marchează făcută' }).click()
    await expect(first).toContainText('Făcută')

    const second = received.getByRole('listitem').filter({ hasText: 'a doua cerere, de refuzat' })
    await second.getByRole('button', { name: 'Refuză' }).click()
    await expect(second.getByRole('button', { name: 'Trimite refuzul' })).toBeDisabled()
    await second.getByRole('textbox', { name: 'Motivul refuzului' }).fill('Nu avem oameni liberi în ziua aceea.')
    await second.getByRole('button', { name: 'Trimite refuzul' }).click()
    await expect(second).toContainText('Refuzată')

    // the sender sees both outcomes, the reason included
    await openRequests(head, 'dep-01')
    const sent = head.getByRole('region', { name: /Cereri primite, Cereri trimise/ })
    await expect(sent.getByRole('listitem').filter({ hasText: 'zece oameni la poarta 2' })).toContainText('Făcută')
    const refused = sent.getByRole('listitem').filter({ hasText: 'a doua cerere, de refuzat' })
    await expect(refused).toContainText('Refuzată')
    await expect(refused).toContainText('Nu avem oameni liberi în ziua aceea.')

    await one.context.close()
    await two.context.close()
  })
})
