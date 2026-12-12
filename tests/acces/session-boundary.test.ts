import { randomUUID } from 'node:crypto'
import { expect, it } from 'vitest'
import { accessFromHeaders } from '../../src/lib/access'
import { decideGate, GATE_COOKIE, safeNext, signSession, verifySession } from '../../src/lib/gate'
import { ROLE_COOKIE, signRoleSession } from '../../src/domain/acces/token'

const secret = randomUUID()
const env = { NODE_ENV: 'production', SCENA_PASSWORD: randomUUID(), SCENA_SESSION_SECRET: secret }
const now = new Date(100_000)

it('a malformed owner cookie leaves the signed role usable', async () => {
  const claim = { role: 'marketing', sub: '-' } as const
  const role = await signRoleSession(secret, claim, 101)
  expect(await accessFromHeaders(`${GATE_COOKIE}=%ZZ; ${ROLE_COOKIE}=${role}`, env, now)).toEqual({ kind: 'role', claim })
  expect(await accessFromHeaders(`${ROLE_COOKIE}=%`, env, now)).toBeNull()
})

it('only the exact signed representation identifies the owner session', async () => {
  const cookie = await signSession(secret, 101)
  expect(await verifySession(secret, '0' + cookie, 100)).toBe(false)
})

it('proxy and server both fall back to marketing exactly at owner expiry', async () => {
  const cookie = await signSession(secret, 100)
  const roleCookie = await signRoleSession(secret, { role: 'marketing', sub: '-' }, 101)
  const input = { cookie, roleCookie, env, now }
  expect(await decideGate({ ...input, pathname: '/consola/studio/fani' })).toEqual({ action: 'allow' })
  expect(await decideGate({ ...input, pathname: '/qr' })).toEqual({ action: 'forbidden' })
  expect(await accessFromHeaders(`${GATE_COOKIE}=${cookie}; ${ROLE_COOKIE}=${roleCookie}`, env, now)).toMatchObject({ kind: 'role', claim: { role: 'marketing' } })
})

it('rejects indirect login loops and keeps legitimate query strings', () => {
  for (const path of ['/x/../parola', '/%70arola/intra', '/%2Fexample.test', '/%5Cexample.test', '/%ZZ']) expect(safeNext(path)).toBe('/')
  expect(safeNext('/control?zona=A%20B')).toBe('/control?zona=A%20B')
})
