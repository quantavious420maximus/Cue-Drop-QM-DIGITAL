import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { proxy } from '../../src/proxy'
import { GET } from '../../src/app/intra/[token]/route'
import { entryCodes, qrEpoch, rotateQr } from '../../src/domain/acces/qr'
import { ROLE_COOKIE, signEntryToken, verifyRoleSession } from '../../src/domain/acces/token'
import { qrSvg } from '../../src/lib/qr'
import { getTwinStore } from '../../src/twin/context'

const SECRET = 'un-secret-lung-de-cel-putin-16'
const NOW = new Date()

beforeEach(() => {
  vi.stubEnv('NODE_ENV', 'production')
  vi.stubEnv('SCENA_PERSIST', '0') // production mode would open the file store of the dev server: this file works on a store in memory only
  vi.stubEnv('SCENA_PASSWORD', 'parola-de-proba')
  vi.stubEnv('SCENA_SESSION_SECRET', SECRET)
})
afterEach(() => vi.unstubAllEnvs())

const enter = (token: string) => GET(new Request(`https://scena.test/intra/${token}`), { params: Promise.resolve({ token }) } as never)

describe('codurile QR', () => {
  it('fac patru coduri, iar al artistului poartă actul', async () => {
    const codes = await entryCodes(SECRET, 0, NOW, 'trupa-nisipul-canta')
    expect(codes.map((c) => c.role)).toEqual(['client', 'artist', 'organizator', 'echipa'])
    expect(codes[1].token.split('.')[1]).toBe('trupa-nisipul-canta')
    expect(codes.every((c) => c.line.length > 20)).toBe(true)
  })

  it('SVG-ul se desenează pe server', async () => {
    const svg = await qrSvg('https://scena.test/intra/x')
    expect(svg.startsWith('<svg') || svg.includes('<svg')).toBe(true)
    expect(svg).toContain('</svg>')
  })

  it('un cod bun pune cookie-ul de rol și duce la pagina rolului; fiecare rol la a lui', async () => {
    const store = getTwinStore()
    const exp = Math.floor(NOW.getTime() / 1000) + 600
    const landing: [string, string, string][] = [['client', '-', '/demo/client'], ['artist', 'trupa-nisipul-canta', '/artist/trupa-nisipul-canta'], ['organizator', '-', '/control'], ['echipa', '-', '/echipa']]
    for (const [role, sub, path] of landing) {
      const res = await enter(await signEntryToken(SECRET, { role: role as 'client', sub }, qrEpoch(store), exp))
      expect(res.status).toBe(303)
      expect(new URL(res.headers.get('location') as string).pathname).toBe(path)
      const cookie = res.headers.get('set-cookie') ?? ''
      expect(cookie).toMatch(/httponly/i)
      expect(cookie).toMatch(/secure/i)
      const value = new RegExp(`${ROLE_COOKIE}=([^;]+)`).exec(cookie)?.[1] as string
      expect(await verifyRoleSession(SECRET, value, Math.floor(Date.now() / 1000))).toEqual({ role, sub })
    }
  })

  it('un cod expirat sau stricat nu pune niciun cookie', async () => {
    const store = getTwinStore()
    const old = await signEntryToken(SECRET, { role: 'organizator', sub: '-' }, qrEpoch(store), Math.floor(NOW.getTime() / 1000) - 5)
    for (const token of [old, 'gunoi', `${old}x`]) {
      const res = await enter(token)
      expect(res.status).toBe(403)
      expect(res.headers.get('set-cookie')).toBeNull()
    }
  })

  it('„Coduri noi”: un cod făcut înainte nu mai deschide nimic, unul făcut după da', async () => {
    const store = getTwinStore()
    const exp = Math.floor(NOW.getTime() / 1000) + 600
    const before = await signEntryToken(SECRET, { role: 'client', sub: '-' }, qrEpoch(store), exp)
    const response = await enter(before)
    expect(response.status).toBe(303)
    const cookie = response.headers.get('set-cookie')!.split(';')[0]
    const visit = (path: string) => proxy(new NextRequest('https://scena.test' + path, { headers: { cookie } }))
    rotateQr(store, 'organizator:test', NOW)
    expect((await enter(before)).status).toBe(403)
    expect((await visit('/magazin')).headers.get('x-middleware-next')).toBe('1')
    expect((await visit('/qr')).status).toBe(403)
    expect((await visit('/api/creatie')).status).toBe(401)
    const after = await signEntryToken(SECRET, { role: 'client', sub: '-' }, qrEpoch(store), exp)
    expect((await enter(after)).status).toBe(303)
  })

  it('site nefăcut (fără parolă în producție) dă 503', async () => {
    vi.stubEnv('SCENA_PASSWORD', '')
    expect((await enter('x')).status).toBe(503)
  })
})
