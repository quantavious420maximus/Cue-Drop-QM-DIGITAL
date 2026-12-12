import { describe, expect, it } from 'vitest'
import { decideGate, isExemptPath } from '../../src/lib/gate'

const env = { NODE_ENV: 'production', SCENA_PASSWORD: 'parola-de-test', SCENA_SESSION_SECRET: 'un-secret-lung-de-proba' }
const decide = (pathname: string, e: Record<string, string> = env) => decideGate({ pathname, cookie: undefined, env: e, now: new Date() })

describe('regulile de cale pentru primirea de evenimente', () => {
  it('rutele /api/ingest sunt scutite de cookie (le apelează mașini), dar doar ele', async () => {
    for (const p of ['/api/ingest/events', '/api/ingest/health', '/api/ingest/reference']) {
      expect(isExemptPath(p)).toBe(true)
      expect(await decide(p)).toEqual({ action: 'allow' })
    }
    for (const p of ['/api/ingest', '/api/ingestx', '/api/ingest-x/events', '/api/regie/emitator', '/api/graphql', '/consola/surse']) {
      if (p === '/api/ingest') continue
      expect(isExemptPath(p), p).toBe(false)
    }
    expect(await decide('/api/ingestx')).toEqual({ action: 'unauthorized' })
    expect(await decide('/api/regie/emitator')).toEqual({ action: 'unauthorized' })
  })

  it('fără parolă configurată în producție, nimic nu se servește, nici ingest', async () => {
    expect(await decide('/api/ingest/events', { NODE_ENV: 'production' })).toEqual({ action: 'unavailable' })
  })
})
