import { expect, test, type Browser, type BrowserContext, type Page } from './base'
import { fanSub } from '../src/domain/frontrow/actor'
import { BONUS_POINTS } from '../src/domain/frontrow/config'
import { weekKeyOf } from '../src/domain/frontrow/periods'
import { roleContext, setLang, watch } from './helpers'
import { formatWeek } from '../src/lib/i18n/week'
import { tt } from './t'

const EM = String.fromCharCode(0x2014)
const ORG = { role: 'organizator', sub: '-' } as const
const fanClaim = (fanId: string) => ({ role: 'client', sub: fanSub(fanId) }) as const
const fits = (page: Page): Promise<boolean> => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
/** A context that holds the password session of the owner (the site gate) and nothing else: somebody who has not entered as a fan yet. */
const gated = (browser: Browser): Promise<BrowserContext> => browser.newContext({ storageState: 'e2e-results/owner.json', baseURL: process.env.E2E_BASE_URL })
const num = (text: string): number => Number(text.replace(/\D/g, ''))
const WEEK = weekKeyOf(new Date())

/** Enters as a new fan on `page` and returns to the panel. */
async function enter(page: Page, name: string): Promise<void> {
  await page.goto('/frontrow/intra')
  await page.locator('input[name="name"]').fill(name)
  await page.getByRole('button', { name: tt('ro', 'fr.enter.go'), exact: true }).click()
  await expect(page.getByTestId('entry-code')).toBeVisible()
  await page.getByRole('link', { name: tt('ro', 'fr.enter.codeGo') }).click()
  await expect(page).toHaveURL(/\/frontrow\/eu$/)
}

/** The simulated link of an account on the panel: network and handle, nothing else. */
async function linkAccount(page: Page, network: 'tiktok' | 'instagram' | 'youtube', handle: string): Promise<void> {
  await page.goto('/frontrow/eu')
  const form = page.getByTestId('social-links')
  await form.locator('select[name="network"]').selectOption(network)
  await form.locator('input[name="handle"]').fill(handle)
  await form.getByRole('button', { name: tt('ro', 'fr.link.go'), exact: true }).click()
  await expect(form.getByRole('status')).toContainText(tt('ro', 'fr.link.done', { handle }))
}

const stat = (page: Page, label: string) => page.locator('.ds-stat', { hasText: label }).locator('.ds-stat-value').first()

test.describe('18. Frontrow: feed, clasament, shop, invitații', () => {
  test('feed: 5 puncte pentru un răspuns, o singură dată, cu contul legat; clasamentul arată locul, bonusul se acordă o singură dată', async ({ browser }) => {
    const ctx = await gated(browser)
    const page = await ctx.newPage()
    const problems = watch(page)
    await enter(page, `Fan Feed ${Date.now() % 100_000}`)
    await page.goto('/frontrow/feed')
    await expect(page.getByTestId('cap-today')).toHaveText(tt('ro', 'fr.feed.today', { n: 0, p: 0 }))

    // the post is a link and a network label, nothing is copied; the rule is stated plainly on the card and says that only the reply is checked
    const card = page.getByTestId('post-s-1')
    await expect(card.getByRole('link', { name: tt('ro', 'fr.feed.open', { network: tt('ro', 'fr.host.tiktok') }) })).toHaveAttribute('href', /tiktok\.com/)
    await expect(card.getByTestId('post-network')).toHaveText(tt('ro', 'fr.host.tiktok'))
    await expect(card.getByTestId('post-rule')).toHaveText('5 puncte când răspunzi la postare. Dă și like și repost, îl ajută pe artist.')
    await expect(card.getByTestId('post-rule-small')).toHaveText('Verificăm doar răspunsul.')
    // no like, comment or save of ours any more
    await expect(page.getByRole('button', { name: /apreciază|comentariu|salvează/i })).toHaveCount(0)
    await expect(page.locator('input[name="text"]')).toHaveCount(0)

    // without a linked account the reply is refused and says why; nothing is given
    await card.getByRole('button', { name: tt('ro', 'fr.feed.reply'), exact: true }).click()
    await expect(card.getByRole('alert')).toHaveText(tt('ro', 'fr.err.link_missing'))
    await page.goto('/frontrow/eu')
    await expect(stat(page, tt('ro', 'fr.me.points'))).toHaveText('0')

    // link a TikTok and an Instagram account (simulated), then reply: 5 points once
    await linkAccount(page, 'tiktok', 'fan.feed.demo')
    await linkAccount(page, 'instagram', 'fan.feed.demo')
    await page.goto('/frontrow/feed')
    await card.getByRole('button', { name: tt('ro', 'fr.feed.reply'), exact: true }).click()
    await expect(card.getByRole('status')).toContainText(tt('ro', 'fr.feed.simCheck'))
    await expect(card.getByRole('status')).toContainText('5 puncte')
    await expect(page.getByTestId('cap-today')).toHaveText(tt('ro', 'fr.feed.today', { n: 1, p: 5 }))
    await expect(card.getByRole('button', { name: tt('ro', 'fr.feed.replied'), exact: true })).toBeDisabled()
    for (const id of ['p-1', 'p-2', 's-4']) {
      await page.getByTestId(`post-${id}`).getByRole('button', { name: tt('ro', 'fr.feed.reply'), exact: true }).click()
      await expect(page.getByTestId(`post-${id}`).getByRole('button', { name: tt('ro', 'fr.feed.replied'), exact: true })).toBeDisabled()
    }
    await expect(page.getByTestId('cap-today')).toHaveText(tt('ro', 'fr.feed.today', { n: 4, p: 20 }))
    await page.goto('/frontrow/eu')
    await expect(stat(page, tt('ro', 'fr.me.points'))).toHaveText('20')
    // every point is a journal line with its reason
    await expect(page.getByTestId('journal-line').first()).toContainText(tt('ro', 'fr.reason.feed_reply'))
    expect(await page.getByTestId('journal-line').count()).toBeLessThanOrEqual(20)

    // filter by artist
    await page.goto('/frontrow/feed?artist=matei-zorila')
    await expect(page.getByTestId('post-p-3')).toBeVisible()
    await expect(page.getByTestId('post-s-1')).toHaveCount(0)
    await page.goto('/frontrow/feed?artist=sera-voinic')
    await expect(page.getByTestId('post-s-1')).toBeVisible()
    await expect(page.getByTestId('post-p-3')).toHaveCount(0)
    // the creation mission of the seed is offered, and no mission is of the retired type
    await page.goto('/frontrow/misiuni')
    await expect(page.getByText(tt('ro', 'fr.miss.type.interactiune'), { exact: true })).toHaveCount(0)

    // the leaderboard: this week, the fan is first with 20 points, and the row is marked
    await page.goto('/frontrow/clasament?artist=sera-voinic&perioada=saptamana')
    await expect(page.getByTestId('my-rank')).toBeVisible()
    // The rank is read from the page, and it depends on the day the suite runs. Ahead of the 20 points of this fan there can be the fan of spec 17
    // (100 points of an approved mission) and Corina of the seed: her two approved posts are dated 3.5 and 2.5 days before the server starts, so they
    // count in the current week from Wednesday noon to Sunday and in the week before on the other days. So the place is first, second or third,
    // always one that takes the bonus. (The old bound of 2 held only from Monday to Wednesday noon.)
    const rank = num(await page.getByTestId('my-rank').getByTestId('rank-no').innerText())
    expect(rank).toBeGreaterThanOrEqual(1)
    expect(rank).toBeLessThanOrEqual(BONUS_POINTS.length)
    await expect(page.getByTestId('your-rank')).toContainText(tt('ro', 'fr.board.yourRank', { rank, n: 0 }).split(' din ')[0])
    expect(await page.getByTestId('board').getByTestId('rank-row').count() + 1).toBeLessThanOrEqual(20)
    await expect(page.getByRole('heading', { name: new RegExp(formatWeek('ro', WEEK).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) })).toBeVisible()
    await expect(page.locator('main:visible').first()).not.toContainText(WEEK)
    await page.goto('/frontrow/clasament?artist=sera-voinic&perioada=total')
    await expect(page.getByTestId('my-rank')).toBeVisible()

    // the organiser grants the end-of-week bonus; the button goes away and a second grant is not possible
    const org = await roleContext(browser, ORG)
    const o = await org.newPage()
    await o.goto('/consola/frontrow?vedere=rezultate')
    const bonus = o.getByTestId(`bonus-sera-voinic-${WEEK}`)
    await expect(bonus).toContainText(`1`)
    await bonus.getByRole('button', { name: tt('ro', 'fr.org.bonus.grant') }).click()
    await expect(bonus.getByText(tt('ro', 'fr.org.bonus.done'), { exact: true })).toBeVisible()
    // the success message stays on the page after the grant (the form that carries it is not taken away with the button)
    await expect(bonus.getByRole('status')).toHaveText(/^Bonus acordat: \d+ fani\.$/)
    // the week is shown as its days, never as the technical label
    await expect(bonus).toContainText(formatWeek('ro', WEEK))
    await expect(bonus).not.toContainText(WEEK)
    await o.reload()
    await expect(o.getByTestId(`bonus-sera-voinic-${WEEK}`).getByRole('button', { name: tt('ro', 'fr.org.bonus.grant') })).toHaveCount(0)
    await page.goto('/frontrow/eu')
    await expect(stat(page, tt('ro', 'fr.me.points'))).toHaveText(String(20 + BONUS_POINTS[rank - 1]))
    await expect(page.getByTestId('journal-line').first()).toContainText(tt('ro', 'fr.reason.bonus', { rank }))
    await expect(page.getByTestId('journal-line').first()).toContainText(`+${BONUS_POINTS[rank - 1]}`)

    expect(problems.console, problems.console.join('\n')).toEqual([])
    await org.close()
    await ctx.close()
  })

  test('postarea proprie nu are buton de răspuns, cine a răspuns deja vede asta, iar cine nu a intrat vede feedul cu linkuri și un link de intrare', async ({ browser }) => {
    const ctx = await roleContext(browser, fanClaim('f-1'))
    const page = await ctx.newPage()
    await page.goto('/frontrow/feed')
    const own = page.getByTestId('post-s-1')
    await expect(own.getByText(tt('ro', 'fr.feed.own'))).toBeVisible()
    await expect(own.getByRole('button', { name: tt('ro', 'fr.feed.reply'), exact: true })).toHaveCount(0)
    await expect(page.getByTestId('post-s-4').getByText(tt('ro', 'fr.feed.own'))).toBeVisible() // both approved posts of the seed are hers
    await ctx.close()
    // another fan: the post of an artist she replied to in the seed is done, one she has not replied to is open
    const other = await roleContext(browser, fanClaim('f-2'))
    const op = await other.newPage()
    await op.goto('/frontrow/feed')
    await expect(op.getByTestId('post-p-1').getByRole('button', { name: tt('ro', 'fr.feed.replied'), exact: true })).toBeDisabled()
    await expect(op.getByTestId('post-p-3').getByRole('button', { name: tt('ro', 'fr.feed.reply'), exact: true })).toBeEnabled()
    await other.close()
    const visitor = await gated(browser)
    const v = await visitor.newPage()
    await v.goto('/frontrow/feed')
    await expect(v.getByTestId('post-s-1')).toBeVisible()
    await expect(v.getByRole('button', { name: tt('ro', 'fr.feed.reply'), exact: true })).toHaveCount(0)
    await expect(v.getByRole('link', { name: tt('ro', 'fr.land.enter') }).first()).toBeVisible()
    await visitor.close()
  })

  test('shop: merch pe loc, cerere cu puncte blocate, aprobare, refuz cu motiv care întoarce punctele, acreditare de demo', async ({ browser }) => {
    const fan = await roleContext(browser, fanClaim('f-5'))
    const page = await fan.newPage()
    const problems = watch(page)
    const org = await roleContext(browser, ORG)
    const o = await org.newPage()

    await page.goto('/frontrow/shop')
    await expect(page.getByText(tt('ro', 'fr.shop.demoNote'))).toBeVisible()
    for (const id of ['w-1', 'w-2', 'w-3', 'w-4']) await expect(page.getByTestId(`reward-${id}`)).toBeVisible()
    const reward = (id: string) => page.getByTestId(`reward-${id}`)
    const available = () => page.locator('.ds-stat', { hasText: tt('ro', 'fr.shop.available') }).locator('.ds-stat-value')
    await expect(available()).toHaveText('1.210')

    // merch is given at once, the stock goes down by one
    const leftBefore = num(await reward('w-1').getByTestId('reward-left').innerText())
    await reward('w-1').getByRole('button', { name: tt('ro', 'fr.shop.take') }).click()
    await expect(reward('w-1').getByText(tt('ro', 'fr.shop.gotAuto'))).toBeVisible()
    await expect(available()).toHaveText('1.110')
    expect(num(await reward('w-1').getByTestId('reward-left').innerText())).toBe(leftBefore - 1)

    // the backstage access is a request: the points are held at once
    await reward('w-4').getByRole('button', { name: tt('ro', 'fr.shop.ask') }).click()
    await expect(reward('w-4').getByText(tt('ro', 'fr.shop.requested'))).toBeVisible()
    await expect(available()).toHaveText('510')
    await expect(reward('w-4').getByTestId('blocked')).toContainText(tt('ro', 'fr.shop.blocked.already_pending'))
    // the ticket costs more than what is available
    await expect(reward('w-2').getByTestId('blocked')).toContainText(tt('ro', 'fr.shop.blocked.not_enough_points'))
    await expect(reward('w-2').getByRole('button', { name: tt('ro', 'fr.shop.ask') })).toBeDisabled()
    await page.goto('/frontrow/eu')
    await expect(stat(page, tt('ro', 'fr.me.held'))).toHaveText('600')
    await expect(stat(page, tt('ro', 'fr.me.available'))).toHaveText('510')
    await expect(stat(page, tt('ro', 'fr.me.points'))).toHaveText('1.110')
    const backstage = page.getByTestId('requests').locator('[data-testid^="request-"]', { hasText: 'Acces backstage' })
    await expect(backstage).toContainText(tt('ro', 'fr.req.status.in_asteptare'))
    await expect(backstage.getByTestId('demo-accreditation')).toHaveCount(0)

    // the organiser approves: the points leave the account, the demo accreditation appears with its label
    await o.goto('/consola/frontrow?vedere=premii')
    const item = o.getByTestId('request-item').filter({ hasText: 'Acces backstage' })
    await expect(item).toHaveCount(1)
    await item.getByRole('button', { name: tt('ro', 'fr.org.rewards.approve') }).click()
    await expect(o.getByTestId('request-item').filter({ hasText: 'Acces backstage' })).toHaveCount(0)
    await page.goto('/frontrow/eu')
    await expect(stat(page, tt('ro', 'fr.me.held'))).toHaveText('0')
    await expect(stat(page, tt('ro', 'fr.me.points'))).toHaveText('510')
    await expect(backstage).toContainText(tt('ro', 'fr.req.status.aprobata'))
    await expect(backstage.getByTestId('demo-accreditation')).toContainText(tt('ro', 'fr.req.accred'))
    await expect(backstage.getByTestId('demo-accreditation')).toContainText(tt('ro', 'fr.req.accredNote'))
    // the badge is real in Scena: the QR and the written code are on the fan's own panel, with the demo label and the zones it opens
    await expect(backstage.getByTestId('demo-accreditation').getByRole('img', { name: tt('ro', 'fr.req.accredQr') })).toBeVisible()
    await expect(backstage.getByTestId('accred-code')).toHaveText(/^ACR-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/)
    await expect(backstage.getByTestId('accred-state')).toHaveText(tt('ro', 'fr.req.accredState.activa'))
    await expect(backstage.getByTestId('demo-accreditation')).toContainText('Zona VIP vest')

    // a request that is refused returns the points and shows the reason to the fan
    await page.goto('/frontrow/shop')
    await reward('w-3').getByRole('button', { name: tt('ro', 'fr.shop.ask') }).click()
    await expect(reward('w-3').getByText(tt('ro', 'fr.shop.requested'))).toBeVisible()
    await expect(available()).toHaveText('10')
    await o.goto('/consola/frontrow?vedere=premii')
    const meet = o.getByTestId('request-item').filter({ hasText: 'Meet and greet' })
    await meet.getByText(tt('ro', 'fr.org.rewards.refuse'), { exact: true }).click()
    await meet.locator('textarea[name="reason"]').fill('Toate locurile s-au dat pe alt criteriu.')
    await meet.getByRole('button', { name: tt('ro', 'fr.org.rewards.refuseConfirm') }).click()
    await expect(o.getByTestId('request-item').filter({ hasText: 'Meet and greet' })).toHaveCount(0)
    await page.goto('/frontrow/eu')
    await expect(stat(page, tt('ro', 'fr.me.held'))).toHaveText('0')
    await expect(stat(page, tt('ro', 'fr.me.points'))).toHaveText('510')
    const refused = page.getByTestId('requests').locator('[data-testid^="request-"]', { hasText: 'Meet and greet' })
    await expect(refused).toContainText(tt('ro', 'fr.req.status.refuzata'))
    await expect(refused).toContainText('Toate locurile s-au dat pe alt criteriu.')
    await page.goto('/frontrow/shop')
    await expect(available()).toHaveText('510')

    // a role session's browser prefetches links of Scena's menus that its role may not open: the gate answers 403 to the prefetch, as on every page of a role
    const real = (lines: string[]) => lines.filter((m) => !m.includes('?_rsc='))
    expect(real(problems.console), real(problems.console).join('\n')).toEqual([])
    await fan.close()
    await org.close()
  })

  test('un fan nou are zero puncte: nu poate lua nimic din shop și nu poate cere biletul', async ({ browser }) => {
    const ctx = await gated(browser)
    const page = await ctx.newPage()
    await enter(page, `Fan Gol ${Date.now() % 100_000}`)
    await page.goto('/frontrow/shop')
    for (const id of ['w-1', 'w-2', 'w-3', 'w-4']) await expect(page.getByTestId(`reward-${id}`).getByRole('button', { name: /Ia acum|Cere premiul/ })).toBeDisabled()
    await expect(page.getByTestId('reward-w-2').getByTestId('blocked')).toBeVisible()
    await ctx.close()
  })

  test('invitație: prietenul intră prin link, prima postare aprobată plătește 200 de puncte, o singură dată', async ({ browser }) => {
    const inviter = await roleContext(browser, fanClaim('f-2'))
    const ip = await inviter.newPage()
    await ip.goto('/frontrow/eu')
    const link = (await ip.getByTestId('ref-link').innerText()).trim()
    expect(link).toMatch(/\/frontrow\/r\/[A-Z2-9]{7}$/)
    await expect(ip.getByTestId('ref-count')).toContainText(tt('ro', 'fr.me.refCount', { n: 0, m: 0 }))
    const pointsBefore = num(await stat(ip, tt('ro', 'fr.me.points')).innerText())

    // the friend: has no session, opens the personal link, enters as a new fan
    const friend = await gated(browser)
    const fp = await friend.newPage()
    await fp.goto(link)
    await expect(fp).toHaveURL(/\/frontrow\/intra$/)
    await expect(fp.getByTestId('invited')).toBeVisible()
    const name = `Prieten ${Date.now() % 100_000}`
    await enter(fp, name)
    await fp.goto('/frontrow/misiuni')
    await fp.getByRole('link', { name: /Fă un TikTok pe sound-ul piesei/ }).click()
    await fp.locator('input[name="link"]').fill('https://www.tiktok.com/@prieten.e2e/video/7400000000000008888')
    await fp.getByRole('button', { name: tt('ro', 'fr.miss.send') }).click()
    await expect(fp.getByText(tt('ro', 'fr.miss.sent')).first()).toBeVisible()
    // nothing is paid before the approval
    await ip.reload()
    await expect(ip.getByTestId('ref-count')).toContainText(tt('ro', 'fr.me.refCount', { n: 1, m: 0 }))
    expect(num(await stat(ip, tt('ro', 'fr.me.points')).innerText())).toBe(pointsBefore)

    const org = await roleContext(browser, ORG)
    const o = await org.newPage()
    await o.goto('/consola/frontrow')
    await o.getByTestId('queue-item').filter({ hasText: name }).getByRole('button', { name: tt('ro', 'fr.org.approve'), exact: true }).click()
    await expect(o.getByTestId('queue-item').filter({ hasText: name })).toHaveCount(0)
    await ip.reload()
    await expect(ip.getByTestId('ref-count')).toContainText(tt('ro', 'fr.me.refCount', { n: 1, m: 1 }))
    expect(num(await stat(ip, tt('ro', 'fr.me.points')).innerText())).toBe(pointsBefore + 200)
    await expect(ip.getByTestId('journal-line').first()).toContainText(tt('ro', 'fr.reason.referral'))
    await expect(ip.getByTestId('journal-line').first()).toContainText(name)

    // a second approved post of the same friend pays nothing more
    await fp.goto('/frontrow/misiuni')
    await fp.getByRole('link', { name: /Adu un prieten/ }).click()
    await fp.locator('input[name="link"]').fill('https://www.instagram.com/p/E2Eprieten2/')
    await fp.getByRole('button', { name: tt('ro', 'fr.miss.send') }).click()
    await expect(fp.getByText(tt('ro', 'fr.miss.sent')).first()).toBeVisible()
    await o.goto('/consola/frontrow')
    await o.getByTestId('queue-item').filter({ hasText: name }).getByRole('button', { name: tt('ro', 'fr.org.approve'), exact: true }).click()
    await expect(o.getByTestId('queue-item').filter({ hasText: name })).toHaveCount(0)
    await ip.reload()
    expect(num(await stat(ip, tt('ro', 'fr.me.points')).innerText())).toBe(pointsBefore + 200)
    await expect(ip.getByTestId('ref-count')).toContainText(tt('ro', 'fr.me.refCount', { n: 1, m: 1 }))

    // opening the own link while signed in does not invite oneself (the fan is not new): still one friend
    await ip.goto(link)
    await ip.goto('/frontrow/eu')
    await expect(ip.getByTestId('ref-count')).toContainText(tt('ro', 'fr.me.refCount', { n: 1, m: 1 }))
    await inviter.close()
    await friend.close()
    await org.close()
  })

  test('în engleză, fără linia lungă, și pe telefon (390x844) paginile noi nu derulează pe orizontală', async ({ browser }) => {
    const ctx = await roleContext(browser, fanClaim('f-3'), { viewport: { width: 390, height: 844 } })
    const page = await ctx.newPage()
    for (const path of ['/frontrow/feed', '/frontrow/clasament', '/frontrow/shop', '/frontrow/eu']) {
      await page.goto(path)
      await expect(page.getByRole('heading').first()).toBeVisible()
      expect(await fits(page), `${path} overflows horizontally`).toBe(true)
    }
    await page.goto('/frontrow/shop')
    await setLang(page, 'EN')
    for (const [path, key] of [['/frontrow/feed', 'fr.feed.title'], ['/frontrow/clasament', 'fr.board.title'], ['/frontrow/shop', 'fr.shop.title']] as const) {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(tt('en', key))
      expect(await page.locator('body').innerText(), path).not.toContain(EM)
      expect(await fits(page), `${path} (EN) overflows horizontally`).toBe(true)
    }
    await page.goto('/frontrow/shop')
    await expect(page.getByText('Frontrow T-shirt (demo)')).toBeVisible()
    await expect(page.getByText(tt('en', 'fr.shop.demoNote'))).toBeVisible()
    await page.goto('/frontrow/eu')
    expect(await page.locator('body').innerText()).not.toContain(EM)
    await setLang(page, 'RO')
    await ctx.close()
    const org = await roleContext(browser, ORG)
    const o = await org.newPage()
    await o.goto('/consola/frontrow?vedere=premii')
    await expect(o.getByRole('heading', { level: 1 })).toBeVisible()
    expect(await o.locator('body').innerText()).not.toContain(EM)
    await org.close()
  })
})
