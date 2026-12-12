import { beforeEach, describe, expect, it, vi } from 'vitest'

const jar = vi.hoisted(() => ({ cookies: new Map<string, string>() }))
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: (n: string) => (jar.cookies.has(n) ? { name: n, value: jar.cookies.get(n) } : undefined), set: () => undefined, delete: () => undefined }),
  headers: async () => new Headers(),
}))
vi.mock('next/cache', () => ({ revalidatePath: () => undefined }))
vi.mock('next/navigation', () => ({ redirect: () => undefined }))
vi.mock('next/server', () => ({ after: () => undefined }))

import { handoffAction } from '../../src/app/(magazin)/actions'
import { buyDemoTicket } from '../../src/domain/acces/demo-client'
import { issuerKeysFromEnv, verifyHandoff } from '../../src/domain/acces/handoff'
import { clientSub, signRoleSession } from '../../src/domain/acces/token'
import { standInCustomerRef } from '../../src/domain/platform/customer-ref'
import { signSession } from '../../src/lib/gate'
import { DICT } from '../../src/lib/i18n'
import { getTwinStore } from '../../src/twin/context'

const SECRET = 'secret-de-test-cu-peste-16-caractere'
const ISSUER_KEY = 'cheie-de-emitent-pentru-teste-0123456789abcdef'
const exp = Math.floor(Date.now() / 1000) + 3600
const form = new FormData()

beforeEach(() => {
  jar.cookies.clear()
  vi.stubEnv('SCENA_PERSIST', '0')
  vi.stubEnv('SCENA_PASSWORD', 'parola')
  vi.stubEnv('SCENA_SESSION_SECRET', SECRET)
  vi.stubEnv('SCENA_ISSUER_KEYS', JSON.stringify({ 'demo-platform': ISSUER_KEY }))
})

function buy() {
  const r = buyDemoTicket(getTwinStore(), new Date())
  if (!r.ok) throw new Error('no ticket')
  return { email: r.value.buyer.email, order: r.value.order_number, barcode: r.value.barcode }
}

describe('stand-in: semnează trecerea pentru cumpărătorul unei comenzi', () => {
  it('proprietarul primește un jeton bun pentru customer_ref al cumpărătorului, cu pagina biletului ca țintă', async () => {
    jar.cookies.set('scena_acces', await signSession(SECRET, exp))
    const b = buy()
    const out = await handoffAction(b.order, null, form)
    expect(out).toMatchObject({ next: `/bilet/${b.barcode}` })
    const token = (out as { token: string }).token
    const v = await verifyHandoff(issuerKeysFromEnv(process.env), token, Math.floor(Date.now() / 1000))
    expect(v).toMatchObject({ ok: true, claim: { iss: 'demo-platform', aud: 'scena', sub: standInCustomerRef(b.email) } })
    expect(token).not.toContain(b.email)
  })

  it('clientul cumpărătorului primește; clientul altui cumpărător și cel fără sesiune nu primesc nimic', async () => {
    const mine = buy()
    const theirs = buy()
    jar.cookies.set('scena_rol', await signRoleSession(SECRET, { role: 'client', sub: clientSub(mine.email) }, exp))
    expect(await handoffAction(mine.order, null, form)).toHaveProperty('token')
    expect(await handoffAction(theirs.order, null, form)).toEqual({ error: DICT.ro['hand.err.notYours'] })
    jar.cookies.clear()
    expect(await handoffAction(mine.order, null, form)).toEqual({ error: DICT.ro['hand.err.notYours'] })
    // an organiser session is not the buyer either
    jar.cookies.set('scena_rol', await signRoleSession(SECRET, { role: 'organizator', sub: '-' }, exp))
    expect(await handoffAction(mine.order, null, form)).toEqual({ error: DICT.ro['hand.err.notYours'] })
  })

  it('o comandă care nu există sau fără cheie de emitent: spune de ce și nu semnează nimic', async () => {
    jar.cookies.set('scena_acces', await signSession(SECRET, exp))
    expect(await handoffAction('SCN-NU-EXISTA', null, form)).toEqual({ error: DICT.ro['hand.err.notFound'] })
    vi.stubEnv('SCENA_ISSUER_KEYS', '')
    expect(await handoffAction(buy().order, null, form)).toEqual({ error: DICT.ro['hand.err.unconfigured'] })
  })
})
