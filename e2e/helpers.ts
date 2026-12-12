import { expect, type Browser, type BrowserContext, type Locator, type Page } from '@playwright/test'
import type { Role } from '../src/domain/acces/roles'
import { clientSub, postSub, ROLE_COOKIE, signRoleSession } from '../src/domain/acces/token'

/** Handed over by e2e/run.mjs (generated for this run). Never printed. */
export const PASSWORD = process.env.E2E_PASSWORD ?? ''
export const INGEST_KEY = process.env.E2E_INGEST_KEY ?? ''

/** Next keeps the previous page hidden next to the new one, so a plain `main` can match two elements: take the visible one. */
export const main = (page: Page): Locator => page.locator('main:visible').first()

export interface Problems {
  /** console.error and uncaught page errors */
  console: string[]
  /** same-origin requests that failed or came back 4xx/5xx */
  requests: string[]
}

/** Listens for console errors, page errors and failed same-origin requests. Call it before the first navigation. */
export function watch(page: Page): Problems {
  const found: Problems = { console: [], requests: [] }
  const origin = new URL(process.env.E2E_BASE_URL ?? 'http://localhost').origin
  page.on('console', (m) => {
    if (m.type() === 'error') found.console.push(`${m.text()} @ ${m.location().url}`.slice(0, 300))
  })
  page.on('pageerror', (e) => found.console.push(`pageerror: ${e.message}`.slice(0, 300)))
  page.on('requestfailed', (r) => {
    if (r.url().startsWith(origin) && !(r.failure()?.errorText ?? '').includes('ABORTED')) found.requests.push(`FAILED ${r.method()} ${r.url().replace(origin, '')} ${r.failure()?.errorText}`)
  })
  page.on('response', (r) => {
    if (r.url().startsWith(origin) && r.status() >= 400) found.requests.push(`${r.status()} ${r.request().method()} ${r.url().replace(origin, '')}`)
  })
  return found
}

export async function loginForm(page: Page, password: string): Promise<void> {
  await page.goto('/parola')
  await page.locator('input[name="parola"]').fill(password)
  await page.locator('input[name="parola"]').press('Enter')
}

export const langRadio = (page: Page, lang: 'RO' | 'EN'): Locator => page.getByRole('radio', { name: lang, exact: true })

export async function setLang(page: Page, lang: 'RO' | 'EN'): Promise<void> {
  const r = langRadio(page, lang)
  // the switch answers only once the page is hydrated: a click that lands before that is lost (seen once in a full run, right after a `goto`),
  // so the click is tried again until the radio is the checked one. What is asserted is the same: the radio is checked and the cookie is set.
  await expect(async () => {
    if ((await r.getAttribute('aria-checked')) !== 'true') await r.click()
    await expect(langRadio(page, lang)).toHaveAttribute('aria-checked', 'true', { timeout: 4_000 })
  }).toPass({ timeout: 30_000 })
  await expect.poll(async () => (await page.context().cookies()).find((c) => c.name === 'scena_lang')?.value ?? 'ro').toBe(lang.toLowerCase())
}

/** The shop's first purchasable ticket: add it to the cart (the page is the Romanian one unless the language was switched). */
export async function addFirstTicket(page: Page): Promise<void> {
  await page.goto('/magazin')
  await page.getByRole('button', { name: /^(Adaugă în coș|Add to cart)/ }).first().click()
  await expect(page.getByRole('link', { name: /^(Coș|Cart), 1/ })).toBeVisible()
}

/** A fresh browser context with no cookie at all: somebody who only has a link. */
export async function freshContext(browser: Browser, options: Parameters<Browser['newContext']>[0] = {}): Promise<BrowserContext> {
  return browser.newContext({ storageState: { cookies: [], origins: [] }, baseURL: process.env.E2E_BASE_URL, ...options })
}

/**
 * On /consola/oameni (owner): add a person by hand, put them on a post, invite them and return the signed link.
 * The link is read through the clipboard button, the way an organiser would copy it.
 */
export async function inviteHolder(page: Page, name: string, post: string, email = `${name.toLowerCase().replace(/\W+/g, '-')}@example.test`): Promise<string> {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/consola/oameni')
  // the form lives in the sheet of „Adaugă oameni”; the sheet is closed again before the list is used
  await page.getByRole('button', { name: 'Adaugă oameni' }).click()
  const form = page.getByRole('form', { name: 'Adaugă un om' })
  await form.getByRole('textbox', { name: 'Nume' }).fill(name)
  await form.getByRole('textbox', { name: 'E-mail' }).fill(email)
  await form.getByRole('button', { name: 'Adaugă' }).click()
  await expect(form.getByRole('status')).toContainText(name)
  await page.keyboard.press('Escape')
  const row = () => page.getByRole('row', { name: new RegExp(name) }).first()
  await row().getByRole('combobox').fill(post)
  await row().getByRole('button', { name: 'Pune pe post' }).click()
  await expect(row()).toContainText('Pe post')
  await row().getByRole('button', { name: 'Invită' }).click()
  const invite = page.getByRole('region', { name: 'Invitații' }).getByRole('row', { name: new RegExp(name) })
  await expect(invite).toContainText('Trimisă')
  await invite.getByRole('button', { name: 'Copiază linkul' }).click()
  const link = await page.evaluate(() => navigator.clipboard.readText())
  expect(link).toMatch(/\/intra\/post\./)
  return link
}

/** Opens a signed link in a fresh context; the context then holds the role session. */
export async function enterWithLink(browser: Browser, link: string, options: Parameters<Browser['newContext']>[0] = {}): Promise<{ context: BrowserContext; page: Page }> {
  const context = await freshContext(browser, options)
  const page = await context.newPage()
  await page.goto(link)
  return { context, page }
}

/**
 * A browser context that holds only a role session (no password), the way a QR code leaves it. The cookie is signed with the throwaway
 * session secret of this run (E2E_SESSION_SECRET, made by e2e/run.mjs), so it works only against the server that run started.
 */
export async function roleContext(browser: Browser, claim: { role: Role; sub: string }, options: Parameters<Browser['newContext']>[0] = {}): Promise<BrowserContext> {
  const secret = process.env.E2E_SESSION_SECRET ?? ''
  if (secret === '') throw new Error('E2E_SESSION_SECRET is missing: run the suite through e2e/run.mjs')
  const value = await signRoleSession(secret, claim, Math.floor(Date.now() / 1000) + 3600)
  const context = await freshContext(browser, options)
  await context.addCookies([{ name: ROLE_COOKIE, value, url: process.env.E2E_BASE_URL ?? 'http://localhost' }])
  return context
}

export { postSub, clientSub }

/** The numbers of the Loop funnel, by their label. */
export async function funnel(page: Page): Promise<Record<string, number>> {
  await page.goto('/consola/bucla')
  const region = page.getByRole('region', { name: 'Treptele, de la bilet la comandă' })
  await expect(region.getByText('Deschideri', { exact: true })).toBeVisible()
  const texts = await region.locator('p').allInnerTexts()
  const out: Record<string, number> = {}
  for (const label of ['Posesori de bilet', 'Clipuri făcute', 'Clipuri aprobate', 'Deschideri', 'Adăugări în coș', 'Comenzi aduse']) {
    const i = texts.indexOf(label)
    out[label] = i < 0 ? Number.NaN : Number(texts[i + 1].replace(/\D/g, ''))
  }
  return out
}

/** The owner's setting „QM vorbește” (on the status page): `ro` for the specs that are about the Romanian engine, `en` (the default) otherwise. */
export async function setQmLang(browser: Browser, lang: 'ro' | 'en'): Promise<void> {
  const context = await browser.newContext({ storageState: 'e2e-results/owner.json', baseURL: process.env.E2E_BASE_URL })
  const page = await context.newPage()
  await page.goto('/regie/stare')
  await page.getByTestId(`qm-lang-${lang}`).click()
  await expect(page.getByTestId('qm-lang')).toHaveAttribute('data-value', lang)
  await context.close()
}

/**
 * The checkout's two answers for the artist's message: the first name (kept when it is filled in already) and the favourite artist, both required, the
 * demo artist being the one that can be chosen.
 */
export async function answerCheckout(page: Page, firstName = 'Maria'): Promise<void> {
  const name = page.locator('#first_name')
  if ((await name.inputValue()) === '') await name.fill(firstName)
  await page.getByTestId('buy-artist-andru').getByRole('radio').check()
}
