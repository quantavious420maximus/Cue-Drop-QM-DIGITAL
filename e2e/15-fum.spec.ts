import { expect, test } from './base'
import { readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { watch } from './helpers'

/** Every page of src/app with no parameter in its path, as the route it serves (route groups like `(magazin)` vanish from the path). */
function staticPages(): string[] {
  const root = join(process.cwd(), 'src', 'app')
  const out: string[] = []
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name)
      if (statSync(full).isDirectory()) walk(full)
      else if (name === 'page.tsx') {
        const route = '/' + relative(root, dir).split('/').filter((s) => s !== '' && !(s.startsWith('(') && s.endsWith(')'))).join('/')
        if (!route.includes('[')) out.push(route === '/' ? '/' : route.replace(/\/$/, ''))
      }
    }
  }
  walk(root)
  return out.sort()
}

const PAGES = staticPages()
const NOISE = /WebGL|GL Driver|THREE\.|was preloaded using link preload/i
/** A dictionary key that reached the screen instead of its text (a missing translation shows the key). */
const RAW_KEY = /\b(cf|tk|sh|ctl|oam|rs|tour|bu|mt|dep|ev|acr|qm|ui|lang|nav|st|cl|ln|ar|sf|ec|fr)\.[a-z0-9]+(\.[a-z0-9]+)+\b/
const dirty: { path: string; console: string[]; requests: string[] }[] = []

test.describe('15. Fum: fiecare pagină statică', () => {
  test('lista paginilor nu e goală', () => {
    expect(PAGES.length).toBeGreaterThan(40)
    test.info().annotations.push({ type: 'routes', description: `${PAGES.length} pages: ${PAGES.join(' ')}` })
  })

  for (const lang of ['ro', 'en'] as const) {
    for (const path of PAGES) {
      test(`${path} răspunde 200 sau redirecționează (${lang.toUpperCase()})`, async ({ page }) => {
        if (lang === 'en') await page.context().addCookies([{ name: 'scena_lang', value: 'en', url: process.env.E2E_BASE_URL ?? 'http://localhost' }])
        const problems = watch(page)
        const response = await page.goto(path, { waitUntil: 'load' })
        const status = response?.status() ?? 0
        expect(status, `${path} -> ${status}`).toBeLessThan(400)
        await expect(page.locator('body')).not.toContainText('Application error')
        await expect(page.locator('body')).not.toContainText('This page could not be found')
        if (path === '/control' || path === '/regie/perete') await page.waitForTimeout(6_000)
        else await page.waitForTimeout(1_500)
        const text = await page.locator('body').innerText()
        expect(text.match(RAW_KEY)?.[0] ?? null, `${path} (${lang}) shows a raw dictionary key`).toBeNull()
        const c = problems.console.filter((m) => !NOISE.test(m))
        if (c.length > 0 || problems.requests.length > 0) dirty.push({ path: `${path} (${lang})`, console: c, requests: problems.requests })
      })
    }
  }

  test('nicio pagină nu scrie erori în consolă și nicio cerere de pe același site nu cade', async () => {
    const lines = dirty.map((d) => `${d.path}: ${[...d.console, ...d.requests].join(' ; ')}`)
    test.info().annotations.push({ type: 'dirty-pages', description: lines.join('\n') || 'none' })
    expect(lines, lines.join('\n')).toEqual([])
  })
})
