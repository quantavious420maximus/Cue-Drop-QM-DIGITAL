import { resolve } from 'node:path'
import { defineConfig, devices } from '@playwright/test'

/**
 * Records the studio's example clips with our own engines (`npx playwright test --config scripts/studio-examples.config.ts`).
 * Its own production server on port 4811 with a throwaway password and session secret, the in-memory store, no keys; a muted Chrome
 * (no silence script: the videos must really play). Run `npm run build` first. Writes public/studio/exemple/*.
 */
const SECRET = 'exemple-studio-secret-de-unica-folosinta'
export default defineConfig({
  testDir: '.',
  testMatch: /studio-examples\.spec\.ts/,
  timeout: 240_000,
  workers: 1,
  use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:4811', launchOptions: { args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] } },
  webServer: {
    command: 'npx next start -p 4811',
    cwd: resolve(__dirname, '..'),
    url: 'http://localhost:4811/parola',
    reuseExistingServer: false,
    env: { SCENA_PERSIST: '0', ANTHROPIC_API_KEY: '', ELEVENLABS_API_KEY: '', HEYGEN_API_KEY: '', SCENA_BRIDGE_KEY: '', SCENA_PASSWORD: 'parola-de-unica-folosinta', SCENA_SESSION_SECRET: SECRET, E2E_EXAMPLES_SECRET: SECRET },
  },
})
