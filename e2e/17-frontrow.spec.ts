import { expect, test, type Page } from './base'
import { fanSub } from '../src/domain/frontrow/actor'
import { clientSub, roleContext, setLang, watch } from './helpers'
import { tt } from './t'

const EM = String.fromCharCode(0x2014)
const ORG = { role: 'organizator', sub: '-' } as const
const SERA = { role: 'artist', sub: 'sera-voinic' } as const
const MATEI = { role: 'artist', sub: 'matei-zorila' } as const
const MISSION_RO = /Fă un TikTok pe sound-ul piesei/
const MISSION_EN = /Make a TikTok on the sound of the song/
const inDays = (n: number): string => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10)
const fits = (page: Page): Promise<boolean> => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)

/** The session of a fan that exists in the seed (and cannot be entered by code): signed with the throwaway secret of this run. */
const fanClaim = (fanId: string) => ({ role: 'client', sub: fanSub(fanId) }) as const

test.describe('17. Frontrow: misiuni cu puncte, în aceeași aplicație', () => {
  test('fanul intră, trimite linkul, organizatorul aprobă, fanul vede 100 de puncte, artistul vede doar actul lui', async ({ page, browser }) => {
    const problems = watch(page)
    const name = `Fan E2E ${Date.now() % 100_000}`

    // the fan: enters with a name, gets a one-time code of 16 characters in four groups
    await page.goto('/frontrow/intra')
    await page.locator('input[name="name"]').fill(name)
    await page.getByRole('button', { name: tt('ro', 'fr.enter.go'), exact: true }).click()
    await expect(page.getByTestId('entry-code')).toContainText(/^[\s\S]*[A-Z2-9]{4}(-[A-Z2-9]{4}){3}/)
    await page.getByRole('link', { name: tt('ro', 'fr.enter.codeGo') }).click()
    await expect(page).toHaveURL(/\/frontrow\/eu$/)
    await expect(page.getByRole('heading', { level: 1 })).toContainText(name)
    const points = page.locator('.ds-stat', { hasText: tt('ro', 'fr.me.points') }).locator('.ds-stat-value').first()
    await expect(points).toHaveText('0')

    // the mission: the AI and the automatic clips are shown as coming later and cannot be chosen; the own-content way sends the link
    await page.goto('/frontrow/misiuni')
    await page.getByRole('link', { name: MISSION_RO }).click()
    await expect(page.getByRole('radio', { name: new RegExp(tt('ro', 'fr.miss.way.ai')) })).toBeDisabled()
    await expect(page.getByRole('radio', { name: new RegExp(tt('ro', 'fr.miss.way.clipuri')) })).toBeDisabled()
    await expect(page.getByRole('radio', { name: new RegExp(tt('ro', 'fr.miss.way.propriu')) })).toBeChecked()
    await page.locator('input[name="link"]').fill('https://www.tiktok.com/@fan.e2e/video/7400000000000009999')
    await page.getByRole('button', { name: tt('ro', 'fr.miss.send') }).click()
    await expect(page.getByText(tt('ro', 'fr.miss.sent')).first()).toBeVisible()

    // the organiser (Scena's role, not the password): the post is in the queue; approving writes the base points once
    const orgCtx = await roleContext(browser, ORG)
    const org = await orgCtx.newPage()
    const orgProblems = watch(org)
    await org.goto('/consola/frontrow')
    const item = org.getByTestId('queue-item').filter({ hasText: name })
    await expect(item).toHaveCount(1)
    await item.getByRole('button', { name: tt('ro', 'fr.org.approve'), exact: true }).click()
    await expect(org.getByTestId('queue-item').filter({ hasText: name })).toHaveCount(0)
    await org.goto('/consola/frontrow?vedere=rezultate')
    await expect(org.getByText(tt('ro', 'fr.me.model')).first()).toBeVisible()
    await expect(org.getByText(tt('ro', 'fr.me.viewsNote'))).toBeVisible()

    // the fan sees the 100 points of the mission
    await page.goto('/frontrow/eu')
    await expect(points).toHaveText('100')
    await expect(page.getByText(tt('ro', 'fr.me.viewsNote')).first()).toBeVisible()

    // an artist proposes a mission for the own act: it is closed to fans until the organiser opens it
    const seraCtx = await roleContext(browser, SERA)
    const sera = await seraCtx.newPage()
    const seraProblems = watch(sera)
    await sera.goto('/artist/sera-voinic/misiuni')
    await expect(sera.getByRole('heading', { level: 1 })).toContainText('Sera Voinic')
    await expect(sera.getByText(name)).toBeVisible() // her approved post
    await expect(sera.getByText(MISSION_RO).first()).toBeVisible()
    // nothing of the other act: no mission, no name, no post
    await expect(sera.getByText('Matei Zorilă')).toHaveCount(0)
    await expect(sera.getByText(/Adu un prieten/)).toHaveCount(0)
    const title = `Refren cu ${name}`
    await sera.locator('input[name="title"]').fill(title)
    await sera.locator('input[name="deadline"]').fill(inDays(10))
    await sera.getByRole('button', { name: tt('ro', 'fr.art.send') }).click()
    await expect(sera.getByText(tt('ro', 'fr.art.proposed'))).toBeVisible()
    await page.goto('/frontrow/misiuni')
    await expect(page.getByText(title)).toHaveCount(0)
    await org.goto('/consola/frontrow')
    const proposal = org.getByTestId('proposal').filter({ hasText: title })
    await expect(proposal).toHaveCount(1)
    await proposal.getByRole('button', { name: tt('ro', 'fr.org.openIt') }).click()
    await expect(org.getByTestId('proposal').filter({ hasText: title })).toHaveCount(0)
    await page.goto('/frontrow/misiuni')
    await expect(page.getByText(title)).toBeVisible()

    // the menu of the console leads to it
    await org.goto('/consola')
    // the menu has five groups and only „Acum” starts open: „Fani și conținut” is opened first
    await org.getByTestId('nav-group-btn-fani').first().click()
    await org.getByRole('link', { name: 'FrontRow', exact: true }).first().click()
    await expect(org).toHaveURL(/\/consola\/frontrow$/)

    expect(problems.console, problems.console.join('\n')).toEqual([])
    // a role session's browser prefetches links of Scena's menus (/ and /start) that its role may not open: the gate answers 403 to the prefetch, as on every page of that role
    const real = (lines: string[]) => lines.filter((m) => !m.includes('?_rsc='))
    expect(real(orgProblems.console), real(orgProblems.console).join('\n')).toEqual([])
    expect(real(seraProblems.console), real(seraProblems.console).join('\n')).toEqual([])
    await orgCtx.close()
    await seraCtx.close()
  })

  test('artistul vede doar actul lui: celălalt act, zona fanilor și consola îi dau 403', async ({ browser }) => {
    const ctx = await roleContext(browser, MATEI)
    const page = await ctx.newPage()
    const own = await page.goto('/artist/matei-zorila/misiuni')
    expect(own?.status()).toBe(200)
    await expect(page.getByText('Matei Zorilă').first()).toBeVisible()
    await expect(page.getByText('Sera Voinic')).toHaveCount(0)
    await expect(page.getByText(/Lumini de neon/)).toHaveCount(0)
    for (const path of ['/artist/sera-voinic/misiuni', '/artist/sera-voinic', '/frontrow', '/consola/frontrow', '/frontrow/eu']) {
      const r = await ctx.request.get(path, { maxRedirects: 0, failOnStatusCode: false })
      expect(r.status(), path).toBe(403)
    }
    // the same page for an act that is not in the programme goes to its Frontrow page, not to a 404
    const home = await page.goto('/artist/matei-zorila')
    expect(home?.status()).toBe(200)
    await expect(page).toHaveURL(/\/artist\/matei-zorila\/misiuni$/)
    await ctx.close()
  })

  test('sesiunea unui fan este una de client: își vede panoul, nu are consola, nici telefonul postului, nici biletele altora', async ({ browser }) => {
    const ctx = await roleContext(browser, fanClaim('f-1'))
    const page = await ctx.newPage()
    await page.goto('/frontrow/eu')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Corina D.')
    for (const path of ['/consola/frontrow', '/consola', '/eu', '/control', '/artist/sera-voinic/misiuni']) {
      const r = await ctx.request.get(path, { maxRedirects: 0, failOnStatusCode: false })
      expect(r.status(), path).toBe(403)
    }
    // with the role session alone (no password), the fan sends a proof: the action asks for the client role, and the fan is the one in the session
    await page.goto('/frontrow/misiuni')
    await page.getByRole('link', { name: /Adu un prieten/ }).click()
    await page.locator('input[name="link"]').fill('https://www.instagram.com/p/E2Efan1/')
    await page.getByRole('button', { name: tt('ro', 'fr.miss.send') }).click()
    await expect(page.getByText(tt('ro', 'fr.miss.sent')).first()).toBeVisible()
    // a client who holds a ticket (a buyer) is not a fan until he enters: the panel asks him to enter
    const buyer = await roleContext(browser, { role: 'client', sub: clientSub('cumparator.frontrow@example.test') })
    const b = await buyer.newPage()
    await b.goto('/frontrow/eu')
    await expect(b.getByRole('link', { name: tt('ro', 'fr.land.enter') })).toBeVisible()
    await ctx.close()
    await buyer.close()
  })

  test('un cod greșit: după 5 încercări într-o sesiune, intrarea se blochează, cu același mesaj pentru orice cod', async ({ page }) => {
    await page.goto('/frontrow/intra')
    const code = page.locator('input[name="code"]')
    const back = page.getByRole('button', { name: tt('ro', 'fr.enter.back') })
    const send = async (typed: string) => {
      await code.fill(typed)
      await Promise.all([page.waitForResponse((r) => r.request().method() === 'POST' && r.url().includes('/frontrow/intra')), back.click()])
    }
    for (const typed of ['AAAA-BBBB-CCCC-DDDD', 'x', 'ABCD-EFGH-JKLM-NPQR', '2222-3333-4444-5555', 'ZZZZ-ZZZZ-ZZZZ-ZZZZ']) {
      await send(typed)
      await expect(page.getByRole('alert').filter({ hasText: tt('ro', 'fr.err.code_unknown') })).toBeVisible()
    }
    await send('AAAA-BBBB-CCCC-DDDE')
    await expect(page.getByRole('alert').filter({ hasText: tt('ro', 'fr.err.too_many') })).toBeVisible()
  })

  test('în engleză: textele din dicționar, titlurile misiunilor din seed în engleză, fără linia lungă', async ({ page }) => {
    await page.goto('/frontrow/misiuni')
    await setLang(page, 'EN')
    await page.goto('/frontrow/misiuni')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(tt('en', 'fr.miss.title'))
    await expect(page.getByText(MISSION_EN).first()).toBeVisible()
    await expect(page.getByText(MISSION_RO)).toHaveCount(0)
    await page.getByRole('link', { name: MISSION_EN }).click()
    await expect(page.getByText(tt('en', 'fr.miss.needEnter'))).toBeVisible()
    for (const path of ['/frontrow', '/frontrow/intra', '/frontrow/misiuni', '/frontrow/eu']) {
      await page.goto(path)
      expect(await page.locator('body').innerText(), path).not.toContain(EM)
    }
    await page.goto('/frontrow/eu')
    await expect(page.getByText(tt('en', 'fr.me.needEnter'))).toBeVisible()
    // the console page in English, with the model note
    await page.goto('/consola/frontrow')
    await expect(page.getByText(tt('en', 'fr.me.viewsNote'))).toBeVisible()
    expect(await page.locator('body').innerText()).not.toContain(EM)
    await page.goto('/frontrow')
    await setLang(page, 'RO')
  })

  test('pe telefon (390x844) paginile fanului nu derulează pe orizontală', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    for (const path of ['/frontrow', '/frontrow/intra', '/frontrow/misiuni', '/frontrow/eu']) {
      await page.goto(path)
      await expect(page.getByRole('heading').first()).toBeVisible()
      expect(await fits(page), `${path} overflows horizontally`).toBe(true)
    }
  })
})
