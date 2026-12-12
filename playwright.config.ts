import { defineConfig, devices } from '@playwright/test'

/**
 * The suite runs against the server that `e2e/run.mjs` starts (E2E_BASE_URL). Run it with `npm run e2e`, never against production.
 * One worker: the server keeps one in-memory store and the journeys build on each other in file order (01 ... 15).
 */
const baseURL = process.env.E2E_BASE_URL ?? 'http://localhost:0'
/**
 * The session bridge of „Mesajul artistului” has a spec of its own (33) that needs a server with a bridge key and a stand-in for HeyGen, and so does the
 * pitch remote's walk through the artist's message (35: a clip has to be generated) and the selfie with the clip made ahead (40). `e2e/run.mjs` starts that
 * server after the main run and sets E2E_PUNTE=1: then only those run. In the main run they are left out.
 */
const BRIDGE_SPEC = /(33-punte-mesaj|35-telecomanda-artist|40-telecomanda-selfie)\.spec\.ts/
const bridgeRun = process.env.E2E_PUNTE === '1'

export default defineConfig({
  testDir: './e2e',
  testMatch: /.*\.spec\.ts/,
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 120_000,
  expect: { timeout: 20_000 },
  reporter: [['list'], ['json', { outputFile: bridgeRun ? 'e2e-results/results-punte.json' : 'e2e-results/results.json' }]],
  outputDir: 'e2e-results/artifacts',
  use: { baseURL, actionTimeout: 30_000, navigationTimeout: 60_000, trace: 'off', screenshot: 'only-on-failure', video: 'off', locale: 'ro-RO' },
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    { name: 'desktop', testMatch: bridgeRun ? BRIDGE_SPEC : /.*\.spec\.ts/, testIgnore: bridgeRun ? [] : [/29-repetitie\.spec\.ts/, BRIDGE_SPEC], use: { ...devices['Desktop Chrome'], launchOptions: { args: ['--mute-audio'] }, viewport: { width: 1280, height: 720 }, storageState: 'e2e-results/owner.json' }, dependencies: ['setup'] },
    // The rehearsal (29) is timed, and the 3D map of Event Control is what a presenter's laptop draws with its graphics chip. Headless Chrome draws it in
    // software (SwiftShader), where the page is blocked for 10 s and more: not what a laptop does. So this project asks for the Mac's own graphics
    // (ANGLE on Metal); E2E_SOFTWARE_GL=1 puts the software drawing back, to see the worst case. Still muted: --mute-audio and the silence script.
    {
      name: 'repetitie',
      testMatch: bridgeRun ? /a-spec-that-does-not-exist/ : /29-repetitie\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], launchOptions: { args: ['--mute-audio', ...(process.platform === 'darwin' && process.env.E2E_SOFTWARE_GL !== '1' ? ['--use-angle=metal', '--ignore-gpu-blocklist'] : [])] }, viewport: { width: 1280, height: 720 }, storageState: 'e2e-results/owner.json' },
      dependencies: ['setup'],
    },
  ],
})
