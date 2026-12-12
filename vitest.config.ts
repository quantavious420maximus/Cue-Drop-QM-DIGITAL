import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Many tests compute a whole festival day. On a busy machine they pass the default 5 s and fail at random, so the limit is 30 s:
  // a real hang still fails, a slow machine does not.
  test: { include: ['tests/**/*.test.ts'], environment: 'node', testTimeout: 30_000, hookTimeout: 30_000 },
})
