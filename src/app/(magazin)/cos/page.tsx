import Link from 'next/link'
import { cookies } from 'next/headers'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { CheckoutForm, CouponForm, QuantityStepper } from '../../../components/shop/forms'
import { ButtonLink } from '../../../components/ui/button'
import { Badge } from '../../../components/ui/badge'
import { Card } from '../../../components/ui/card'
import { formatRonIn } from '../../../domain/suport/templates'
import { DEMO_COUPONS } from '../../../domain/coupons'
import { getT } from '../../../lib/i18n/server'
import { CART_COOKIE, cartView, openCart } from '../../../lib/shop'
import { readStore } from '../../../twin/request'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { MESSAGE_ARTISTS } from '../../../domain/mesaj-artist/artists'
import { cartPickOf } from '../../../domain/mesaj-artist/state'
import { pitchState } from '../../../domain/prezentare/store'
import { currentAccess } from '../../../lib/session'
import { Page, PageHeader, Stepper } from '../../../components/ds/page'
import { pageTitle } from '../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Coș')
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 ${strong ? 'ds-section-title' : 'ds-subtitle'}`}>
      <dt>{label}</dt>
      <dd className="ds-num whitespace-nowrap text-ink">{value}</dd>
    </div>
  )
}

async function Content() {
  await connection() // the cart changes at runtime
  const { t, lang } = await getT()
  const ron = (n: number) => formatRonIn(lang, n)
  const store = await readStore()
  const now = new Date()
  const cart = openCart(store, (await cookies()).get(CART_COOKIE)?.value)
  if (!cart || cart.items.length === 0) {
    return (
      <Card>
        <p className="ds-section-title">{t('cf.cart.empty')}</p>
        <p className="ds-subtitle mt-2">{t('cf.cart.empty.text')}</p>
        <div className="mt-4"><ButtonLink href="/magazin">{t('cf.cart.toTickets')}</ButtonLink></div>
      </Card>
    )
  }
  const view = cartView(store, cart, now)
  const totals = view.totals
  // what the buyer answered before; the owner buying during the pitch gets the demo client's first name (and an invented address of the demo) filled in
  const answered = cartPickOf(store, cart.id)
  const pitch = pitchState(store)
  const presenting = (await currentAccess())?.kind === 'owner' && pitch.stepId !== null
  const firstName = answered?.first_name ?? (presenting ? pitch.demoName : '')
  const email = view.email ?? (presenting ? `${pitch.demoName.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()}.demo@example.test` : null)
  const demoCodes = DEMO_COUPONS.filter((c) => c.listed).map((c) => {
    const item = c.kind === 'percent' ? t('cf.coupon.pct', { code: c.code, pct: c.value }) : t('cf.coupon.fixed', { code: c.code, amount: ron(c.value) })
    return c.usage_limit === null ? item : t('cf.coupon.limit', { item, n: c.usage_limit })
  })
  return (
    <div className="grid gap-6 md:grid-cols-[1fr_22rem] md:items-start">
      <section aria-labelledby="produse" className="grid gap-3">
        <h2 id="produse" className="ds-section-title">{t('cf.cart.items')}</h2>
        {view.lines.map((l) => (
          <Card key={l.uid} className="grid gap-3">
            <div className="flex justify-between gap-3">
              <p className="ds-title">{l.name}</p>
              <p className="ds-title ds-num shrink-0 whitespace-nowrap">{ron(l.line_total)}</p>
            </div>
            <p className="ds-subtitle ds-num">{t('cf.cart.each', { price: ron(l.unit_price) })}</p>
            <QuantityStepper uid={l.uid} quantity={l.quantity} max={l.max} />
          </Card>
        ))}
        <Card><CouponForm applied={view.coupons} demoCodes={demoCodes} /></Card>
      </section>

      <aside aria-labelledby="total" className="grid gap-4">
        <Card>
          <h2 id="total" className="mb-3 ds-section-title">{t('cf.cart.total')}</h2>
          <dl className="grid gap-2">
            <Row label={t('cf.cart.subtotal')} value={ron(totals.subtotal)} />
            {totals.discount > 0 && <Row label={t('cf.cart.discount', { code: view.coupons[0] ?? '' })} value={`-${ron(totals.discount)}`} />}
            <Row label={t('cf.cart.booking')} value={ron(totals.booking_fee)} />
            {totals.platform_fee > 0 && <Row label={t('cf.cart.platform')} value={ron(totals.platform_fee)} />}
            {totals.installment_fee > 0 && <Row label={t('cf.cart.instFee')} value={ron(totals.installment_fee)} />}
            <div className="mt-1 border-t border-edge pt-3"><Row label={t('cf.cart.total')} value={ron(totals.grand_total)} strong /></div>
          </dl>
          <p className="mt-3"><Badge>{t('sh.testData')}</Badge></p>
        </Card>
        <Card>
          <CheckoutForm email={email} options={view.installments.options} selected={view.installments.selected} available={view.installments.available} total={ron(totals.grand_total)} pick={{ artists: MESSAGE_ARTISTS, firstName, artist: answered?.artist ?? null }} />
        </Card>
        <p className="ds-subtitle"><Link className="ds-link" href="/magazin">{t('cf.cart.more')}</Link></p>
      </aside>
    </div>
  )
}

export default async function Cos() {
  const { t } = await getT()
  return (
    <Page width="page">
      <div className="mb-5"><Stepper steps={[t('cf.step.cart'), t('cf.step.pay'), t('cf.step.done')]} current={0} /></div>
      <PageHeader title={t('cf.cart.title')} />
      <Suspense fallback={<PageSkeleton />}>
        <Content />
      </Suspense>
    </Page>
  )
}
