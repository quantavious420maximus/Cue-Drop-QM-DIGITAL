import { join } from 'node:path'
import { expect, test } from './base'
import { roleContext, watch } from './helpers'
import { tt } from './t'
import { fanSub } from '../src/domain/frontrow/actor'
import { postSub } from '../src/domain/acces/token'

const FAN = { role: 'client', sub: fanSub('f-3') } as const
const MARKETING = { role: 'marketing', sub: '-' } as const
const WIDE = join(process.cwd(), 'public', 'studio', 'demo', 'orizontal.mp4')
const PHONE = { width: 390, height: 844 }

test.describe.serial('Studio: fanul face un clip, echipa îl aprobă, fanul îl postează', () => {
  test('fanul vede trei șabloane, face un vertical și îl trimite în campanie', async ({ browser }) => {
    test.setTimeout(120_000)
    const ctx = await roleContext(browser, FAN, { viewport: PHONE, hasTouch: true, isMobile: true })
    const page = await ctx.newPage()
    const problems = watch(page)
    await page.goto('/frontrow/studio?tab=explorare')
    await expect(page.getByTestId('fs-template')).toHaveCount(3)
    await expect(page.getByText(tt('ro', 'fs.tpl.mesaj-artist'))).toHaveCount(0)
    await page.getByTestId('fs-composer').fill('din orizontal în vertical')
    await page.getByRole('button', { name: tt('ro', 'fs.composer.go') }).click()
    await expect(page).toHaveURL(/\/frontrow\/studio\/vertical$/)
    await page.locator('[data-testid="fs-engine"] input[type="file"]').setInputFiles(WIDE)
    await expect(page.getByTestId('fs-reframe-preview')).toBeVisible()
    await page.getByTestId('fs-render').click()
    await expect(page.getByTestId('fs-result')).toBeVisible({ timeout: 60_000 })
    await page.getByTestId('fs-send').click()
    await expect(page.getByTestId('fs-join')).toBeVisible()
    await page.getByTestId('fs-join-year').fill('1999')
    await page.getByTestId('fs-join-rule').check()
    await page.getByTestId('fs-join-go').click()
    await page.getByTestId('fs-send').click()
    await expect(page.getByTestId('fs-sent')).toBeVisible({ timeout: 30_000 })
    await page.goto('/frontrow/studio?tab=galerie')
    await expect(page.locator('[data-testid="fs-item"][data-status="asteapta"]')).toHaveCount(1)
    await expect(page.getByTestId('fs-download')).toHaveCount(0)
    expect(problems.console.filter((m) => !m.includes('?_rsc='))).toEqual([])
    await ctx.close()
  })
  test('marketingul aprobă clipul, fanul îl descarcă și lipește linkul postării', async ({ browser }) => {
    test.setTimeout(90_000)
    const team = await roleContext(browser, MARKETING)
    const tp = await team.newPage()
    await tp.goto('/consola/studio/fani?tab=aprobare')
    await expect(tp.getByTestId('fs-team-studio')).toHaveAttribute('data-tab', 'aprobare')
    await expect(tp.getByRole('link', { name: tt('ro', 'fs.tab.settings') })).toHaveCount(0)
    await tp.getByTestId('fs-reject').first().click()
    await expect(tp.getByRole('alert').filter({ hasText: 'de ce respingi' })).toBeVisible()
    await tp.getByTestId('fs-approve').first().click()
    await expect(tp.getByText(tt('ro', 'fs.q.empty'))).toBeVisible()
    await tp.goto('/consola/regie')
    await expect(tp.getByTestId('fs-team-studio')).toHaveCount(0)
    await team.close()

    const ctx = await roleContext(browser, FAN, { viewport: PHONE, hasTouch: true, isMobile: true })
    const page = await ctx.newPage()
    await page.goto('/frontrow/studio?tab=galerie')
    await expect(page.locator('[data-testid="fs-item"][data-status="aprobat"]')).toHaveCount(1)
    await expect(page.getByTestId('fs-download')).toHaveCount(1)
    await expect(page.getByTestId('fs-code')).toBeVisible()
    const download = await page.request.get((await page.getByTestId('fs-download').getAttribute('href')) as string)
    expect(download.ok()).toBe(true)
    await page.getByTestId('fs-post-url').fill('https://www.tiktok.com/@sasha.fan/video/7300000000000000042')
    await page.getByTestId('fs-post-handle').fill('@sasha.fan')
    await page.getByRole('button', { name: tt('ro', 'fs.post.send') }).click()
    await expect(page.locator('[data-testid="fs-item"][data-status="postat"]')).toHaveCount(1)
    await ctx.close()
  })

  test('organizatorul vede setările și linkul de invitație al marketingului', async ({ page }) => {
    await page.goto('/consola/studio/fani?tab=setari')
    await expect(page.getByTestId('fs-settings')).toBeVisible()
    await expect(page.getByTestId('fs-invite')).toContainText('/intra/')
  })
  test('pe scenă: butonul din pasul 15 deschide studioul echipei, care face singur un clip vertical', async ({ page }) => {
    test.setTimeout(60_000)
    await page.goto('/consola/studio/fani/vertical?demo=1')
    await expect(page.getByTestId('fs-reframe-preview')).toBeVisible()
    await expect(page.getByTestId('fs-team-download')).toBeVisible({ timeout: 45_000 })
    await expect(page.getByTestId('fs-left')).toHaveCount(0)
  })
  test('organizatorul găsește Studio în Frontrow și în meniul consolei', async ({ page }) => {
    await page.goto('/frontrow')
    await page.getByRole('link', { name: tt('ro', 'fs.title'), exact: true }).first().click()
    await expect(page).toHaveURL(/\/frontrow\/studio$/)
    await expect(page.getByTestId('fs-template')).toHaveCount(3)
    await expect(page.getByTestId('fs-team-note')).toBeVisible()
    await page.getByTestId('fs-team-note').getByRole('link').click()
    await expect(page).toHaveURL(/\/consola\/studio\/fani/)
    await expect(page.locator('.ds-nav-item[aria-current="page"]').first()).toHaveText(/Studio fani/)
  })

  test('Creație: fanul și marketingul deschid Studio direct în aplicațiile de imagine și video, iar generarea spune că nu e conectată placa video', async ({ browser }) => {
    for (const who of [{ claim: FAN, url: '/frontrow/studio' }, { claim: MARKETING, url: '/consola/studio/fani' }]) {
      const ctx = await roleContext(browser, who.claim)
      const page = await ctx.newPage()
      const problems = watch(page)
      await page.goto(who.url)
      await expect(page.getByTestId('fs-creatie')).toBeVisible()
      const frame = page.frameLocator('.fs-creatie-frame')
      if (who.claim === FAN) {
        // a fan lands on Spark (the QM search and the four categories); Synapse is the team's
        await expect(frame.locator('.cat-card')).toHaveCount(4, { timeout: 20_000 })
        await expect(frame.locator('.qm-bar')).toBeVisible()
        await expect(frame.locator('.mode-switch')).toHaveCount(0)
        await expect(frame.getByRole('link', { name: 'Synapse' })).toHaveCount(0)
      } else {
        // the team chooses the mode: Spark or Synapse, and switches from the top bar
        await expect(frame.locator('.mode-card')).toHaveCount(2, { timeout: 20_000 })
        await expect(frame.locator('.mode-switch')).toBeVisible()
      }
      // the search box: without a model key the plain word search answers, and says so
      const qm = await page.request.post('/api/studio/creatie/qm', { data: { text: 'scoate fundalul din poză' } })
      expect(qm.status()).toBe(200)
      const found = (await qm.json()) as { source: string; picks: { id: string }[] }
      expect(found.source).toBe('cuvinte')
      expect(found.picks[0].id).toBe('remove-bg')
      // a fan sees whether a GPU is connected; connecting one is the organiser's
      await expect(frame.locator('.gpu.pod')).toHaveText(/Placa video e oprită/)
      await expect(frame.getByText(/freefield/i)).toHaveCount(0)
      // a link with ?unealta= opens the studio on that tool (the console QM's links)
      await page.goto(`${who.url}?unealta=effects`)
      await expect(page.frameLocator('.fs-creatie-frame').getByRole('heading', { name: /24 de efecte/i })).toBeVisible({ timeout: 20_000 })
      const run = await page.request.post('/api/studio/creatie/apps/effects/run')
      expect(run.status()).toBe(503)
      expect((await run.json()).error).toMatch(/nicio placă video/i)
      // only the studio's own errors count here (the page shell around it has its own tests); its models panel's 404 is the backend's answer
      const ours = (m: string) => m.includes('/studio/creatie') && !m.includes('/api/studio/creatie/models')
      expect(problems.console.filter(ours)).toEqual([])
      expect(problems.requests.filter(ours)).toEqual([])
      await ctx.close()
    }
  })

  test('Creație: galeria rămâne după oprirea plăcii, iar un post de departament intră în Creație fără uneltele de schimbat fața', async ({ browser }) => {
    // the fan's Library reads the saved gallery (empty here), not the GPU's own history
    const fan = await roleContext(browser, FAN)
    const page = await fan.newPage()
    const problems = watch(page)
    await page.goto('/frontrow/studio')
    const frame = page.frameLocator('.fs-creatie-frame')
    await expect(frame.locator('.cat-card')).toHaveCount(4, { timeout: 20_000 })
    await page.goto('/studio/creatie/index.html?cine=fan#/library')
    await expect(page.getByText(/rămâne și după ce placa video se oprește/)).toBeVisible({ timeout: 20_000 })
    const mine = await page.request.get('/api/studio/creatie/galerie')
    expect(mine.status()).toBe(200)
    expect(await mine.json()).toMatchObject({ seesAll: false, items: [] })
    const ours = (m: string) => m.includes('/studio/creatie') && !m.includes('/api/studio/creatie/models')
    expect(problems.console.filter(ours)).toEqual([])
    expect(problems.requests.filter(ours)).toEqual([])
    await fan.close()

    // a post of a department: only the Creație tab, its department's gallery, no swap tools, and it may ask for the GPU
    const post = await roleContext(browser, { role: 'post', sub: postSub('F2') })
    const p2 = await post.newPage()
    await p2.goto('/consola/studio/fani?tab=aprobare')
    await expect(p2.getByTestId('fs-creatie')).toBeVisible()
    await expect(p2.frameLocator('.fs-creatie-frame').locator('.mode-card')).toHaveCount(2, { timeout: 20_000 })
    const gal = (await (await p2.request.get('/api/studio/creatie/galerie')).json()) as { gallery: string; galleries: { label: string }[] }
    expect(gal.gallery).toMatch(/^dept:/)
    expect(gal.galleries[0].label).not.toBe('Galeria mea')
    const apps = (await (await p2.request.get('/api/studio/creatie/apps')).json()) as { apps: { id: string }[] }
    expect(apps.apps.some((a) => a.id === 'face-swap')).toBe(false)
    expect((await p2.request.post('/api/studio/creatie/apps/face-swap/run')).status()).toBe(403)
    const pod = (await (await p2.request.get('/api/studio/creatie/pod?unealta=effects')).json()) as { pod: unknown; canGenerate: boolean }
    expect(pod).toMatchObject({ pod: null, canGenerate: true })
    await post.close()
  })
})
