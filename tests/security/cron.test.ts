import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GET } from '../../src/app/api/cron/clipuri/route'
import { bearerToken, secretsMatch } from '../../src/lib/secrets'

const call = (auth?: string) => GET(new Request('https://scena.test/api/cron/clipuri', { headers: auth ? { authorization: auth } : {} }))

beforeEach(() => {
  vi.stubEnv('SCENA_PERSIST', '0')
  vi.stubEnv('YOUTUBE_API_KEY', '') // the readings stay simulated: no network
})
afterEach(() => vi.unstubAllEnvs())

describe('ruta cron', () => {
  it('fără CRON_SECRET răspunde 503 și nu face nimic, chiar și fără antet', async () => {
    vi.stubEnv('CRON_SECRET', '')
    expect((await call()).status).toBe(503)
    expect((await call('Bearer ')).status).toBe(503)
    vi.stubEnv('CRON_SECRET', '   ')
    expect((await call('Bearer    ')).status).toBe(503)
  })

  it('cu secret greșit sau fără antet dă 401', async () => {
    vi.stubEnv('CRON_SECRET', 'secret-de-proba')
    expect((await call()).status).toBe(401)
    expect((await call('Bearer gresit')).status).toBe(401)
    expect((await call('secret-de-proba')).status).toBe(401)
    expect((await call('Basic secret-de-proba')).status).toBe(401)
    expect((await call('Bearer secret-de-proba-si-altceva')).status).toBe(401)
  })

  it('cu secretul bun dă 200 și doar numere', async () => {
    vi.stubEnv('CRON_SECRET', 'secret-de-proba')
    const res = await call('Bearer secret-de-proba')
    expect(res.status).toBe(200)
    const body = (await res.json()) as Record<string, unknown>
    expect(Object.keys(body).sort()).toEqual(['campaigns', 'clips', 'failed', 'flagged', 'snapshots', 'studioFilesRemoved'])
    for (const v of Object.values(body)) expect(typeof v).toBe('number')
    expect(body.campaigns).toBe(1)
  })

  it('compararea secretelor nu depinde de lungime și citește corect antetul', () => {
    expect(secretsMatch('a', 'a')).toBe(true)
    expect(secretsMatch('a', 'b')).toBe(false)
    expect(secretsMatch('a', 'aa')).toBe(false)
    expect(bearerToken('Bearer abc')).toBe('abc')
    expect(bearerToken('bearer abc')).toBe('abc')
    expect(bearerToken('Bearer')).toBeNull()
    expect(bearerToken(null)).toBeNull()
  })
})
