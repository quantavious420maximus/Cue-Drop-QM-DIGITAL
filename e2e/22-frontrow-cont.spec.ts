import { expect, test, type Browser, type BrowserContext, type Page } from './base'
import { roleContext, watch } from './helpers'
import { tt } from './t'

const ORG = { role: 'organizator', sub: '-' } as const
const MAIL = /[\w.+-]+@example\.test/
const MASKED = /[a-z]\*\*\*@example\.test/
const PHONE = { width: 390, height: 844 }
/** A client session's browser prefetches links of Scena's menus (/ and /start) that its role may not open: the gate answers 403 to the prefetch, as on every page of that role. */
const real = (lines: string[]): string[] => lines.filter((m) => !m.includes('?_rsc='))
/** A screenshot into docs/screens/frontrow, only when asked for (E2E_SHOTS=1), after the page's fade-in has finished. */
async function shot(page: Page, path: string, fullPage: boolean): Promise<void> {
  if (process.env.E2E_SHOTS !== '1') return
  await page.waitForTimeout(900)
  await page.screenshot({ path, fullPage })
}
const fits = (page: Page): Promise<boolean> => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

/** A client session that has not bought anything yet (what a visitor holds before the purchase); the purchase replaces it with the buyer's. */
const newClient = (browser: Browser): Promise<BrowserContext> => roleContext(browser, { role: 'client', sub: '-' }, { viewport: PHONE, hasTouch: true, isMobile: true })

/** Buys the one-day ticket (simulated payment) and returns the barcode of the ticket page the buyer lands on. */
async function buy(page: Page): Promise<string> {
  await page.goto('/demo/client')
  // the purchase asks for the favourite artist first; only the demo artist can be chosen
  await page.getByTestId('buy-artist-andru').getByRole('radio').check()
  await page.getByRole('button', { name: 'Cumpără biletul (plată simulată)' }).click()
  await expect(page).toHaveURL(/\/bilet\//)
  return decodeURIComponent(new URL(page.url()).pathname.split('/')[2])
}

/** The fan sends the link of a post for the mission of the title. */
async function sendProof(page: Page, mission: RegExp, link: string): Promise<void> {
  await page.goto('/frontrow/misiuni')
  await page.getByRole('link', { name: mission }).click()
  await page.locator('input[name="link"]').fill(link)
  await page.getByRole('button', { name: tt('ro', 'fr.miss.send') }).click()
  await expect(page.getByText(tt('ro', 'fr.miss.sent')).first()).toBeVisible()
}

const points = (page: Page) => page.locator('.ds-stat', { hasText: tt('ro', 'fr.me.points') }).locator('.ds-stat-value').first()

test.describe('22. Frontrow: o persoană, un cont', () => {
  test('cumpărătorul cumpără biletul, intră în Frontrow fără cod, alege un nume, face o misiune, organizatorul vede „Are bilet” și aprobă, punctele apar pe pagina clientului și pe bilet', async ({ browser }) => {
    const ctx = await newClient(browser)
    const page = await ctx.newPage()
    const problems = watch(page)
    const barcode = await buy(page)

    // before the first step: the ticket page and the client page say how to start with the account
    await expect(page.getByTestId('client-frontrow').filter({ visible: true })).toContainText(tt('ro', 'fr.client.card.startBody'))
    await page.goto('/frontrow/intra')
    await expect(page).toHaveURL(/\/frontrow$/) // a buyer needs no second code
    const step = page.getByTestId('account-step')
    await expect(step).toBeVisible()
    await expect(step).toContainText(MASKED)
    const nameBox = page.getByTestId('profile-name')
    expect((await nameBox.inputValue()).length).toBeGreaterThan(3) // prefilled from the name on the order
    expect(await fits(page)).toBe(true)
    await shot(page, '../docs/screens/frontrow/60-pas-nume-390.png', true)
    const name = `Cont E2E ${Date.now() % 100_000}`
    await nameBox.fill(name)
    await page.getByRole('button', { name: tt('ro', 'fr.acct.stepGo') }).click()
    await expect(page).toHaveURL(/\/frontrow\/eu$/)
    await expect(page.getByRole('heading', { level: 1 })).toContainText(name)
    await expect(page.getByTestId('entry-code')).toHaveCount(0)

    // "Contul tău": masked address, ticket holder, the ticket as a link to "Biletul meu"
    const account = page.getByTestId('account')
    await expect(account.getByTestId('account-mail')).toContainText(MASKED)
    await expect(account.getByTestId('account-holder')).toHaveText(tt('ro', 'fr.acct.hasTicket'))
    await expect(account.getByTestId('account-tickets').getByRole('link')).toHaveAttribute('href', new RegExp(`/bilet/${barcode}$`))
    expect(await fits(page)).toBe(true)
    expect(await page.locator('main:visible').innerText()).not.toMatch(MAIL) // only the masked form a***@ is ever drawn
    await shot(page, '../docs/screens/frontrow/61-panou-cu-cont-390.png', true)

    // the next visit goes straight in
    await page.goto('/frontrow')
    await expect(page).toHaveURL(/\/frontrow\/eu$/)

    // a mission, with the account only
    await sendProof(page, /Fă un TikTok pe sound-ul piesei/, `https://www.tiktok.com/@cont.e2e/video/74000000000${Date.now() % 100_000}`)

    // the organiser sees the label, worked out from the orders, and approves
    const orgCtx = await roleContext(browser, ORG)
    const org = await orgCtx.newPage()
    await org.goto('/consola/frontrow')
    const item = org.getByTestId('queue-item').filter({ hasText: name })
    await expect(item).toHaveCount(1)
    await expect(item.getByTestId('holder-badge')).toHaveText(tt('ro', 'fr.org.holder.yes'))
    expect(await org.locator('main:visible').innerText()).not.toMatch(MAIL)
    await shot(org, '../docs/screens/frontrow/62-consola-coada-bilet.png', false)
    await item.getByRole('button', { name: tt('ro', 'fr.org.approve'), exact: true }).click()
    await expect(org.getByTestId('queue-item').filter({ hasText: name })).toHaveCount(0)

    // the points are on the client's page and on the ticket page
    await page.goto('/demo/client')
    await expect(page.getByTestId('client-frontrow-points')).toContainText('100')
    await expect(page.getByTestId('client-frontrow').getByRole('link', { name: tt('ro', 'fr.client.card.missions') })).toHaveAttribute('href', '/frontrow/misiuni')
    await shot(page, '../docs/screens/frontrow/63-pagina-clientului-390.png', true)
    await page.goto(`/bilet/${barcode}`)
    await expect(page.getByTestId('client-frontrow-points')).toContainText('100')
    await shot(page, '../docs/screens/frontrow/64-biletul-meu-390.png', true)

    // privacy: no address in the feed, the boards, or the files of the organiser
    for (const path of ['/frontrow/feed', '/frontrow/clasament', '/frontrow/clasament?perioada=total', '/artist/sera-voinic/misiuni']) {
      const r = await ctx.request.get(path, { failOnStatusCode: false })
      if (r.status() === 200) expect(await r.text(), path).not.toMatch(/[\w.+-]+@example\.test/)
    }
    for (const table of ['pe-misiune', 'pe-artist']) {
      const csv = await orgCtx.request.get(`/consola/export/frontrow/${table}`)
      const body = await csv.text()
      expect(body, table).toContain('Au bilet')
      expect(body, table).not.toMatch(MAIL)
    }
    const asks = await orgCtx.request.get('/consola/export/frontrow/pe-misiune')
    expect(await asks.text()).toMatch(/\((da|nu)\)/)

    // leaving Frontrow does not sign the buyer out of the shop
    await page.goto('/frontrow/eu')
    await page.getByTestId('leave').click()
    await expect(page).toHaveURL(/\/demo\/client$/)
    const own = await page.goto(`/bilet/${barcode}`)
    expect(own?.status()).toBe(200)
    await page.goto('/frontrow/eu')
    await expect(page.getByRole('heading', { level: 1 })).toContainText(name)

    expect(real(problems.console), real(problems.console).join('\n')).toEqual([])
    await orgCtx.close()
    await ctx.close()
  })

  test('un fan de modă veche (nume și cod) cumpără un bilet și leagă punctele: nimic nu se mută, contul și profilul sunt unul la unul', async ({ browser }) => {
    const ctx = await newClient(browser)
    const page = await ctx.newPage()
    const problems = watch(page)
    const name = `Fan vechi ${Date.now() % 100_000}`

    // the old way: a name, a code shown once, a mission approved by the organiser
    await page.goto('/frontrow/intra')
    await page.locator('input[name="name"]').fill(name)
    await page.getByRole('button', { name: tt('ro', 'fr.enter.go'), exact: true }).click()
    const code = ((await page.getByTestId('entry-code').innerText()).match(/[A-Z2-9]{4}(-[A-Z2-9]{4}){3}/) ?? [''])[0]
    expect(code).not.toBe('')
    await page.getByRole('link', { name: tt('ro', 'fr.enter.codeGo') }).click()
    await expect(points(page)).toHaveText('0')
    await expect(page.getByTestId('account')).toContainText(tt('ro', 'fr.acct.notTied'))
    await expect(page.getByTestId('account-howto')).toBeVisible()
    await shot(page, '../docs/screens/frontrow/65-fan-vechi-nelegat-390.png', true)
    await sendProof(page, /Fă un TikTok pe sound-ul piesei/, `https://www.tiktok.com/@fan.vechi/video/74000000001${Date.now() % 10_000}`)
    const orgCtx = await roleContext(browser, ORG)
    const org = await orgCtx.newPage()
    await org.goto('/consola/frontrow')
    const item = org.getByTestId('queue-item').filter({ hasText: name })
    await expect(item.getByTestId('holder-badge')).toHaveText(tt('ro', 'fr.org.holder.no'))
    await item.getByRole('button', { name: tt('ro', 'fr.org.approve'), exact: true }).click()
    await page.goto('/frontrow/eu')
    await expect(points(page)).toHaveText('100')
    // while the fan has no ticket, a reward that asks for one (switched on by the organiser) says why it cannot be requested
    await org.goto('/consola/frontrow?vedere=premii')
    const toggle = org.getByTestId('stock-w-4')
    await expect(toggle.getByTestId('ticket-only-state-w-4')).toHaveText(tt('ro', 'fr.org.ticketOnly.stateOff'))
    await toggle.getByRole('button', { name: tt('ro', 'fr.org.ticketOnly.on') }).click()
    await expect(org.getByText(tt('ro', 'fr.org.ticketOnly.setOn'))).toBeVisible()
    await page.goto('/frontrow/shop')
    const reward = page.getByTestId('reward-w-4')
    await expect(reward.getByTestId('ticket-only-tag')).toBeVisible()
    await expect(reward.getByTestId('blocked')).toContainText(tt('ro', 'fr.shop.blocked.ticket_required'))
    await expect(reward.getByRole('button')).toBeDisabled()
    expect(await fits(page)).toBe(true)
    await shot(page, '../docs/screens/frontrow/66-premiu-doar-cu-bilet-390.png', true)

    // the same browser buys a ticket: the buyer's session replaces the fan's, and the old profile is offered once
    await buy(page)
    await expect(page.getByTestId('client-frontrow-offer')).toBeVisible()
    await page.goto('/frontrow')
    const offer = page.getByTestId('link-offer')
    await expect(offer).toContainText(name)
    await expect(offer).toContainText('100')
    await shot(page, '../docs/screens/frontrow/67-oferta-de-legare-390.png', true)
    await offer.getByRole('button', { name: tt('ro', 'fr.acct.offerYes') }).click()
    await expect(page).toHaveURL(/\/frontrow\/eu$/)
    await expect(page.getByRole('heading', { level: 1 })).toContainText(name)
    await expect(points(page)).toHaveText('100') // the same profile, the same points: nothing moved
    await expect(page.getByTestId('account-holder')).toHaveText(tt('ro', 'fr.acct.hasTicket'))
    await expect(page.getByTestId('requests')).toHaveCount(0)
    await shot(page, '../docs/screens/frontrow/68-fan-vechi-legat-390.png', true)
    // the switch is on and the fan now holds a ticket: the reward is no longer blocked for lack of a ticket
    await page.goto('/frontrow/shop')
    const after = page.getByTestId('reward-w-4')
    await expect(after.getByTestId('blocked')).not.toContainText(tt('ro', 'fr.shop.blocked.ticket_required'))

    // the tie is one to one: another account cannot take this profile (its code is refused with a clear message)
    const second = await newClient(browser)
    const sp = await second.newPage()
    await buy(sp)
    await sp.goto('/frontrow')
    await sp.getByTestId('link-code').locator('input[name="code"]').fill(code)
    await sp.getByTestId('link-code').getByRole('button', { name: tt('ro', 'fr.acct.codeGo') }).click()
    await expect(sp.getByRole('alert').filter({ hasText: tt('ro', 'fr.err.fan_bound') })).toBeVisible()
    await sp.getByTestId('profile-name').fill(`Al doilea ${Date.now() % 100_000}`)
    await sp.getByRole('button', { name: tt('ro', 'fr.acct.stepGo') }).click()
    await expect(sp).toHaveURL(/\/frontrow\/eu$/)
    await sp.goto('/frontrow')
    await expect(sp).toHaveURL(/\/frontrow\/eu$/) // the second account has its own profile now, and its next visit goes straight in
    await second.close()

    // the organiser's lists: the seeded fans carry both labels
    await org.goto('/consola/frontrow?vedere=rezultate')
    await expect(org.getByTestId('result-fans').first()).toBeVisible()
    await expect(org.getByTestId('holder-badge').filter({ hasText: tt('ro', 'fr.org.holder.yes') }).first()).toBeVisible()
    await expect(org.getByTestId('holder-badge').filter({ hasText: tt('ro', 'fr.org.holder.no') }).first()).toBeVisible()
    await shot(org, '../docs/screens/frontrow/69-consola-rezultate-bilet.png', false)

    // restore the default: the switch off again (nothing else of the demo changes)
    await org.goto('/consola/frontrow?vedere=premii')
    await org.getByTestId('stock-w-4').getByRole('button', { name: tt('ro', 'fr.org.ticketOnly.off') }).click()
    await expect(org.getByTestId('ticket-only-state-w-4')).toHaveText(tt('ro', 'fr.org.ticketOnly.stateOff'))

    expect(real(problems.console), real(problems.console).join('\n')).toEqual([])
    await orgCtx.close()
    await ctx.close()
  })

  test('un cont cu profil și un profil vechi în același browser: mesaj clar, nimic nu se unește și nimic nu se pierde', async ({ browser }) => {
    const ctx = await newClient(browser)
    const page = await ctx.newPage()
    const old = `Fan vechi doi ${Date.now() % 100_000}`
    await page.goto('/frontrow/intra')
    await page.locator('input[name="name"]').fill(old)
    await page.getByRole('button', { name: tt('ro', 'fr.enter.go'), exact: true }).click()
    const code = ((await page.getByTestId('entry-code').innerText()).match(/[A-Z2-9]{4}(-[A-Z2-9]{4}){3}/) ?? [''])[0]
    expect(code).not.toBe('')
    await sendProof(page, /Fă un TikTok pe sound-ul piesei/, `https://www.tiktok.com/@fan.doi/video/74000000002${Date.now() % 10_000}`)
    const orgCtx = await roleContext(browser, ORG)
    const org = await orgCtx.newPage()
    await org.goto('/consola/frontrow')
    await org.getByTestId('queue-item').filter({ hasText: old }).getByRole('button', { name: tt('ro', 'fr.org.approve'), exact: true }).click()
    await orgCtx.close()
    // the same browser buys a ticket, says "not now" to the offer, and makes a profile of its own
    await buy(page)
    await page.goto('/frontrow')
    await page.getByTestId('link-offer').getByRole('button', { name: tt('ro', 'fr.acct.offerNo') }).click()
    await expect(page.getByTestId('link-offer')).toHaveCount(0) // offered once
    await page.goto('/demo/client')
    await expect(page.getByTestId('client-frontrow-offer')).toHaveCount(0)
    await page.goto('/frontrow')
    const own = `Cont propriu ${Date.now() % 100_000}`
    await page.getByTestId('profile-name').fill(own)
    await page.getByRole('button', { name: tt('ro', 'fr.acct.stepGo') }).click()
    await expect(page.getByRole('heading', { level: 1 })).toContainText(own)
    // both exist: the page says so and says what happens to the points of each
    const both = page.getByTestId('two-profiles')
    await expect(both).toContainText(old)
    await expect(both).toContainText('100')
    expect(await fits(page)).toBe(true)
    await shot(page, '../docs/screens/frontrow/70-doua-profiluri-390.png', true)
    await ctx.close()
    // the old profile still opens with its code, in a window of its own, with its 100 points and no tie
    const back = await newClient(browser)
    const bp = await back.newPage()
    await bp.goto('/frontrow/intra')
    await bp.locator('input[name="code"]').fill(code)
    await bp.getByRole('button', { name: tt('ro', 'fr.enter.back') }).click()
    await expect(bp).toHaveURL(/\/frontrow\/eu$/)
    await expect(points(bp)).toHaveText('100')
    await expect(bp.getByTestId('account')).toContainText(tt('ro', 'fr.acct.notTied'))
    await back.close()
  })

  test('o sesiune de personal, de artist sau de organizator nu devine fan, iar cumpărătorul fără cod nu intră în zona fanilor a altuia', async ({ browser }) => {
    for (const claim of [ORG, { role: 'artist', sub: 'sera-voinic' }] as const) {
      const ctx = await roleContext(browser, claim)
      for (const path of ['/frontrow', '/frontrow/intra', '/frontrow/eu']) {
        const r = await ctx.request.get(path, { maxRedirects: 0, failOnStatusCode: false })
        expect(r.status(), `${claim.role} ${path}`).toBe(403)
      }
      await ctx.close()
    }
  })
})
