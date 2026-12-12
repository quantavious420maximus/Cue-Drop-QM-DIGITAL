import { describe, expect, it } from 'vitest'
import { attributeCart, carriedAttribution } from '../../src/domain/bucla/attribution'
import { ensureLink, isApprovedStatus, linkOfClip, resolveLink } from '../../src/domain/bucla/links'
import { OPEN_CAP_PER_CLIP_HOUR, OPEN_WINDOW_MS, recordOpen } from '../../src/domain/bucla/track'
import { addProducts, createCart, setGuestEmail } from '../../src/domain/cart'
import { placeOrder } from '../../src/domain/orders'
import { downloadable } from '../../src/domain/jackpot/montage-clips'
import { clipStatus } from '../../src/domain/studio/clips'
import { withdrawConsent } from '../../src/domain/studio/scans'
import { actsOf } from '../../src/domain/logistica/acts'
import { newStore, whoArtist } from '../studio/helpers'
import { listCampaigns } from '../../src/domain/clipuri/campaign'
import { buyThrough, clipOf, codeOf, GA, modelOf, at } from './helpers'

const SESSION = 'a1b2c3d4-e5f6-4789-a012-3456789abcde'
const OTHER = 'ffffffff-e5f6-4789-a012-3456789abcde'

function ready() {
  const s = newStore()
  const model = modelOf(s, 0)
  return { s, model }
}

describe('linkul urmărit: doar pentru un clip aprobat', () => {
  it('aprobarea dă clipului un link propriu, o singură dată, cu cod aleator care nu spune nimic despre nimeni', () => {
    const { s, model } = ready()
    const id = clipOf(s, model, 'Piesa A')
    const link = linkOfClip(s, id)
    expect(link).toMatchObject({ clip_id: id, fan_id: null })
    expect(link!.code).toMatch(/^[a-z2-9]{10}$/)
    expect(link!.code).not.toContain(id)
    const again = ensureLink(s, id, null, at(900))
    expect(again.ok && again.value.code).toBe(link!.code)
    expect(s.buclaLinks.size).toBe(1)
  })

  it('un clip neaprobat nu are link și nu primește unul', () => {
    const { s, model } = ready()
    const id = clipOf(s, model, 'Piesa B', { approve: false })
    expect(linkOfClip(s, id)).toBeNull()
    expect(ensureLink(s, id, null, at(900))).toMatchObject({ ok: false, errors: [{ code: 'NOT_APPROVED' }] })
    expect(s.buclaLinks.size).toBe(0)
  })

  it('linkul unui clip oprit (acord retras) nu mai duce nicăieri', () => {
    const { s, model } = ready()
    const id = clipOf(s, model, 'Piesa C')
    const code = codeOf(s, id)
    expect(resolveLink(s, code)).not.toBeNull()
    const act = actsOf(s)[0].slug
    const w = withdrawConsent(s, whoArtist(s, act), { act }, at(800))
    expect(w.ok).toBe(true)
    // the clip may still read „aprobat” in Studio; the link no longer counts for it
    expect(resolveLink(s, code)).toBeNull()
    expect(recordOpen(s, { code, session: SESSION }, at(900)).kind).toBe('inactive')
    expect(s.buclaOpens.size).toBe(0)
  })

  it('„aprobat” pentru link înseamnă exact ce înseamnă „descărcabil” pentru clip', () => {
    const { s, model } = ready()
    const id = clipOf(s, model, 'Piesa D')
    const clip = s.studioClips.get(id)!
    for (const status of ['ciorna', 'trimis', 'aprobat', 'respins', 'programat', 'oprit'] as const) {
      expect(isApprovedStatus(status)).toBe(downloadable(clipStatus({ ...clip, status }, at(0))))
    }
  })

  it('o scrie veche sau inventată nu se rezolvă', () => {
    const { s, model } = ready()
    clipOf(s, model, 'Piesa E')
    expect(resolveLink(s, 'zzzzzzzzzz')).toBeNull()
    expect(resolveLink(s, '../../etc')).toBeNull()
    expect(resolveLink(s, '')).toBeNull()
  })

  it('linkul unui participant există doar pentru un clip legat de campania lui', () => {
    const { s, model } = ready()
    const campaign = listCampaigns(s)[0]
    const fan = [...s.participants.values()].find((p) => p.campaign_id === campaign.id)!
    const free = clipOf(s, model, 'Piesa F')
    expect(ensureLink(s, free, fan.fan_id, at(900))).toMatchObject({ ok: false, errors: [{ code: 'NOT_IN_CAMPAIGN' }] })
    const tied = clipOf(s, model, 'Piesa G', { campaign: campaign.id })
    const mine = ensureLink(s, tied, fan.fan_id, at(900))
    expect(mine.ok && mine.value.fan_id).toBe(fan.fan_id)
    const stranger = ensureLink(s, tied, 'fan-necunoscut', at(900))
    expect(stranger).toMatchObject({ ok: false, errors: [{ code: 'NOT_IN_CAMPAIGN' }] })
    const again = ensureLink(s, tied, fan.fan_id, at(901))
    expect(again.ok && again.value.code).toBe(mine.ok && mine.value.code)
    expect(linkOfClip(s, tied)?.fan_id).toBeNull() // the clip's own link is a different one
  })
})

describe('deschiderea: o numărare pe sesiune, pe clip, pe oră', () => {
  it('prima deschidere se numără, o repetare în aceeași oră nu, după o oră se numără din nou', () => {
    const { s, model } = ready()
    const code = codeOf(s, clipOf(s, model, 'Piesa H'))
    expect(recordOpen(s, { code, session: SESSION }, at(1000))).toMatchObject({ kind: 'counted' })
    expect(recordOpen(s, { code, session: SESSION }, at(1001))).toMatchObject({ kind: 'repeat' })
    expect(recordOpen(s, { code, session: SESSION }, new Date(at(1000).getTime() + OPEN_WINDOW_MS - 1))).toMatchObject({ kind: 'repeat' })
    expect(s.buclaOpens.size).toBe(1)
    expect(recordOpen(s, { code, session: SESSION }, new Date(at(1000).getTime() + OPEN_WINDOW_MS + 1))).toMatchObject({ kind: 'counted' })
    expect(s.buclaOpens.size).toBe(2)
  })

  it('o altă sesiune se numără; același om pe alt clip se numără', () => {
    const { s, model } = ready()
    const a = codeOf(s, clipOf(s, model, 'Piesa I'))
    const b = codeOf(s, clipOf(s, model, 'Piesa J', { start: 200 }))
    expect(recordOpen(s, { code: a, session: SESSION }, at(1000)).kind).toBe('counted')
    expect(recordOpen(s, { code: a, session: OTHER }, at(1001)).kind).toBe('counted')
    expect(recordOpen(s, { code: b, session: SESSION }, at(1002)).kind).toBe('counted')
    expect(s.buclaOpens.size).toBe(3)
  })

  it('linkul unui clip neaprobat sau necunoscut nu numără nimic și nu scrie nimic', () => {
    const { s, model } = ready()
    const pending = clipOf(s, model, 'Piesa K', { approve: false })
    expect(recordOpen(s, { code: 'abcdefghjk', session: SESSION }, at(1000))).toMatchObject({ kind: 'inactive' })
    expect(recordOpen(s, { code: 'abcdefghjk', session: 'x' }, at(1000))).toMatchObject({ kind: 'inactive' })
    expect(pending).toBeTruthy()
    expect(s.buclaOpens.size).toBe(0)
    expect(s.journal.all().filter((e) => e.type.startsWith('bucla.open')).length).toBe(0)
  })

  it('o sesiune care nu arată a identificator aleator nu se numără', () => {
    const { s, model } = ready()
    const code = codeOf(s, clipOf(s, model, 'Piesa L'))
    for (const session of ['', 'a', '<script>', 'x'.repeat(200)]) expect(recordOpen(s, { code, session }, at(1000)).kind).toBe('inactive')
    expect(s.buclaOpens.size).toBe(0)
  })

  it('un clip nu primește mai mult de o limită de deschideri noi pe oră, oricâte sesiuni ar veni', () => {
    const { s, model } = ready()
    const code = codeOf(s, clipOf(s, model, 'Piesa M'))
    let counted = 0
    for (let i = 0; i < OPEN_CAP_PER_CLIP_HOUR + 20; i++) {
      const session = `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`
      if (recordOpen(s, { code, session }, at(1000 + i)).kind === 'counted') counted++
    }
    expect(counted).toBe(OPEN_CAP_PER_CLIP_HOUR)
    expect(s.buclaOpens.size).toBe(OPEN_CAP_PER_CLIP_HOUR)
  })

  it('deschiderea scrie în jurnal numai când se numără', () => {
    const { s, model } = ready()
    const code = codeOf(s, clipOf(s, model, 'Piesa N'))
    recordOpen(s, { code, session: SESSION }, at(1000))
    recordOpen(s, { code, session: SESSION }, at(1001))
    expect(s.journal.all().filter((e) => e.type === 'bucla.open')).toHaveLength(1)
  })
})

describe('atribuirea: de la link prin coș până la comandă', () => {
  it('primul lucru pus în coș după deschiderea linkului lipește atribuirea pe coș; ea ajunge pe comandă și supraviețuiește plății', () => {
    const { s, model } = ready()
    const id = clipOf(s, model, 'Piesa O')
    const code = codeOf(s, id)
    recordOpen(s, { code, session: SESSION }, at(590))
    const cart = createCart(s, at(600))
    expect(addProducts(s, cart.id, [{ sku: GA, quantity: 1 }], at(600)).ok).toBe(true)
    expect(attributeCart(s, cart.id, code, at(600), SESSION)).toBe(true)
    expect(s.carts.get(cart.id)!.attribution).toEqual({ code, clip_id: id, fan_id: null, at: at(600).toISOString(), session: SESSION })
    expect(setGuestEmail(s, cart.id, 'cumparator@example.test', at(601)).ok).toBe(true)
    // the cart is changed after: the attribution stays
    expect(addProducts(s, cart.id, [{ sku: GA, quantity: 1 }], at(602)).ok).toBe(true)
    expect(s.carts.get(cart.id)!.attribution?.clip_id).toBe(id)
    const before = s.orders.size
    const placed = placeOrder(s, cart.id, at(610))
    if (!placed.ok) throw new Error('order')
    expect(placed.value.order.attribution).toEqual({ code, clip_id: id, fan_id: null, at: at(600).toISOString(), session: SESSION })
    expect(s.orders.get(placed.value.order.order_number)!.attribution?.clip_id).toBe(id)
    // a second payment click returns the same order, with the same attribution
    const again = placeOrder(s, cart.id, at(620))
    expect(again.ok && again.value.order.attribution?.clip_id).toBe(id)
    expect(s.orders.size).toBe(before + 1)
  })

  it('un coș fără link nu are atribuire, iar comanda lui nici atât', () => {
    const { s } = ready()
    const { order } = buyThrough(s, null, 'fara-link@example.test')
    expect(s.orders.get(order)!.attribution).toBeUndefined()
  })

  it('prima atribuire rămâne: un al doilea link deschis nu o mută pe un coș care o are', () => {
    const { s, model } = ready()
    const a = clipOf(s, model, 'Piesa P')
    const b = clipOf(s, model, 'Piesa Q', { start: 300 })
    const cart = createCart(s, at(600))
    addProducts(s, cart.id, [{ sku: GA, quantity: 1 }], at(600))
    recordOpen(s, { code: codeOf(s, a), session: SESSION }, at(590))
    recordOpen(s, { code: codeOf(s, b), session: SESSION }, at(591))
    expect(attributeCart(s, cart.id, codeOf(s, a), at(600), SESSION)).toBe(true)
    expect(attributeCart(s, cart.id, codeOf(s, b), at(601), SESSION)).toBe(false)
    expect(s.carts.get(cart.id)!.attribution?.clip_id).toBe(a)
  })

  it('un cod necunoscut, neaprobat sau lipsă nu lipește nimic', () => {
    const { s, model } = ready()
    const cart = createCart(s, at(600))
    addProducts(s, cart.id, [{ sku: GA, quantity: 1 }], at(600))
    expect(attributeCart(s, cart.id, 'zzzzzzzzzz', at(600), SESSION)).toBe(false)
    expect(attributeCart(s, cart.id, null, at(600), SESSION)).toBe(false)
    expect(attributeCart(s, cart.id, undefined, at(600), SESSION)).toBe(false)
    expect(attributeCart(s, 'nu-exista', codeOf(s, clipOf(s, model, 'Piesa R')), at(600), SESSION)).toBe(false)
    expect(s.carts.get(cart.id)!.attribution).toBeUndefined()
  })

  it('un coș deja plătit nu mai primește atribuire', () => {
    const { s, model } = ready()
    const { cart } = buyThrough(s, null, 'inchis@example.test')
    expect(attributeCart(s, cart, codeOf(s, clipOf(s, model, 'Piesa S')), at(700), SESSION)).toBe(false)
  })

  it('dacă clipul a fost oprit între coș și comandă, comanda nu se numără pentru el', () => {
    const { s, model } = ready()
    const id = clipOf(s, model, 'Piesa T')
    const code = codeOf(s, id)
    recordOpen(s, { code, session: SESSION }, at(590))
    const cart = createCart(s, at(600))
    addProducts(s, cart.id, [{ sku: GA, quantity: 1 }], at(600))
    setGuestEmail(s, cart.id, 'oprit@example.test', at(600))
    attributeCart(s, cart.id, code, at(600), SESSION)
    s.studioClips.set(id, { ...s.studioClips.get(id)!, status: 'oprit', stopped_reason: 'acord retras' })
    expect(carriedAttribution(s, s.carts.get(cart.id)!)).toBeUndefined()
    const placed = placeOrder(s, cart.id, at(610))
    expect(placed.ok && placed.value.order.attribution).toBeUndefined()
  })

  it('un cod pus în coș după ce clipul a fost oprit nu atribuie', () => {
    const { s, model } = ready()
    const id = clipOf(s, model, 'Piesa U')
    const code = codeOf(s, id)
    s.studioClips.set(id, { ...s.studioClips.get(id)!, status: 'oprit', stopped_reason: 'acord retras' })
    const cart = createCart(s, at(600))
    addProducts(s, cart.id, [{ sku: GA, quantity: 1 }], at(600))
    expect(attributeCart(s, cart.id, code, at(600), SESSION)).toBe(false)
    expect(recordOpen(s, { code, session: SESSION }, at(601)).kind).toBe('inactive')
  })

  it('fără o deschidere numărată în aceeași sesiune, un cod cunoscut nu atribuie: nici fără sesiune, nici cu sesiunea altcuiva', () => {
    const { s, model } = ready()
    const code = codeOf(s, clipOf(s, model, 'Piesa V'))
    const cart = createCart(s, at(600))
    addProducts(s, cart.id, [{ sku: GA, quantity: 1 }], at(600))
    expect(attributeCart(s, cart.id, code, at(600), SESSION)).toBe(false)
    expect(attributeCart(s, cart.id, code, at(600), null)).toBe(false)
    recordOpen(s, { code, session: OTHER }, at(590))
    expect(attributeCart(s, cart.id, code, at(600), SESSION)).toBe(false)
    expect(attributeCart(s, cart.id, code, at(600), 'nu e o sesiune')).toBe(false)
    expect(s.carts.get(cart.id)!.attribution).toBeUndefined()
    // a repeat inside the hour was not written, but the first open of the session still stands behind the cart
    recordOpen(s, { code, session: SESSION }, at(591))
    recordOpen(s, { code, session: SESSION }, at(592))
    expect(attributeCart(s, cart.id, code, at(600), SESSION)).toBe(true)
  })
})
