import { readFile } from 'node:fs/promises'
import { expect, test } from './base'
import { clientSub, roleContext, setLang, watch } from './helpers'
import { tt } from './t'

const ORG = { role: 'organizator', sub: '-' } as const
const SERA = { role: 'artist', sub: 'sera-voinic' } as const
const EXPORT = '/consola/export/frontrow'

test.describe('20. Frontrow: exportul rezultatelor și drumurile spre el', () => {
  test('organizatorul descarcă CSV-ul de pe „Rezultate”: BOM, o misiune din seed, vizualizările marcate MODEL, datele marcate demo', async ({ browser }) => {
    const ctx = await roleContext(browser, ORG)
    const page = await ctx.newPage()
    const problems = watch(page)
    await page.goto('/consola/frontrow?vedere=rezultate')
    await expect(page.getByTestId('frontrow-csv')).toContainText(tt('ro', 'fr.org.csv.note'))

    const read = async (testid: string): Promise<{ name: string; body: string; bytes: Buffer }> => {
      const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId(testid).click()])
      const path = await download.path()
      const bytes = await readFile(path)
      return { name: download.suggestedFilename(), body: bytes.toString('utf8'), bytes }
    }
    const missions = await read('frontrow-csv-pe-misiune')
    expect(missions.name).toBe('scena-frontrow-pe-misiune.csv')
    expect(missions.bytes.subarray(0, 3).toString('hex')).toBe('efbbbf')
    expect(missions.body).toContain('Fă un TikTok pe sound-ul piesei')
    expect(missions.body).toContain('Sera Voinic')
    expect(missions.body).toContain('Vizualizări (MODEL, nu măsurate)')
    expect(missions.body).toContain('Date demo')
    expect(missions.body).not.toContain(String.fromCharCode(0x2014))
    const artists = await read('frontrow-csv-pe-artist')
    expect(artists.name).toBe('scena-frontrow-pe-artist.csv')
    expect(artists.body).toContain('Matei Zorilă')
    expect(artists.body).toContain('MODEL')

    // the file is the one a request for it returns, with the headers a download needs
    const res = await ctx.request.get(`${EXPORT}/pe-misiune`)
    expect(res.status()).toBe(200)
    expect(res.headers()['content-type']).toContain('text/csv')
    expect(res.headers()['content-disposition']).toContain('attachment')
    expect((await ctx.request.get(`${EXPORT}/nu-exista`)).status()).toBe(404)
    expect(problems.console.filter((m) => !/Failed to load resource/.test(m))).toEqual([])
    await ctx.close()
  })

  test('un artist nu primește fișierul: nimic din rezultatele labelului nu iese', async ({ browser }) => {
    const ctx = await roleContext(browser, SERA)
    const res = await ctx.request.get(`${EXPORT}/pe-misiune`, { maxRedirects: 0 })
    expect(res.headers()['content-type'] ?? '').not.toContain('text/csv')
    expect(await res.text()).not.toContain('Misiune;')
    expect(res.status()).not.toBe(200)
    await ctx.close()
  })

  test('drumurile spre Frontrow: cumpărătorul din pagina lui, proprietarul din /start, în ambele limbi', async ({ browser, page }) => {
    const buyer = await roleContext(browser, { role: 'client', sub: clientSub('frontrow-intrare@example.test') })
    const bp = await buyer.newPage()
    await bp.goto('/demo/client')
    const card = bp.getByTestId('client-frontrow')
    await expect(card).toContainText(tt('ro', 'fr.client.title'))
    await card.getByRole('link', { name: tt('ro', 'fr.client.open') }).click()
    await expect(bp).toHaveURL(/\/frontrow$/)
    await expect(bp.getByRole('link', { name: tt('ro', 'fr.land.enter') })).toBeVisible()
    await buyer.close()

    for (const lang of ['en', 'ro'] as const) {
      await page.goto('/start')
      await setLang(page, lang === 'ro' ? 'RO' : 'EN')
      const link = page.getByTestId('start-link-frontrow')
      await expect(link).toHaveText(tt(lang, 'start.l.frontrow'))
      await link.click()
      await expect(page).toHaveURL(/\/consola\/frontrow$/)
      await expect(page.getByRole('link', { name: tt(lang, 'fr.org.tab.results') })).toBeVisible()
    }
    await page.goto('/start')
    await setLang(page, 'RO')
  })
})
