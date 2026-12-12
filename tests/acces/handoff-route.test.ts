import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const jar = vi.hoisted(() => ({ lang: 'ro' as string }))
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: (n: string) => (n === 'scena_lang' ? { name: n, value: jar.lang } : undefined) }),
  headers: async () => new Headers(),
}))

import { GET, POST } from '../../src/app/intra/platforma/route'
import { buyDemoTicket } from '../../src/domain/acces/demo-client'
import { handoffClaim, HANDOFF_FIELD, HANDOFF_NEXT_FIELD, signHandoff } from '../../src/domain/acces/handoff'
import { clientSub, ROLE_COOKIE, verifyRoleSession } from '../../src/domain/acces/token'
import { standInCustomerRef } from '../../src/domain/platform/customer-ref'
import { DICT } from '../../src/lib/i18n'
import { getTwinStore } from '../../src/twin/context'

const SESSION_SECRET = 'un-secret-lung-de-cel-putin-16'
const ISSUER_KEY = 'cheie-de-emitent-pentru-teste-0123456789abcdef'
const SITE = 'https://scena.test'

const nowSeconds = () => Math.floor(Date.now() / 1000)
let counter = 0
const jti = () => `jti${String(++counter).padStart(20, '0')}`

beforeEach(() => {
  jar.lang = 'ro'
  vi.stubEnv('NODE_ENV', 'production')
  vi.stubEnv('SCENA_PERSIST', '0') // memory only: the file store of the dev server is never opened
  vi.stubEnv('SCENA_PASSWORD', 'parola-de-proba')
  vi.stubEnv('SCENA_SESSION_SECRET', SESSION_SECRET)
  vi.stubEnv('SCENA_ISSUER_KEYS', JSON.stringify({ 'demo-platform': ISSUER_KEY }))
})
afterEach(() => vi.unstubAllEnvs())

/** A buyer of the stand-in who really has an order in the store the route reads. */
function buyer(): { email: string; barcode: string; ref: string } {
  const r = buyDemoTicket(getTwinStore(), new Date())
  if (!r.ok) throw new Error('the demo ticket could not be bought')
  return { email: r.value.buyer.email, barcode: r.value.barcode, ref: standInCustomerRef(r.value.buyer.email) }
}

const token = async (ref: string, over: { id?: string; at?: number; key?: string } = {}) => signHandoff(over.key ?? ISSUER_KEY, handoffClaim('demo-platform', ref, over.id ?? jti(), over.at ?? nowSeconds()))

const post = (fields: Record<string, string>, headers: Record<string, string> = {}) =>
  POST(new Request(`${SITE}/intra/platforma`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', ...headers }, body: new URLSearchParams(fields).toString() }))

const cookieValue = (res: Response) => new RegExp(`${ROLE_COOKIE}=([^;]+)`).exec(res.headers.get('set-cookie') ?? '')?.[1]

describe('POST /intra/platforma', () => {
  it('un jeton bun, folosit pentru prima oară, face sesiunea de client a cumpărătorului și duce la pagina cerută', async () => {
    const b = buyer()
    const res = await post({ [HANDOFF_FIELD]: await token(b.ref), [HANDOFF_NEXT_FIELD]: `/bilet/${b.barcode}` })
    expect(res.status).toBe(303)
    expect(new URL(res.headers.get('location') as string).pathname).toBe(`/bilet/${b.barcode}`)
    const set = res.headers.get('set-cookie') ?? ''
    expect(set).toMatch(/httponly/i)
    expect(set).toMatch(/secure/i)
    expect(set).toMatch(/samesite=lax/i)
    expect(await verifyRoleSession(SESSION_SECRET, cookieValue(res), nowSeconds())).toEqual({ role: 'client', sub: clientSub(b.email) })
    expect(res.headers.get('cache-control')).toBe('no-store')
  })

  it('fără pagină cerută, clientul ajunge la pagina lui', async () => {
    const res = await post({ [HANDOFF_FIELD]: await token(buyer().ref) })
    expect(res.status).toBe(303)
    expect(new URL(res.headers.get('location') as string).pathname).toBe('/demo/client')
  })

  it('redirecționare deschisă imposibilă: orice țintă din afara site-ului sau a ce are voie clientul duce la pagina clientului', async () => {
    const targets = ['https://evil.test/', '//evil.test/x', '/\\evil.test', 'javascript:alert(1)', 'data:text/html,x', 'http://scena.test.evil.test/', '/consola/integrare', '/control', '/regie', '/../consola', '/bilet/../consola', '\u0000/x', ' /bilet/x', 'bilet/x', '/parola', '']
    for (const next of targets) {
      const res = await post({ [HANDOFF_FIELD]: await token(buyer().ref), [HANDOFF_NEXT_FIELD]: next })
      expect(res.status, next).toBe(303)
      const to = new URL(res.headers.get('location') as string, SITE)
      expect(to.origin, next).toBe(SITE)
      expect(to.pathname, next).toBe('/demo/client')
    }
  })

  it('un jeton folosit a doua oară este refuzat, fără cookie, în română și în engleză', async () => {
    const b = buyer()
    const t = await token(b.ref)
    expect((await post({ [HANDOFF_FIELD]: t })).status).toBe(303)
    const again = await post({ [HANDOFF_FIELD]: t })
    expect(again.status).toBe(403)
    expect(again.headers.get('set-cookie')).toBeNull()
    const ro = await again.text()
    expect(ro).toContain(DICT.ro['hand.refuse.used.title'])
    expect(ro).toContain('lang="ro"')
    jar.lang = 'en'
    const en = await (await post({ [HANDOFF_FIELD]: t })).text()
    expect(en).toContain(DICT.en['hand.refuse.used.title'])
    expect(en).toContain('lang="en"')
    expect(en).not.toContain(DICT.ro['hand.refuse.used.title'])
  })

  it('semnătură greșită, cheie străină, expirat, cu o altă audiență: refuzat, fără cookie, fără să se consume nimic', async () => {
    const b = buyer()
    const good = await token(b.ref)
    const [iss, body, sig] = good.split('.')
    const cases = [`${iss}.${body}.${sig.slice(0, -1)}${sig.endsWith('A') ? 'B' : 'A'}`, await token(b.ref, { key: 'o-alta-cheie-de-emitent-pentru-teste-0123456789' }), await token(b.ref, { at: nowSeconds() - 120 }), 'gunoi', '']
    for (const t of cases) {
      const res = await post({ [HANDOFF_FIELD]: t })
      expect(res.status).toBe(403)
      expect(res.headers.get('set-cookie')).toBeNull()
    }
    expect(await (await post({ [HANDOFF_FIELD]: cases[2] })).text()).toContain(DICT.ro['hand.refuse.expired.title'])
    // the good token was not spent by the refusals around it
    expect((await post({ [HANDOFF_FIELD]: good })).status).toBe(303)
  })

  it('un customer_ref pe care Scena nu-l cunoaște este refuzat, iar jetonul nu se consumă', async () => {
    const later = standInCustomerRef(`nou-${Date.now()}@example.test`)
    const id = jti()
    const t = await token(later, { id })
    const res = await post({ [HANDOFF_FIELD]: t })
    expect(res.status).toBe(403)
    expect(res.headers.get('set-cookie')).toBeNull()
    expect(await res.text()).toContain(DICT.ro['hand.refuse.unknown.title'])
    expect(getTwinStore().handoffSeen.has(`demo-platform:${id}`)).toBe(false)
  })

  it('un customer_ref schimbat în jeton nu deschide sesiunea altcuiva', async () => {
    const victim = buyer()
    const mine = buyer()
    const t = await token(mine.ref)
    const [iss, body, sig] = t.split('.')
    const swapped = Buffer.from(body, 'base64url').toString('utf8').replace(mine.ref, victim.ref)
    const res = await post({ [HANDOFF_FIELD]: `${iss}.${Buffer.from(swapped).toString('base64url')}.${sig}` })
    expect(res.status).toBe(403)
    expect(res.headers.get('set-cookie')).toBeNull()
  })

  it('fără cheie de emitent ruta refuză (503): niciun mod fără semnătură, nici cu un jeton făcut cu orice cheie', async () => {
    const b = buyer()
    const t = await token(b.ref)
    for (const keys of ['', '{}', 'nu e json', JSON.stringify({ 'demo-platform': 'scurta' })]) {
      vi.stubEnv('SCENA_ISSUER_KEYS', keys)
      const res = await post({ [HANDOFF_FIELD]: t })
      expect(res.status, keys).toBe(503)
      expect(res.headers.get('set-cookie')).toBeNull()
      expect(await res.text()).toContain(DICT.ro['hand.refuse.unconfigured.title'])
    }
  })

  it('fără secretul sesiunilor (producție fără parolă) ruta refuză (503)', async () => {
    vi.stubEnv('SCENA_SESSION_SECRET', '')
    const res = await post({ [HANDOFF_FIELD]: await token(buyer().ref) })
    expect(res.status).toBe(503)
    expect(res.headers.get('set-cookie')).toBeNull()
  })

  it('cheia emitentului nu apare în niciun răspuns și nu se scrie în jurnal', async () => {
    const log = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const b = buyer()
    const t = await token(b.ref)
    const answers = [await post({ [HANDOFF_FIELD]: t }), await post({ [HANDOFF_FIELD]: t }), await post({ [HANDOFF_FIELD]: 'gunoi' }), await GET()]
    for (const r of answers) {
      const text = await r.clone().text()
      for (const secret of [ISSUER_KEY, SESSION_SECRET]) {
        expect(text).not.toContain(secret)
        expect(JSON.stringify([...r.headers])).not.toContain(secret)
      }
    }
    const logged = JSON.stringify(log.mock.calls)
    for (const secret of [ISSUER_KEY, SESSION_SECRET, t, b.ref, b.email]) expect(logged).not.toContain(secret)
    expect(log).toHaveBeenCalled()
    log.mockRestore()
  })

  it('GET nu ia jetonul din adresă: răspunde 405 și nu pune cookie', async () => {
    const res = await GET()
    expect(res.status).toBe(405)
    expect(res.headers.get('allow')).toBe('POST')
    expect(res.headers.get('set-cookie')).toBeNull()
  })

  it('numai un formular obișnuit și numai mic: alt tip de conținut sau un corp mare este refuzat', async () => {
    const t = await token(buyer().ref)
    const json = await POST(new Request(`${SITE}/intra/platforma`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ [HANDOFF_FIELD]: t }) }))
    expect(json.status).toBe(403)
    const big = await post({ [HANDOFF_FIELD]: t, umplutura: 'x'.repeat(5000) })
    expect(big.status).toBe(403)
    expect(big.headers.get('set-cookie')).toBeNull()
  })
})
