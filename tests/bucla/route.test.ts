import { describe, expect, it } from 'vitest'
import { ATTR_COOKIE, cookieOf, handleTrackedOpen, readAttribution, BUCLA_SESSION_COOKIE, signAttribution, verifyAttribution, type OpenDeps } from '../../src/lib/bucla-route'
import { addToCart, chooseInstallments, orderView, payAndPlace, readyForPayment, setEmail } from '../../src/lib/shop'
import { newStore } from '../studio/helpers'
import { clipOf, codeOf, GA, modelOf, at } from './helpers'

function world() {
  const s = newStore()
  const model = modelOf(s, 0)
  const id = clipOf(s, model, 'Piesa din rută')
  const pending = clipOf(s, model, 'Încă neaprobată', { approve: false, start: 200 })
  let seq = 0
  let lang: 'ro' | 'en' = 'ro'
  const deps = (when: Date): OpenDeps => ({ now: () => when, withStore: (job) => Promise.resolve(job(s)), lang: () => Promise.resolve(lang), secure: false, secret: SECRET, newSession: () => `00000000-0000-4000-8000-${String(++seq).padStart(12, '0')}` })
  return { s, id, pending, code: codeOf(s, id), deps, setLang: (l: 'ro' | 'en') => (lang = l) }
}
const SES = 'a1b2c3d4-e5f6-4789-a012-3456789abcde'
const SECRET = 'cheie-de-test-cu-cel-putin-16-caractere'
const jarOf = (res: Response): string => res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ')
const req = (cookie = '') => new Request('http://localhost/c/x', { headers: cookie ? { cookie } : {} })

describe('ruta /c/<cod>', () => {
  it('un link aprobat numără deschiderea, pune două cookie-uri ale noastre și trimite în magazin, fără nimic în adresă', async () => {
    const { s, code, deps } = world()
    const res = await handleTrackedOpen(req(), code, deps(at(1000)))
    expect(res.status).toBe(303)
    expect(res.headers.get('location')).toBe('/magazin')
    const jar = jarOf(res)
    expect(cookieOf(jar, BUCLA_SESSION_COOKIE)).toMatch(/^[0-9a-f-]{36}$/)
    expect(await verifyAttribution(SECRET, cookieOf(jar, ATTR_COOKIE), cookieOf(jar, BUCLA_SESSION_COOKIE))).toBe(code)
    const raw = res.headers.getSetCookie().join('\n')
    expect(raw).toContain('HttpOnly')
    expect(raw).toContain('SameSite=Lax')
    expect(s.buclaOpens.size).toBe(1)
    // nothing about the visitor is kept: only the random session id and the time
    expect(Object.keys([...s.buclaOpens.values()][0]).sort()).toEqual(['at', 'clip_id', 'code', 'fan_id', 'id', 'session'])
  })

  it('a doua vizită a aceluiași browser în aceeași oră nu se numără, dar duce tot în magazin cu atribuirea; după o oră se numără din nou', async () => {
    const { s, code, deps } = world()
    const first = await handleTrackedOpen(req(), code, deps(at(1000)))
    const jar = jarOf(first)
    const again = await handleTrackedOpen(req(jar), code, deps(at(1100)))
    expect(again.status).toBe(303)
    expect(await verifyAttribution(SECRET, cookieOf(jarOf(again), ATTR_COOKIE), cookieOf(jar, BUCLA_SESSION_COOKIE))).toBe(code)
    expect(cookieOf(jarOf(again), BUCLA_SESSION_COOKIE)).toBe(cookieOf(jar, BUCLA_SESSION_COOKIE))
    expect(s.buclaOpens.size).toBe(1)
    await handleTrackedOpen(req(jar), code, deps(at(1000 + 3700)))
    expect(s.buclaOpens.size).toBe(2)
  })

  it('un browser nou (fără cookie) e o sesiune nouă și se numără', async () => {
    const { s, code, deps } = world()
    await handleTrackedOpen(req(), code, deps(at(1000)))
    await handleTrackedOpen(req(), code, deps(at(1001)))
    expect(s.buclaOpens.size).toBe(2)
  })

  it('linkul unui clip neaprobat sau necunoscut arată o pagină simplă, fără cookie-uri, fără număr, în limba cererii', async () => {
    const { s, id, pending, deps, setLang } = world()
    expect(pending).toBeTruthy()
    for (const code of ['abcdefghjk', 'x', '../..']) {
      const res = await handleTrackedOpen(req(), code, deps(at(1000)))
      expect(res.status).toBe(404)
      expect(res.headers.getSetCookie()).toEqual([])
      expect(res.headers.get('content-type')).toContain('text/html')
      expect(await res.text()).toContain('Clipul nu mai e disponibil')
    }
    setLang('en')
    const en = await handleTrackedOpen(req(), 'abcdefghjk', deps(at(1000)))
    const html = await en.text()
    expect(html).toContain('The clip is no longer available')
    expect(html).toContain('lang="en"')
    expect(s.buclaOpens.size).toBe(0)
    expect(id).toBeTruthy()
  })

  it('un clip a cărui link a fost aprobat, apoi oprit, nu mai duce în magazin și nu mai numără', async () => {
    const { s, id, code, deps } = world()
    s.studioClips.set(id, { ...s.studioClips.get(id)!, status: 'oprit', stopped_reason: 'oprit' })
    const res = await handleTrackedOpen(req(), code, deps(at(1000)))
    expect(res.status).toBe(404)
    expect(s.buclaOpens.size).toBe(0)
  })
})

describe('de la link la comandă, prin funcțiile magazinului', () => {
  it('cookie-ul de atribuire ajunge pe coș la primul lucru pus în el, trece prin plata simulată și comanda spune prin ce clip a venit', async () => {
    const { s, id, code, deps } = world()
    const jar = jarOf(await handleTrackedOpen(req(), code, deps(at(1000))))
    const jarMap = { get: (n: string) => (cookieOf(jar, n) ? { value: cookieOf(jar, n) as string } : undefined) }
    const added = addToCart(s, null, GA, 1, at(1100), undefined, await readAttribution(SECRET, jarMap))
    if (!added.ok) throw new Error('cart')
    expect(s.carts.get(added.value.cart_id)!.attribution?.clip_id).toBe(id)
    expect(setEmail(s, added.value.cart_id, 'jurat@example.test', at(1101)).ok).toBe(true)
    expect(chooseInstallments(s, added.value.cart_id, null, at(1102)).ok).toBe(true)
    expect(readyForPayment(s, added.value.cart_id, at(1103)).ok).toBe(true)
    const paid = payAndPlace(s, added.value.cart_id, at(1104))
    if (!paid.ok) throw new Error('pay')
    const view = orderView(s, paid.value.order_number, at(1200))!
    expect(view.order.attribution).toMatchObject({ clip_id: id, code })
    expect(view.via_clip).toEqual({ song: 'Piesa din rută', artist: expect.any(String) })
    // the same buyer's other cart, bought without the cookie, is not attributed
    const plain = addToCart(s, null, GA, 1, at(1300))
    if (!plain.ok) throw new Error('cart')
    expect(s.carts.get(plain.value.cart_id)!.attribution).toBeUndefined()
  })

  it('un cookie cu un cod care nu mai numără nu lipește nimic pe coș', () => {
    const { s, id, code } = world()
    s.studioClips.set(id, { ...s.studioClips.get(id)!, status: 'oprit', stopped_reason: 'oprit' })
    const added = addToCart(s, null, GA, 1, at(1100), undefined, { code, session: SES })
    if (!added.ok) throw new Error('cart')
    expect(s.carts.get(added.value.cart_id)!.attribution).toBeUndefined()
  })

  it('un cod făcut de mână, semnat cu altă cheie, tăiat sau luat din altă sesiune nu trece; fără cheie nu se pune niciun cookie de atribuire', async () => {
    const { s, code, deps } = world()
    const jar = jarOf(await handleTrackedOpen(req(), code, deps(at(1000))))
    const good = cookieOf(jar, ATTR_COOKIE) as string
    const session = cookieOf(jar, BUCLA_SESSION_COOKIE) as string
    expect(await verifyAttribution(SECRET, good, session)).toBe(code)
    expect(await verifyAttribution(SECRET, code, session)).toBeNull() // the bare code, as it used to be kept
    expect(await verifyAttribution(SECRET, `${code}.${'A'.repeat(43)}`, session)).toBeNull()
    expect(await verifyAttribution(SECRET, await signAttribution('alta-cheie-alta-cheie-alta', code, session), session)).toBeNull()
    expect(await verifyAttribution(SECRET, good, 'ffffffff-e5f6-4789-a012-3456789abcde')).toBeNull() // another browser's session
    expect(await verifyAttribution(SECRET, good, undefined)).toBeNull()
    expect(await verifyAttribution(null, good, session)).toBeNull()
    // a made-up but well-signed cookie for a session that never opened the link: the store refuses it
    const forged = await signAttribution(SECRET, code, SES)
    const added = addToCart(s, null, GA, 1, at(1100), undefined, await readAttribution(SECRET, { get: (n) => (n === BUCLA_SESSION_COOKIE ? { value: SES } : n === ATTR_COOKIE ? { value: forged } : undefined) }))
    if (!added.ok) throw new Error('cart')
    expect(s.carts.get(added.value.cart_id)!.attribution).toBeUndefined()
    const noKey = await handleTrackedOpen(req(), code, { ...deps(at(1200)), secret: null })
    expect(noKey.status).toBe(303)
    expect(noKey.headers.getSetCookie().some((c) => c.startsWith(ATTR_COOKIE))).toBe(false)
  })
})
