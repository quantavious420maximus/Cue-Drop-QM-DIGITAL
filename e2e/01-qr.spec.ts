import { test, expect } from './base'
import { freshContext } from './helpers'
import { signEntryToken } from '../src/domain/acces/token'

test('Rotirea codurilor respinge scanările vechi și păstrează sesiunile deja deschise', async ({ browser, page }) => {
  const secret = process.env.E2E_SESSION_SECRET
  if (!secret) throw new Error('Run through e2e/run.mjs')
  const expiry = Math.floor(Date.now() / 1000) + 600
  const path = async (epoch: number) => '/intra/' + await signEntryToken(secret, { role: 'echipa', sub: '-' }, epoch, expiry)
  await page.goto('/qr')
  await expect(page.locator('[id^="cod-"] .ds-qr svg')).toHaveCount(4)
  const phone = await freshContext(browser)
  try {
    const old = await path(0)
    const enter = (url: string) => phone.request.get(url, { maxRedirects: 0 })
    expect((await enter(old)).status()).toBe(303)
    await page.locator('details').filter({ has: page.getByTestId('qr-new') }).locator('summary').click()
    await page.getByTestId('qr-new').click()
    await page.getByRole('button', { name: 'Fă coduri noi', exact: true }).click()
    await expect.poll(async () => (await enter(old)).status()).toBe(403)
    expect((await enter('/echipa')).status()).toBe(200)
    expect((await enter('/qr')).status()).toBe(403)
    expect((await enter(await path(1))).status()).toBe(303)
  } finally {
    await phone.close()
  }
})
