'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import {
  addToCartAction,
  applyCouponAction,
  checkoutAction,
  payAction,
  removeLineAction,
  setQuantityAction,
  type ShopState,
} from '../../app/(magazin)/actions'
import { MESSAGE_ARTISTS, type MessageArtist } from '../../domain/mesaj-artist/artists'
import { formatRonIn, showDateIn } from '../../domain/suport/templates'
import { Badge } from '../ds/badge'
import { useT } from '../../lib/i18n/client'
import { LaunchNotice } from '../antifrauda/notice'
import type { InstallmentChoiceView } from '../../lib/shop'
import { Button } from '../ui/button'
import { field } from '../ui/field'

/**
 * A message next to the field that caused it. It is announced when it appears (`role="alert"`). With `focusAt`, the message also takes the
 * focus each time the form answers with it (`focusAt` is the answer itself, so the same message twice is brought back twice): for an error
 * that belongs to no field a person could be sent to, the keyboard and the screen go to the message instead of staying on the button.
 */
export function FieldError({ id, message, focusAt }: { id: string; message?: string; focusAt?: unknown }) {
  const box = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    if (focusAt === undefined || focusAt === null || !message) return
    box.current?.focus({ preventScroll: true })
    box.current?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [focusAt, message])
  if (!message) return null
  return (
    <p ref={box} id={id} role="alert" tabIndex={focusAt === undefined ? undefined : -1} className="ds-subtitle mt-1 !text-scarlet-ink">
      {message}
    </p>
  )
}

export function AddButton({ sku, name }: { sku: string; name: string }) {
  const { t } = useT()
  const [state, action, pending] = useActionState<ShopState, FormData>(addToCartAction.bind(null, sku), null)
  const error = state?.errors[`product:${sku}`] ?? state?.errors.cart
  return (
    <form action={action}>
      {state && <LaunchNotice errors={state.errors} />}
      <Button type="submit" disabled={pending} aria-label={t('sh.add.aria', { name })} aria-describedby={error ? `err-${sku}` : undefined} variant="ghost" className="w-full">
        {pending ? t('sh.adding') : t('sh.add')}
      </Button>
      <FieldError id={`err-${sku}`} message={error} />
    </form>
  )
}

/**
 * The − 0 + of a ticket card: „+” puts one in the cart (its name is „Adaugă în coș: …”, as the add button had), „−” takes one off the cart's
 * last line of this product, the number in between is what the cart holds. Both go through the same actions as the cart page.
 */
export function CardStepper({ sku, name, inCart }: { sku: string; name: string; inCart: { quantity: number; uid: string; line: number } | null }) {
  const { t } = useT()
  const [added, addAction, addPending] = useActionState<ShopState, FormData>(addToCartAction.bind(null, sku), null)
  const less = setQuantityAction.bind(null, inCart?.uid ?? '', (inCart?.line ?? 1) - 1)
  const [removed, lessAction, lessPending] = useActionState<ShopState, FormData>(less, null)
  const quantity = inCart?.quantity ?? 0
  const error = added?.errors[`product:${sku}`] ?? added?.errors.cart ?? (inCart ? removed?.errors[`line:${inCart.uid}`] : undefined) ?? removed?.errors.cart
  const busy = addPending || lessPending
  return (
    <div className="bp-stepper-wrap">
      {added && <LaunchNotice errors={added.errors} />}
      <div className="bp-stepper" aria-busy={busy || undefined}>
        <form action={lessAction}>
          <button type="submit" className="bp-step" disabled={busy || quantity === 0} aria-label={t('bp.less.aria', { name })}>
            <span aria-hidden="true">−</span>
          </button>
        </form>
        <span className="bp-step-n" role="status" aria-label={t('bp.qty.aria', { n: quantity })}>{quantity}</span>
        <form action={addAction}>
          <button type="submit" className="bp-step" disabled={busy} aria-label={t('sh.add.aria', { name })} aria-describedby={error ? `err-${sku}` : undefined}>
            <span aria-hidden="true">+</span>
          </button>
        </form>
      </div>
      <FieldError id={`err-${sku}`} message={error} />
    </div>
  )
}

export function QuantityStepper({ uid, quantity, max }: { uid: string; quantity: number; max: number }) {
  const { t } = useT()
  const [minus, minusAction, minusPending] = useActionState<ShopState, FormData>(setQuantityAction.bind(null, uid, quantity - 1), null)
  const [plus, plusAction, plusPending] = useActionState<ShopState, FormData>(setQuantityAction.bind(null, uid, quantity + 1), null)
  const [removed, removeAction, removePending] = useActionState<ShopState, FormData>(removeLineAction.bind(null, uid), null)
  const error = minus?.errors[`line:${uid}`] ?? plus?.errors[`line:${uid}`] ?? removed?.errors[`line:${uid}`]
  const busy = minusPending || plusPending || removePending
  return (
    <div>
      <div className="flex items-center gap-2">
        <form action={minusAction}>
          <Button type="submit" variant="ghost" disabled={busy} aria-label={t('cf.qty.less')} className="ds-stepbtn">−</Button>
        </form>
        <span className="ds-title ds-num min-w-8 text-center" aria-live="polite">{quantity}</span>
        <form action={plusAction}>
          <Button type="submit" variant="ghost" disabled={busy || quantity >= max} aria-label={t('cf.qty.more')} className="ds-stepbtn">+</Button>
        </form>
        <form action={removeAction} className="ml-auto">
          <button type="submit" disabled={busy} className="ds-btn" data-variant="quiet" data-size="md">{t('cf.qty.remove')}</button>
        </form>
      </div>
      <FieldError id={`err-${uid}`} message={error} focusAt={minus?.errors[`line:${uid}`] ? minus : plus?.errors[`line:${uid}`] ? plus : removed} />
    </div>
  )
}

export function CouponForm({ applied, demoCodes }: { applied: string[]; demoCodes: string[] }) {
  const { t } = useT()
  const [state, action, pending] = useActionState<ShopState, FormData>(applyCouponAction, null)
  const error = state?.errors.coupon ?? state?.errors.cart
  // a refused code: the field it was written in takes the focus back, and its message is read (the field is described by it)
  useEffect(() => {
    if (state?.errors.coupon ?? state?.errors.cart) document.getElementById('cupon')?.focus()
  }, [state])
  return (
    <form action={action} className="grid gap-2">
      <label htmlFor="cupon" className="ds-subtitle">{t('cf.coupon.label')}</label>
      <div className="flex gap-2">
        <input id="cupon" name="code" autoComplete="off" className={field} aria-invalid={error ? true : undefined} aria-describedby={error ? 'err-cupon' : undefined} />
        <Button type="submit" variant="ghost" disabled={pending}>{t('cf.coupon.apply')}</Button>
      </div>
      <FieldError id="err-cupon" message={error} />
      {applied.length > 0 && <p className="ds-subtitle !text-ok-ink" data-testid="coupon-applied">{t('cf.coupon.applied', { codes: applied.join(', ') })}</p>}
      <details className="ds-how">
        <summary>{t('cf.coupon.demoMore')}</summary>
        <p className="ds-how-body" data-testid="coupon-demo">{t('cf.coupon.demo', { list: demoCodes.join('; ') })} {t('cf.coupon.one')}</p>
      </details>
    </form>
  )
}

/** What the checkout asks for the artist's message: the first name to be greeted with and the favourite artist (both required), with what is filled in already. */
export interface CheckoutPick {
  artists: readonly MessageArtist[]
  firstName: string
  artist: string | null
}

const NO_ANSWERS: CheckoutPick = { artists: MESSAGE_ARTISTS, firstName: '', artist: null }

/**
 * `total` is the sum to pay, shown beside the button: on a phone the two stay at the bottom of the screen while the cart scrolls. `pick`: the first name
 * and the favourite artist, asked as the demo purchase asks the artist (required, only the demo artist can be chosen, any other listed closed with why).
 */
export function CheckoutForm({ email, options, selected, available, total, pick = NO_ANSWERS }: { email: string | null; options: InstallmentChoiceView[]; selected: number | null; available: boolean; total?: string; pick?: CheckoutPick }) {
  const { t, lang } = useT()
  const [state, action, pending] = useActionState<ShopState, FormData>(checkoutAction, null)
  const [count, setCount] = useState<number>(selected ?? 1)
  const [artist, setArtist] = useState<string | null>(pick.artist)
  const chosen = options.find((o) => o.count === count)
  const errors = state?.errors ?? {}
  // the button may be pressed from the bar at the bottom of a phone: bring the field that was refused into view
  useEffect(() => {
    if (state?.errors.first_name) document.getElementById('first_name')?.focus()
    else if (state?.errors.email) document.getElementById('email')?.focus()
  }, [state])
  return (
    <form action={action} className="grid gap-5" noValidate>
      <div>
        <label htmlFor="first_name" className="ds-subtitle">{t('sf.co.firstName')}</label>
        <input id="first_name" name="first_name" type="text" autoComplete="given-name" required maxLength={40} defaultValue={pick.firstName} className={`${field} mt-1`} aria-invalid={errors.first_name ? true : undefined} aria-describedby={errors.first_name ? 'err-first-name' : 'first-name-hint'} />
        <p id="first-name-hint" className="ds-body mt-1">{t('sf.co.firstName.hint')}</p>
        <FieldError id="err-first-name" message={errors.first_name} />
      </div>

      <fieldset className="grid gap-2" data-testid="buy-artist" aria-describedby={errors.artist && !artist ? 'err-artist' : undefined}>
        <legend className="ds-subtitle">{t('ma.buy.legend')}</legend>
        <div className="ds-choices">
          {pick.artists.map((a) =>
            a.status === 'demo' ? (
              <label key={a.slug} className="ds-choice" data-testid={`buy-artist-${a.slug}`}>
                <input type="radio" name="artist" value={a.slug} required defaultChecked={pick.artist === a.slug} onChange={() => setArtist(a.slug)} className="size-5 shrink-0" />
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{a.name}</span>
                  <Badge tone="brand">{t('ma.demoArtist')}</Badge>
                </span>
              </label>
            ) : (
              <label key={a.slug} className="ds-choice" data-off="" data-testid={`buy-artist-${a.slug}`}>
                <input type="radio" name="artist" value={a.slug} disabled className="size-5 shrink-0" />
                <span className="flex flex-wrap items-center gap-2">
                  <span>{a.name}</span>
                  <Badge>{t('ma.awaitingConsent')}</Badge>
                </span>
              </label>
            ),
          )}
        </div>
        <p className="ds-body">{t('ma.buy.hint')}</p>
        {/* the refusal stands until an artist is chosen: then it is answered */}
        <FieldError id="err-artist" message={artist ? undefined : errors.artist} />
      </fieldset>

      <div>
        <label htmlFor="email" className="ds-subtitle">{t('cf.co.email')}</label>
        <input id="email" name="email" type="email" autoComplete="email" defaultValue={email ?? ''} placeholder="nume@example.test" className={`${field} mt-1`} aria-invalid={errors.email ? true : undefined} aria-describedby={errors.email ? 'err-email' : undefined} />
        <FieldError id="err-email" message={errors.email} />
      </div>

      {available && (
        <fieldset aria-describedby={errors.installments ? 'err-rate' : undefined}>
          <legend className="ds-subtitle">{t('cf.co.how')}</legend>
          <div className="ds-choices mt-2">
            <label className="ds-choice">
              <input type="radio" name="installments" value="1" checked={count === 1} onChange={() => setCount(1)} />
              {t('cf.co.full')}
            </label>
            {options.map((o) => (
              <label key={o.count} className="ds-choice">
                <input type="radio" name="installments" value={o.count} checked={count === o.count} onChange={() => setCount(o.count)} />
                <span className="ds-num">{t('cf.co.rates', { n: o.count, amount: formatRonIn(lang, o.installment_amount) })}</span>
              </label>
            ))}
          </div>
          {chosen && (
            <ol className="ds-subtitle ds-num mt-3 grid gap-1 rounded-ctl border border-edge bg-sunken p-3" aria-label={t('cf.co.schedule')}>
              {chosen.schedule.map((s) => (
                <li key={s.installment_number} className="flex justify-between gap-3">
                  <span>{t('cf.co.rate', { n: s.installment_number, date: showDateIn(lang, s.due_date) })}</span>
                  <span className="whitespace-nowrap font-semibold text-ink">{formatRonIn(lang, s.amount)}</span>
                </li>
              ))}
            </ol>
          )}
          <FieldError id="err-rate" message={errors.installments} focusAt={errors.email ? undefined : state} />
        </fieldset>
      )}

      <label className="ds-check">
        <input type="checkbox" name="marketing" />
        <span>{t('cf.co.marketing')}</span>
      </label>

      <FieldError id="err-cos" message={errors.cart} focusAt={errors.email || errors.installments || errors.first_name || errors.artist ? undefined : state} />
      <div className="ds-paybar">
        {total && (
          <p className="ds-paybar-total">
            <span className="ds-body">{t('cf.cart.total')}</span>
            <span className="ds-title ds-num whitespace-nowrap">{total}</span>
          </p>
        )}
        <Button type="submit" disabled={pending} size="lg" className="ds-paybar-go">{pending ? t('cf.co.checking') : t('cf.co.continue')}</Button>
      </div>
    </form>
  )
}

/** `verificationCode`: the simulated 6-digit code, set when this cart has an extra step to do. */
export function PayForm({ verificationCode = null }: { verificationCode?: string | null }) {
  const { t } = useT()
  const [state, action, pending] = useActionState<ShopState, FormData>(payAction, null)
  const others = state ? Object.entries(state.errors).filter(([k]) => k !== 'queue' && k !== 'slow') : []
  const errors = others.map(([, m]) => m).join(' ')
  return (
    <form action={action} className="grid gap-2">
      {state && <LaunchNotice errors={state.errors} />}
      {verificationCode !== null && (
        <div className="grid gap-2 rounded-ctl border border-warn bg-surface p-4">
          <p className="ds-title">{t('cf.pay.step')}</p>
          <p className="ds-subtitle">{t('cf.pay.step.text')}</p>
          <p className="ds-subtitle">{t('cf.pay.code')} <strong className="font-mono text-lg tracking-widest">{verificationCode}</strong></p>
          <label htmlFor="verification_code" className="ds-subtitle">{t('cf.pay.write')}</label>
          <input id="verification_code" name="verification_code" inputMode="numeric" autoComplete="off" maxLength={6} className={field} />
        </div>
      )}
      <Button type="submit" disabled={pending} size="lg" className="w-full">{pending ? t('cf.pay.busy') : t('cf.pay.btn')}</Button>
      <FieldError id="err-plata" message={errors || undefined} focusAt={state} />
    </form>
  )
}
