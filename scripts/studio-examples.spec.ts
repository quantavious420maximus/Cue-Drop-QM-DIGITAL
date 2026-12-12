import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from '@playwright/test'
import { ROLE_COOKIE, signRoleSession } from '../src/domain/acces/token'
import { fanSub } from '../src/domain/frontrow/actor'

const SECRET = 'exemple-studio-secret-de-unica-folosinta'
const OUT = join(process.cwd(), 'public', 'studio', 'exemple')
const WIDE = join(process.cwd(), 'public', 'studio', 'demo', 'orizontal.mp4')

for (const id of (process.env.ONLY ? [process.env.ONLY] : ['montaj-ritm', 'clip-campanie', 'vertical']) as ('montaj-ritm' | 'clip-campanie' | 'vertical')[]) {
  test(`exemplu ${id}`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } })
    await ctx.addCookies([{ name: ROLE_COOKIE, value: await signRoleSession(SECRET, { role: 'client', sub: fanSub('f-4') }, Math.floor(Date.now() / 1000) + 3600), url: 'http://localhost:4811' }])
    const page = await ctx.newPage()
    await page.goto(`/frontrow/studio/${id}`)
    await page.waitForTimeout(2500)
    // our own drawn stage-light clips (scripts/studio-stage-lights.py, piped to ffmpeg) as the footage of the montage templates
    const SRC = process.env.EXAMPLE_SRC
    if (SRC && id !== 'vertical') {
      const files = id === 'montaj-ritm' ? [0, 1, 2, 3] : [3, 0]
      await page.locator('[data-testid="fs-engine"] input[type="file"]').first().setInputFiles(files.map((n) => join(SRC, `scena-${n}.mp4`)))
      await page.waitForTimeout(3000)
    }
    if (id === 'vertical') {
      await page.locator('[data-testid="fs-engine"] input[type="file"]').setInputFiles(WIDE)
      await page.getByTestId('fs-reframe-preview').waitFor()
      await page.waitForTimeout(1000)
    }
    await page.getByTestId('fs-render').click()
    const result = page.getByTestId('fs-result')
    await result.waitFor({ timeout: 200_000 })
    const src = await result.getAttribute('src')
    const bytes: number[] = await page.evaluate(async (u) => [...new Uint8Array(await (await fetch(u as string)).arrayBuffer())], src)
    const ext = (await page.evaluate(async (u) => (await fetch(u as string)).headers.get('content-type') ?? '', src)).includes('webm') ? 'webm' : 'mp4'
    writeFileSync(join(OUT, `${id}.${ext}`), Buffer.from(bytes))
    await ctx.close()
  })
}
