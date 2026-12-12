import { expect, test } from './base'
import type { Locator } from '@playwright/test'
import { tt } from './t'

/** The words of a block, whatever the line breaks the layout gives them at that moment. */
const words = async (l: Locator): Promise<string> => ((await l.textContent()) ?? '').replace(/\s+/g, ' ').trim()

/**
 * UX-019: the after-event report is one frozen dataset. The page says when it was taken, the tile and the summary carry the same money and the same count of
 * payments, „Scrie cu Claude” (no model key on this server) answers from that same dataset with a plain sentence, and no figure is a bare „n/a”.
 */
test.describe('36. Raportul: un singur set de date înghețat', () => {
  test('caseta „Încasat” și rezumatul au aceleași cifre, înainte și după „Scrie cu Claude”', async ({ page }) => {
    await page.goto('/consola/raport')
    const raport = page.getByTestId('raport')
    await expect(raport).toBeVisible()
    const takenAt = await raport.getAttribute('data-snapshot-at')
    expect(takenAt).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/)
    await expect(page.getByTestId('raport-instantaneu')).toContainText(tt('ro', 'pg.rep.snapshot', { at: '' }).trim())
    await expect(page.getByTestId('raport-instantaneu').locator('time')).toHaveAttribute('datetime', takenAt!)

    const tiles = await words(page.locator('.tb-kpis'))
    const spend = /([\d.]+)\slei/.exec(tiles)?.[1]
    const payments = /([\d.]+)\splăți/.exec(tiles)?.[1]
    expect(spend, tiles).toBeTruthy()
    expect(payments, tiles).toBeTruthy()
    const summary = page.locator('.money-summary')
    const before = await words(summary)
    expect(before).toContain(`${spend} de lei`)
    expect(before).toContain(`${payments} de plăți`)
    await expect(raport).not.toContainText('n/a')

    const [response] = await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/raport') && r.request().method() === 'POST'), page.getByTestId('report-write').click()])
    expect(response.status()).toBe(200)
    const sent = response.request().postDataJSON() as { taken_at: string; digest: string; lang: string }
    expect(sent.taken_at).toBe(takenAt)
    expect(sent.digest).toMatch(/^[0-9a-f]{64}$/)
    const body = (await response.json()) as { taken_at: string; digest: string; source: string }
    // the server wrote from the dataset of the page, not from a later reading
    expect(body.taken_at).toBe(takenAt)
    expect(body.digest).toBe(sent.digest)
    expect(body.source).toBe('local')
    await expect(page.getByTestId('report-note')).toHaveText(tt('ro', 'pg.rep.fallback'))
    await expect(page.getByTestId('report-note')).not.toContainText(/chei/i)
    await expect(page.getByTestId('report-label')).toHaveText('rezumat local')
    expect(await words(summary)).toBe(before)
    expect(await words(page.locator('.tb-kpis'))).toBe(tiles)
  })

  test('în engleză, rezumatul local cerut de la server vine în engleză, din același set', async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: 'scena_lang', value: 'en', url: baseURL! }])
    await page.goto('/consola/raport')
    await expect(page.getByTestId('raport-instantaneu')).toContainText(tt('en', 'pg.rep.snapshot', { at: '' }).trim())
    const summary = page.locator('.money-summary')
    const before = await words(summary)
    expect(before).toMatch(/people came in/)
    const [response] = await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/raport') && r.request().method() === 'POST'), page.getByTestId('report-write').click()])
    expect(response.status()).toBe(200)
    await expect(page.getByTestId('report-note')).toHaveText(tt('en', 'pg.rep.fallback'))
    expect(await words(summary)).toBe(before)
    expect(await words(summary)).not.toMatch(/au intrat/)
    await expect(page.getByTestId('raport')).not.toContainText('n/a')
  })
})
