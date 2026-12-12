'use server'

import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { acceptOffer, declineOffer } from '../../domain/recomandari/decide'
import { CART_COOKIE } from '../../lib/shop'
import { withStore } from '../../twin/request'

export type OfferState = { error: string } | null

const WEEK = 60 * 60 * 24 * 7

/** „Adaugă”. An item from the catalogue starts a cart and sends the fan to it; anything else is booked on the spot. */
export async function acceptOfferAction(offerId: string, _prev: OfferState, _form: FormData): Promise<OfferState> {
  return withStore(async (store) => {
    const r = acceptOffer(store, offerId, new Date())
    if (!r.ok) return { error: r.errors[0].message }
    revalidatePath('/', 'layout')
    if (r.value.cart_id) {
      ;(await cookies()).set(CART_COOKIE, r.value.cart_id, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: WEEK })
      redirect('/cos')
    }
    return null
  })
}

/** „Nu, mulțumesc”: the offer does not come back. */
export async function declineOfferAction(offerId: string, _prev: OfferState, _form: FormData): Promise<OfferState> {
  return withStore(async (store) => {
    const r = declineOffer(store, offerId, new Date())
    if (!r.ok) return { error: r.errors[0].message }
    revalidatePath('/', 'layout')
    return null
  })
}
