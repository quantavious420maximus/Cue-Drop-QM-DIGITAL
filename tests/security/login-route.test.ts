import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { POST } from '../../src/app/parola/intra/route'
import { GATE_COOKIE, verifySession } from '../../src/lib/gate'

const SECRET = 'un-secret-lung-de-cel-putin-16'
let n = 0
const ip = () => `10.0.0.${++n}`

function post(body: Record<string, string>, address: string) {
  return POST(new Request('https://scena.test/parola/intra', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', 'x-forwarded-for': address }, body: new URLSearchParams(body) }))
}

beforeEach(() => {
  vi.stubEnv('NODE_ENV', 'production')
  vi.stubEnv('SCENA_PASSWORD', 'parola-de-proba')
  vi.stubEnv('SCENA_SESSION_SECRET', SECRET)
})
afterEach(() => vi.unstubAllEnvs())

describe('formularul de parolă', () => {
  it('parola bună dă un cookie semnat, httpOnly, secure și sameSite=lax, și duce înapoi', async () => {
    const res = await post({ parola: 'parola-de-proba', inapoi: '/consola' }, ip())
    expect(res.status).toBe(303)
    expect(new URL(res.headers.get('location') as string).pathname).toBe('/consola')
    const cookie = res.headers.get('set-cookie') ?? ''
    expect(cookie).toMatch(/httponly/i)
    expect(cookie).toMatch(/secure/i)
    expect(cookie).toMatch(/samesite=lax/i)
    const value = new RegExp(`${GATE_COOKIE}=([^;]+)`).exec(cookie)?.[1] as string
    expect(await verifySession(SECRET, value, Math.floor(Date.now() / 1000))).toBe(true)
  })

  it('un „înapoi” de pe alt site e ignorat', async () => {
    const res = await post({ parola: 'parola-de-proba', inapoi: '//evil.example' }, ip())
    expect(new URL(res.headers.get('location') as string).host).toBe('scena.test')
  })

  it('parola greșită duce la /parola cu eroare, fără cookie', async () => {
    const res = await post({ parola: 'gresita' }, ip())
    expect(res.status).toBe(303)
    expect(res.headers.get('location')).toBe('https://scena.test/parola?eroare=1')
    expect(res.headers.get('set-cookie')).toBeNull()
  })

  it('după cinci greșeli de la aceeași adresă, a șasea încercare primește 429, și cu parola bună; altă adresă merge', async () => {
    const a = ip()
    for (let i = 0; i < 5; i++) expect((await post({ parola: 'x' }, a)).status).toBe(303)
    const limited = await post({ parola: 'parola-de-proba' }, a)
    expect(limited.status).toBe(429)
    expect(limited.headers.get('retry-after')).toBe('600')
    expect(limited.headers.get('set-cookie')).toBeNull()
    expect(await limited.text()).toContain('Demo HACKSTAGE')
    expect((await post({ parola: 'parola-de-proba' }, ip())).status).toBe(303)
  })

  it('în producție fără configurare răspunde 503, iar fără parolă în dezvoltare nu cere nimic', async () => {
    vi.stubEnv('SCENA_PASSWORD', '')
    expect((await post({ parola: 'x' }, ip())).status).toBe(503)
    vi.stubEnv('NODE_ENV', 'development')
    const res = await post({ parola: 'x' }, ip())
    expect(res.status).toBe(303)
    expect(res.headers.get('set-cookie')).toBeNull()
  })
})
