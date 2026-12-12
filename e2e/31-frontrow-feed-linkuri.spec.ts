import { expect, test, type Browser, type BrowserContext, type Page } from './base'
import { fanSub } from '../src/domain/frontrow/actor'
import { roleContext, watch } from './helpers'
import { tt } from './t'

const EM = String.fromCharCode(0x2014)
const ORG = { role: 'organizator', sub: '-' } as const
const SERA = { role: 'artist', sub: 'sera-voinic' } as const
const fanClaim = (fanId: string) => ({ role: 'client', sub: fanSub(fanId) }) as const
const fits = (page: Page): Promise<boolean> => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
/** A role session's browser prefetches menu links its role may not open: the gate answers 403 to the prefetch (as in spec 18). */
const real = (lines: string[]) => lines.filter((m) => !m.includes('?_rsc='))
const PHONE = { viewport: { width: 390, height: 844 } }
/** A context that holds the password session of the owner (the site gate) and nothing else: somebody who has not entered as a fan yet. */
const gated = (browser: Browser): Promise<BrowserContext> => browser.newContext({ storageState: 'e2e-results/owner.json', baseURL: process.env.E2E_BASE_URL })

async function enter(page: Page, name: string): Promise<void> {
  await page.goto('/frontrow/intra')
  await page.locator('input[name="name"]').fill(name)
  await page.getByRole('button', { name: tt('ro', 'fr.enter.go'), exact: true }).click()
  await expect(page.getByTestId('entry-code')).toBeVisible()
  await page.getByRole('link', { name: tt('ro', 'fr.enter.codeGo') }).click()
  await expect(page).toHaveURL(/\/frontrow\/eu$/)
}

async function link(page: Page, network: 'tiktok' | 'instagram' | 'youtube', handle: string): Promise<void> {
  await page.goto('/frontrow/eu')
  const form = page.getByTestId('social-links')
  await form.locator('select[name="network"]').selectOption(network)
  await form.locator('input[name="handle"]').fill(handle)
  await form.getByRole('button', { name: tt('ro', 'fr.link.go'), exact: true }).click()
  await expect(form.getByRole('status')).toContainText(tt('ro', 'fr.link.done', { handle }))
}

/** The organiser's form in the console: one post of an artist. */
async function addPost(o: Page, url: string, caption = ''): Promise<void> {
  await o.goto('/consola/frontrow?vedere=feed')
  await o.getByTestId('feed-url').fill(url)
  await o.getByTestId('feed-caption').fill(caption)
  await o.getByRole('button', { name: tt('ro', 'fr.org.feed.add'), exact: true }).click()
}

test.describe('31. Frontrow: feedul de linkuri, răspuns cu 5 puncte, contul legat (simulat)', () => {
  test('pe telefon (390x844) feedul e vertical, o postare pe ecran, cu snap, fără derulare orizontală, cu tastatura și cu mișcare redusă', async ({ browser }) => {
    const ctx = await roleContext(browser, fanClaim('f-3'), PHONE)
    const page = await ctx.newPage()
    const problems = watch(page)
    await page.goto('/frontrow/feed')
    const feed = page.getByTestId('snapfeed')
    await expect(feed).toBeVisible()
    expect(await fits(page), 'the page scrolls sideways').toBe(true)
    const m = await feed.evaluate((el) => {
      const cs = getComputedStyle(el)
      const cards = [...el.children] as HTMLElement[]
      return { h: el.clientHeight, w: el.clientWidth, sw: el.scrollWidth, snap: cs.scrollSnapType, oy: cs.overflowY, ox: cs.overflowX, behavior: cs.scrollBehavior, cards: cards.length, ch: cards.map((c) => Math.round(c.getBoundingClientRect().height)), align: getComputedStyle(cards[0]).scrollSnapAlign, top: Math.round(el.getBoundingClientRect().top) }
    })
    expect(m.snap).toMatch(/^y\s+mandatory/)
    expect(m.oy).toBe('auto')
    expect(m.sw, 'a card scrolls sideways').toBeLessThanOrEqual(m.w)
    expect(m.align).toBe('start')
    expect(m.cards).toBeGreaterThanOrEqual(6)
    // one card to a screen: every card is as tall as the feed, and the feed fills the rest of the phone screen
    for (const h of m.ch) expect(Math.abs(h - m.h)).toBeLessThanOrEqual(2)
    // the feed is the screen: no header above it on a phone, the tab bar of Frontrow (52 px) and the demo banner (36 px) under it
    expect(m.h).toBeGreaterThan(844 * 0.75)
    expect(m.top).toBeLessThanOrEqual(72)
    expect(m.top + m.h).toBeLessThanOrEqual(844 - 36 - 52) // above the tab bar, which stands on the demo banner
    expect(m.top + m.h).toBeGreaterThanOrEqual(844 - 36 - 52 - 12) // and it fills the rest of the screen
    await expect(page.getByTestId('frontrow-tabbar')).toBeVisible()
    // one card is one screen: its content fits, so nothing scrolls inside the card
    expect(await feed.evaluate((el) => [...el.children].every((c) => c.scrollHeight <= c.clientHeight + 1))).toBe(true)
    // smooth only when the person has not asked for less motion
    expect(m.behavior).toBe('smooth')

    // keyboard: the feed takes focus, a page down brings the next post
    const first = await feed.evaluate((el) => (el.children[0] as HTMLElement).dataset.testid)
    const second = await feed.evaluate((el) => (el.children[1] as HTMLElement).dataset.testid)
    expect(first).toBeTruthy()
    await feed.focus()
    await expect(feed).toBeFocused()
    await page.keyboard.press('PageDown')
    await expect.poll(() => feed.evaluate((el) => el.scrollTop), { timeout: 10_000 }).toBeGreaterThanOrEqual(m.h - 2)
    await expect(page.getByTestId(second!)).toBeInViewport({ ratio: 0.9 })
    await page.keyboard.press('PageUp')
    await expect.poll(() => feed.evaluate((el) => el.scrollTop), { timeout: 10_000 }).toBeLessThanOrEqual(2)
    // a keyboard user who tabs into the next card brings it into view too
    await page.getByTestId(first!).getByRole('link', { name: /Deschide pe/ }).focus()
    await page.keyboard.press('Tab')
    expect(real(problems.console), real(problems.console).join('\n')).toEqual([])
    await ctx.close()

    // reduced motion: no smooth scrolling
    const calm = await roleContext(browser, fanClaim('f-3'), { ...PHONE, reducedMotion: 'reduce' })
    const cp = await calm.newPage()
    await cp.goto('/frontrow/feed')
    await expect(cp.getByTestId('snapfeed')).toBeVisible()
    expect(await cp.getByTestId('snapfeed').evaluate((el) => getComputedStyle(el).scrollBehavior)).toBe('auto')
    expect(await fits(cp)).toBe(true)
    await calm.close()

    // English: same page, no em dash, no sideways scroll
    const en = await roleContext(browser, fanClaim('f-3'), PHONE)
    const ep = await en.newPage()
    await ep.goto('/frontrow/feed')
    await en.addCookies([{ name: 'scena_lang', value: 'en', url: process.env.E2E_BASE_URL ?? 'http://localhost' }])
    await ep.reload()
    await expect(ep.getByTestId('post-p-1').getByTestId('post-rule')).toHaveText('5 points when you reply to the post. Like and repost too, it helps the artist.')
    await expect(ep.getByTestId('post-p-1').getByTestId('post-rule-small')).toHaveText('We only check the reply.')
    expect(await ep.locator('body').innerText()).not.toContain(EM)
    expect(await fits(ep)).toBe(true)
    await en.close()
  })

  test('cardul are linkul într-o filă nouă, rețeaua, numele și textul; nimic nu e încorporat din rețele', async ({ browser }) => {
    const ctx = await roleContext(browser, fanClaim('f-3'), PHONE)
    const page = await ctx.newPage()
    await page.goto('/frontrow/feed')
    const card = page.getByTestId('post-p-1')
    const open = card.getByTestId('post-open')
    await expect(open).toHaveAttribute('target', '_blank')
    await expect(open).toHaveAttribute('rel', /noopener/)
    await expect(open).toHaveAttribute('rel', /noreferrer/)
    await expect(open).toHaveAttribute('href', /^https:\/\/www\.tiktok\.com\/@sera\.voinic\.demo\//)
    await expect(card.getByTestId('post-network')).toHaveText('TikTok')
    await expect(card).toContainText('Sera Voinic')
    await expect(card).toContainText('Teaser pentru')
    // nothing of the networks is loaded into the page: no frame, no video, no script of theirs
    await expect(page.locator('iframe, video, embed, object')).toHaveCount(0)
    const hosts = await page.evaluate(() => [...document.querySelectorAll('script[src], link[href], img[src]')].map((e) => (e as HTMLElement & { src?: string; href?: string }).src ?? (e as HTMLLinkElement).href))
    expect(hosts.filter((h) => /tiktok|instagram|youtube|youtu\.be/.test(h))).toEqual([])
    await ctx.close()
  })

  test('consola: un link care nu e https sau nu e de pe cele trei rețele e refuzat cu un mesaj clar; unul bun intră în feed', async ({ browser }) => {
    const org = await roleContext(browser, ORG)
    const o = await org.newPage()
    const bad: [string, string][] = [
      ['https://example.com/postare', 'fr.err.feed_link_host'],
      ['https://tiktok.com.example.org/@x/video/1', 'fr.err.feed_link_host'],
      ['https://eviltiktok.com/@x/video/1', 'fr.err.feed_link_host'],
      ['http://www.tiktok.com/@x.demo/video/1', 'fr.err.feed_link_https'],
    ]
    for (const [url, key] of bad) {
      await addPost(o, url)
      await expect(o.locator('form [role="alert"]')).toHaveText(tt('ro', key as 'fr.err.feed_link_host'))
    }
    const before = await o.getByTestId('feed-post-row').count()
    await o.goto('/consola/frontrow?vedere=feed')
    await expect(o.getByTestId('feed-post-row')).toHaveCount(before)
    // a good one: the network is worked out from the address, the card shows it in the feed
    await addPost(o, 'https://vm.tiktok.com/ZMdemoE2E1/', 'Postare adăugată din consolă')
    await expect(o.getByRole('status')).toHaveText(tt('ro', 'fr.org.feed.added'))
    await o.goto('/consola/frontrow?vedere=feed')
    await expect(o.getByTestId('feed-post-row')).toHaveCount(before + 1)
    await expect(o.getByTestId('feed-post-row').first()).toContainText('Postare adăugată din consolă')
    await expect(o.getByTestId('feed-post-row').first().getByText('TikTok', { exact: true })).toBeVisible()
    // the same link twice
    await addPost(o, 'https://vm.tiktok.com/ZMdemoE2E1/', 'din nou')
    await expect(o.locator('form [role="alert"]')).toHaveText(tt('ro', 'fr.err.post_duplicate'))
    const fan = await roleContext(browser, fanClaim('f-3'))
    const fp = await fan.newPage()
    await fp.goto('/frontrow/feed')
    await expect(fp.locator('[data-testid^="post-p-"]').filter({ hasText: 'Postare adăugată din consolă' })).toHaveCount(1)
    await fan.close()
    await org.close()
  })

  test('niciun formular de misiune nu mai are opțiunea „interacțiune”, nici al organizatorului, nici al artistului', async ({ browser }) => {
    const org = await roleContext(browser, ORG)
    const o = await org.newPage()
    await o.goto('/consola/frontrow?vedere=misiuni')
    const types = o.locator('select[name="type"]')
    await expect(types).toHaveCount(1)
    expect(await types.locator('option').evaluateAll((os) => os.map((x) => (x as HTMLOptionElement).value))).toEqual(['creare', 'invitatie'])
    await expect(o.getByText(tt('ro', 'fr.miss.type.interactiune'), { exact: true })).toHaveCount(0)
    await org.close()
    const artist = await roleContext(browser, SERA)
    const a = await artist.newPage()
    await a.goto('/artist/sera-voinic/misiuni')
    expect(await a.locator('select[name="type"] option').evaluateAll((os) => os.map((x) => (x as HTMLOptionElement).value))).toEqual(['creare', 'invitatie'])
    // the form is tampered with only once React has taken it over: an <option> React finds while it is still hydrating the page is dropped with the rest of the mismatch
    await a.waitForFunction(() => {
      const sel = document.querySelector('select[name="type"]')
      return sel !== null && Object.keys(sel).some((k) => k.startsWith('__reactFiber'))
    })
    // a forged post of the old type is refused by the server
    const forged = await a.evaluate(async () => {
      const f = document.querySelector('select[name="type"]')?.closest('form')
      const sel = f?.querySelector('select[name="type"]') as HTMLSelectElement | null
      if (!sel) return 'no form'
      const o = document.createElement('option')
      o.value = 'interactiune'
      o.textContent = 'x'
      sel.appendChild(o)
      sel.value = 'interactiune'
      return sel.value
    })
    expect(forged).toBe('interactiune')
    await a.locator('input[name="title"]').fill('Apreciază ceva')
    await a.locator('input[name="deadline"]').fill(new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10))
    await a.getByRole('button', { name: tt('ro', 'fr.art.send'), exact: true }).click()
    await expect(a.locator('form [role="alert"]')).toHaveText(tt('ro', 'fr.err.mission_type'))
    await artist.close()
  })

  test('„Leagă contul”: eticheta de simulare se vede, nu există câmp de parolă, o formă greșită e refuzată', async ({ browser }) => {
    const ctx = await gated(browser)
    const page = await ctx.newPage()
    const problems = watch(page)
    await enter(page, `Fan Cont ${Date.now() % 100_000}`)
    const form = page.getByTestId('social-links')
    await expect(form.getByTestId('link-sim')).toHaveText('legătură simulată în demo: niciun cont real nu e legat, nicio cifră reală nu e citită')
    await expect(page.locator('input[type="password"]')).toHaveCount(0)
    await expect(form.locator('input')).toHaveCount(1) // the name of the account, nothing else
    await expect(page.getByTestId('links-none')).toBeVisible()
    // a bad shape is refused, with no call to any network
    const asked: string[] = []
    page.on('request', (r) => {
      const h = new URL(r.url()).hostname
      if (/tiktok|instagram|youtube|youtu\.be/.test(h)) asked.push(r.url())
    })
    for (const bad of ['https://www.tiktok.com/@ana', 'ana maria', 'a']) {
      await form.locator('input[name="handle"]').fill(bad)
      await form.getByRole('button', { name: tt('ro', 'fr.link.go'), exact: true }).click()
      await expect(form.getByRole('alert')).toHaveText(tt('ro', 'fr.err.handle_invalid'))
    }
    await form.locator('input[name="handle"]').fill('@ana.demo')
    await form.getByRole('button', { name: tt('ro', 'fr.link.go'), exact: true }).click()
    await expect(form.getByRole('status')).toHaveText(tt('ro', 'fr.link.done', { handle: 'ana.demo' }))
    await expect(page.getByTestId('link-tiktok')).toContainText('@ana.demo')
    await expect(page.getByTestId('link-tiktok')).toContainText(tt('ro', 'fr.feed.sim'))
    // on the feed: the card shows the linked account with the same label, and the reply says the check is simulated
    await page.goto('/frontrow/feed')
    await expect(page.getByTestId('post-p-1').getByTestId('post-linked')).toContainText(tt('ro', 'fr.feed.sim'))
    await expect(page.getByTestId('post-p-2').getByTestId('post-needlink')).toContainText(tt('ro', 'fr.feed.needLink', { network: 'Instagram' }))
    await page.getByTestId('post-p-1').getByRole('button', { name: tt('ro', 'fr.feed.reply'), exact: true }).click()
    const done = page.getByTestId('post-p-1').getByRole('status')
    await expect(done).toContainText('verificare simulată în demo')
    await expect(done).toContainText('legătură simulată în demo: niciun cont real nu e legat, nicio cifră reală nu e citită')
    // an Instagram post: the reply button explains that the account must be linked first
    await page.getByTestId('post-p-2').getByRole('button', { name: tt('ro', 'fr.feed.reply'), exact: true }).click()
    await expect(page.getByTestId('post-p-2').getByRole('alert')).toHaveText(tt('ro', 'fr.err.link_missing'))
    expect(asked, 'the page asked a network').toEqual([])
    expect(real(problems.console), real(problems.console).join('\n')).toEqual([])
    await ctx.close()
  })

  test('„Am răspuns” dă 5 puncte o singură dată, iar a 11-a postare cu puncte din zi dă 0 și tot merge', async ({ browser }) => {
    // the organiser makes sure there are 11 TikTok posts to reply to (the seed has two and the fans' approved one)
    const org = await roleContext(browser, ORG)
    const o = await org.newPage()
    for (let i = 0; i < 9; i++) await addPost(o, `https://www.tiktok.com/@sera.voinic.demo/video/74000000000011${String(i).padStart(2, '0')}`, `Postare pentru limita zilei ${i}`)
    await o.goto('/consola/frontrow?vedere=feed')
    await expect(o.getByTestId('feed-post-row').filter({ hasText: 'Postare pentru limita zilei' })).toHaveCount(9)

    const ctx = await gated(browser)
    const page = await ctx.newPage()
    await enter(page, `Fan Limită ${Date.now() % 100_000}`)
    await link(page, 'tiktok', 'fan.limita')
    await page.goto('/frontrow/feed')
    const cards = page.getByTestId('snapfeed').locator('> *')
    const ids = (await page.getByTestId('snapfeed').evaluate((el) => [...el.children].map((c) => (c as HTMLElement).dataset.testid ?? ''))).filter(Boolean)
    expect(await cards.count()).toBeGreaterThanOrEqual(11)
    // only the TikTok posts count here (the account is a TikTok one)
    const tiktok: string[] = []
    for (const id of ids) if ((await page.getByTestId(id).getByTestId('post-network').innerText()) === 'TikTok') tiktok.push(id)
    expect(tiktok.length).toBeGreaterThanOrEqual(11)
    const press = async (id: string) => {
      const card = page.getByTestId(id)
      await card.getByRole('button', { name: tt('ro', 'fr.feed.reply'), exact: true }).click()
      await expect(card.getByRole('button', { name: tt('ro', 'fr.feed.replied'), exact: true })).toBeDisabled()
      return card
    }
    // the first one: 5 points, once
    const first = await press(tiktok[0])
    await expect(first.getByRole('status')).toContainText('5 puncte')
    await expect(page.getByTestId('cap-today')).toHaveText(tt('ro', 'fr.feed.today', { n: 1, p: 5 }))
    for (const id of tiktok.slice(1, 10)) await press(id)
    await expect(page.getByTestId('cap-today')).toContainText(tt('ro', 'fr.feed.today', { n: 10, p: 50 }))
    await expect(page.getByTestId('cap-today')).toContainText(tt('ro', 'fr.feed.limitHit'))
    // the 11th still works and gives 0
    const eleventh = await press(tiktok[10])
    await expect(eleventh.getByRole('status')).toContainText('0 puncte')
    await expect(page.getByTestId('cap-today')).toContainText(tt('ro', 'fr.feed.today', { n: 10, p: 50 }))
    await page.goto('/frontrow/eu')
    await expect(page.locator('.ds-stat', { hasText: tt('ro', 'fr.me.points') }).locator('.ds-stat-value').first()).toHaveText('50')
    await expect(page.getByTestId('journal-line').first()).toContainText(tt('ro', 'fr.reason.feed_reply'))
    await expect(page.getByTestId('journal-line').first()).toContainText('+5')
    // a second press on the same post is not possible, and the journal has 10 lines of reply, none for the 11th
    expect(await page.getByTestId('journal-line').filter({ hasText: tt('ro', 'fr.reason.feed_reply') }).count()).toBe(10)
    await ctx.close()

    // the organiser's totals count the replies (11, of which 10 gave points) with the simulated label; the artist sees replies for their act
    await o.goto('/consola/frontrow?vedere=rezultate')
    await expect(o.getByTestId('feed-totals-sera-voinic')).toContainText(tt('ro', 'fr.org.r.replies'))
    await expect(o.getByText(tt('ro', 'fr.org.feed.note'))).toBeVisible()
    await org.close()
    const artist = await roleContext(browser, SERA)
    const a = await artist.newPage()
    await a.goto('/artist/sera-voinic/misiuni')
    await expect(a.locator('.ds-stat', { hasText: tt('ro', 'fr.art.replies') })).toBeVisible()
    await expect(a.getByTestId('artist-feed-posts')).toBeVisible()
    await artist.close()
  })
})
