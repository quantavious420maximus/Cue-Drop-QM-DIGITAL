'use server'

import { after } from 'next/server'
import { advance, queueThanks } from '../../lib/artist-demo'
import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { withStore, readStore } from '../../twin/request'
import { allows } from '../../domain/acces/access'
import { buyerOf, clientSub } from '../../domain/acces/token'
import { recordPick, saveCartPick } from '../../domain/mesaj-artist/rules'
import { cartPickOf } from '../../domain/mesaj-artist/state'
import { mesajDeps } from '../../lib/mesaj-artist-runtime'
import { buyerClipOp } from '../../lib/mesaj-artist-server'
import type { Key } from '../../lib/i18n'
import { DEMO_ISSUER, handoffClaim, issuerKeysFromEnv, signHandoff } from '../../domain/acces/handoff'
import { ticketing } from '../../domain/platform'
import { standInCustomerRef } from '../../domain/platform/customer-ref'
import { currentAccess } from '../../lib/session'
import { buyerContext } from '../../lib/antifrauda'
import { readAttribution } from '../../lib/bucla-route'
import { roleSecret } from '../../lib/gate'
import { translate } from '../../lib/i18n'
import { getLang } from '../../lib/i18n/server'
import {
  addToCart,
  applyCouponCode,
  CART_COOKIE,
  chooseInstallments,
  mapErrors,
  openCart,
  payAndPlace,
  readyForPayment,
  recordMarketingConsent,
  removeLine,
  setEmail,
  setQuantity,
} from '../../lib/shop'

/** `errors` maps a field (`email`, `coupon`, `installments`, `line:<uid>`, `product:<sku>`, `cart`) to its message, in the language of the request. */
export type ShopState = { errors: Record<string, string> } | null

const WEEK = 60 * 60 * 24 * 7

async function cartCookie(): Promise<string | undefined> {
  return (await cookies()).get(CART_COOKIE)?.value
}

const refresh = () => revalidatePath('/', 'layout')

export async function addToCartAction(sku: string, _prev: ShopState, _form: FormData): Promise<ShopState> {
  const lang = await getLang()
  return withStore(async (store) => {
    const jar = await cookies()
    const r = addToCart(store, await cartCookie(), sku, 1, new Date(), buyerContext(jar), await readAttribution(roleSecret(process.env), jar))
    if (!r.ok) return { errors: mapErrors(r.errors, { sku }, lang) }
    ;(await cookies()).set(CART_COOKIE, r.value.cart_id, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: WEEK })
    refresh()
    return { errors: {} }
  })
}

export async function setQuantityAction(uid: string, quantity: number, _prev: ShopState, _form: FormData): Promise<ShopState> {
  const lang = await getLang()
  return withStore(async (store) => {
    const id = await cartCookie()
    if (!id) return { errors: { cart: translate(lang, 'cf.err.noCart') } }
    const r = quantity < 1 ? removeLine(store, id, uid, new Date()) : setQuantity(store, id, uid, quantity, new Date())
    if (!r.ok) return { errors: mapErrors(r.errors, { uid }, lang) }
    refresh()
    return { errors: {} }
  })
}

export async function removeLineAction(uid: string, _prev: ShopState, _form: FormData): Promise<ShopState> {
  const lang = await getLang()
  return withStore(async (store) => {
    const id = await cartCookie()
    if (!id) return { errors: { cart: translate(lang, 'cf.err.noCart') } }
    const r = removeLine(store, id, uid, new Date())
    if (!r.ok) return { errors: mapErrors(r.errors, { uid }, lang) }
    refresh()
    return { errors: {} }
  })
}

export async function applyCouponAction(_prev: ShopState, form: FormData): Promise<ShopState> {
  const lang = await getLang()
  return withStore(async (store) => {
    const id = await cartCookie()
    if (!id) return { errors: { cart: translate(lang, 'cf.err.noCart') } }
    const code = String(form.get('code') ?? '').trim()
    if (code === '') return { errors: { coupon: translate(lang, 'cf.err.noCode') } }
    const r = applyCouponCode(store, id, code, new Date())
    if (!r.ok) return { errors: mapErrors(r.errors, {}, lang) }
    refresh()
    return { errors: {} }
  })
}

/**
 * „Continuă spre plată”: saves the e-mail, the first name and the favourite artist (both required, the artist as on the demo purchase), the instalment
 * choice and the consent, checks the cart, then goes to the payment page.
 */
export async function checkoutAction(_prev: ShopState, form: FormData): Promise<ShopState> {
  const lang = await getLang()
  return withStore(async (store) => {
    const now = new Date()
    const id = await cartCookie()
    if (!id || !openCart(store, id)) return { errors: { cart: translate(lang, 'cf.err.emptyCart') } }

    const errors: Record<string, string> = {}
    const email = setEmail(store, id, String(form.get('email') ?? ''), now)
    if (!email.ok) Object.assign(errors, mapErrors(email.errors, {}, lang))
    const count = Number(form.get('installments') ?? 1)
    const rates = chooseInstallments(store, id, Number.isInteger(count) && count >= 2 ? count : null, now)
    if (!rates.ok) Object.assign(errors, mapErrors(rates.errors, {}, lang))
    const pick = saveCartPick(store, id, { artist: form.get('artist'), first_name: form.get('first_name') }, now)
    if (!pick.ok) for (const e of pick.errors) errors[e.code === 'NAME_REQUIRED' ? 'first_name' : 'artist'] = translate(lang, `ma.err.${e.code}` as Key)
    if (Object.keys(errors).length > 0) return { errors }

    recordMarketingConsent(store, id, form.get('marketing') === 'on', now)
    const ready = readyForPayment(store, id, now)
    if (!ready.ok) return { errors: mapErrors(ready.errors, {}, lang) }
    refresh()
    redirect('/plata-simulata')
  })
}

/**
 * The simulated payment: nothing is charged. The checkout's first name and favourite artist become the pick of the order's first ticket (one message per
 * purchase), and the buyer's clip is asked for right after, as on the demo purchase: a clip made ahead on the pitch remote for this first name is handed
 * to the ticket when the rule of `premadeFor` holds, otherwise a new one is generated when the artist is approved. A refusal never undoes the purchase.
 */
export async function payAction(_prev: ShopState, form: FormData): Promise<ShopState> {
  const lang = await getLang()
  const paid = await withStore(async (store): Promise<ShopState | { order: string; barcode: string | null; email: string; thanks: string | null }> => {
    const now = new Date()
    const id = await cartCookie()
    // a second click on „Plătește” finds the cart already turned into an order
    const placed = id ? store.carts.get(id)?.order_number : null
    if (placed) redirect(`/comanda/${encodeURIComponent(placed)}`)
    const ready = readyForPayment(store, id, now)
    if (!ready.ok) return { errors: mapErrors(ready.errors, {}, lang) }
    const r = payAndPlace(store, id, now, buyerContext(await cookies(), String(form.get('verification_code') ?? '')))
    if (!r.ok) {
      refresh() // the page shows the simulated code and the queue notice from the store
      return { errors: mapErrors(r.errors, {}, lang) }
    }
    const order = r.value.order_number
    const email = store.orders.get(order)?.email ?? ''
    const answers = id ? cartPickOf(store, id) : null
    const barcode = ticketing(store).ticketsOfOrder(order)[0]?.barcode ?? null
    const picked = answers && barcode ? recordPick(store, { barcode, artist: answers.artist, lang, first_name: answers.first_name }, now) : null
    refresh()
    const thanks = picked?.ok && barcode ? queueThanks(store, barcode, now.getTime()) : null
    return { order, barcode: picked?.ok ? barcode : null, email, thanks }
  })
  if (!paid || 'errors' in paid) return paid
  if (paid.thanks) {
    const id=paid.thanks
    after(()=>advance(id))
  } else if (paid.barcode) {
    try {
      // asked as the buyer of this very ticket (the owner and the organiser as themselves); a missing approval, key or cap is an answer, not an error of the purchase
      const access = await currentAccess()
      await buyerClipOp(allows(access, 'organizator') ? access : { kind: 'role', claim: { role: 'client', sub: clientSub(paid.email) } }, mesajDeps(), paid.barcode)
    } catch {
      // the purchase stands whatever happened to the message
    }
  }
  redirect(`/comanda/${encodeURIComponent(paid.order)}`)
}

/** What the stand-in's „Intră în Scena” press gives back: the signed token and the page to open, for the form that the page then posts to `/intra/platforma`; or why not. */
export type HandoffState = { error: string } | { token: string; next: string } | null

/**
 * The stand-in shop plays the platform the customer is signed in to: it signs a hand-off (issuer `demo-platform`, its own key from `SCENA_ISSUER_KEYS`) for the
 * buyer of an order. Only the owner, or the client session of that very buyer, may ask. The token names the buyer only as the opaque `customer_ref` and lives one
 * minute; the browser then posts it to Scena like any platform's page would. Without the key it says so and signs nothing.
 */
export async function handoffAction(order: string, _prev: HandoffState, _form: FormData): Promise<HandoffState> {
  const lang = await getLang()
  const key = issuerKeysFromEnv(process.env).get(DEMO_ISSUER)
  if (!key) return { error: translate(lang, 'hand.err.unconfigured') }
  const store = await readStore()
  const port = ticketing(store)
  const placed = typeof order === 'string' ? port.order(order) : undefined
  if (!placed) return { error: translate(lang, 'hand.err.notFound') }
  const access = await currentAccess()
  const buyer = placed.email.trim().toLowerCase()
  if (!(access?.kind === 'owner' || (access?.kind === 'role' && buyerOf(access.claim) === buyer))) return { error: translate(lang, 'hand.err.notYours') }
  const barcode = port.ticketsOfOrder(placed.order_number)[0]?.barcode
  const claim = handoffClaim(DEMO_ISSUER, standInCustomerRef(placed.email), crypto.randomUUID().replaceAll('-', ''), Math.floor(Date.now() / 1000))
  return { token: await signHandoff(key, claim), next: barcode ? `/bilet/${encodeURIComponent(barcode)}` : '/demo/client' }
}
