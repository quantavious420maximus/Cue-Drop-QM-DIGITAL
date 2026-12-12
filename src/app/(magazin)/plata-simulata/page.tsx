import Link from 'next/link'
import { cookies } from 'next/headers'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { PayForm } from '../../../components/shop/forms'
import { pendingVerification } from '../../../domain/antifrauda/attempts'
import { Badge } from '../../../components/ui/badge'
import { ButtonLink } from '../../../components/ui/button'
import { Card } from '../../../components/ui/card'
import { formatRonIn, showDateIn } from '../../../domain/suport/templates'
import { getT } from '../../../lib/i18n/server'
import { CART_COOKIE, cartView, openCart } from '../../../lib/shop'
import { readStore } from '../../../twin/request'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { Page, PageHeader, Stepper, Notice } from '../../../components/ds/page'
import { pageTitle } from '../../../lib/i18n/titles'
import { messageArtist } from '../../../domain/mesaj-artist/artists'
import { cartPickOf } from '../../../domain/mesaj-artist/state'

export async function generateMetadata() {
  return pageTitle('Plată simulată')
}

async function Content({ searchParams }: { searchParams: PageProps<'/plata-simulata'>['searchParams'] }) {
  await connection() // the cart changes at runtime
  const { t, lang } = await getT()
  const ron = (n: number) => formatRonIn(lang, n)
  const store = await readStore()
  const { order } = await searchParams
  const cart = openCart(store, (await cookies()).get(CART_COOKIE)?.value)

  if (!cart || cart.items.length === 0 || !cart.email) {
    const placed = typeof order === 'string' && store.orders.has(order) ? order : null
    return (
      <Card>
        {placed ? (
          <>
            <p className="ds-section-title">{t('cf.pp.placed', { order: placed })}</p>
            <div className="mt-4"><ButtonLink href={`/comanda/${encodeURIComponent(placed)}`}>{t('cf.pp.view')}</ButtonLink></div>
          </>
        ) : (
          <>
            <p className="ds-section-title">{t('cf.pp.nothing')}</p>
            <p className="ds-subtitle mt-2">{t('cf.pp.nothing.text')}</p>
            <div className="mt-4"><ButtonLink href="/cos">{t('cf.pp.toCart')}</ButtonLink></div>
          </>
        )}
      </Card>
    )
  }

  const view = cartView(store, cart, new Date())
  const plan = view.installments.options.find((o) => o.count === view.installments.selected)
  const answers = cartPickOf(store, cart.id)
  return (
    <div className="grid gap-4">
      <Notice tone="warn">
        <strong>{t('cf.pp.sim')}</strong>
        <span>{t('cf.pp.demo')}</span>
      </Notice>
      <Card>
        <h2 className="mb-3 ds-section-title">{t('cf.pp.order')} <Badge>{t('sh.testData')}</Badge></h2>
        <ul className="ds-subtitle grid gap-2 !text-ink">
          {view.lines.map((l) => (
            <li key={l.uid} className="flex justify-between gap-3"><span className="min-w-0">{l.quantity} × {l.name}</span><span className="ds-num shrink-0 whitespace-nowrap">{ron(l.line_total)}</span></li>
          ))}
        </ul>
        <dl className="ds-subtitle ds-num mt-4 grid gap-1 border-t border-edge pt-3 [&_dd]:whitespace-nowrap [&_dd]:text-ink">
          <div className="flex justify-between"><dt>{t('cf.cart.subtotal')}</dt><dd>{ron(view.totals.subtotal)}</dd></div>
          {view.totals.discount > 0 && <div className="flex justify-between"><dt>{t('cf.cart.discount', { code: view.coupons[0] ?? '' })}</dt><dd>-{ron(view.totals.discount)}</dd></div>}
          <div className="flex justify-between"><dt>{t('cf.cart.booking')}</dt><dd>{ron(view.totals.booking_fee)}</dd></div>
          <div className="flex justify-between ds-section-title"><dt>{t('cf.cart.total')}</dt><dd>{ron(view.totals.grand_total)}</dd></div>
        </dl>
        {plan && (
          <p className="ds-subtitle ds-num mt-3">{t('cf.pp.plan', { n: plan.count, first: ron(plan.schedule[0].amount), next: showDateIn(lang, plan.schedule[1].due_date) })}</p>
        )}
        <p className="ds-subtitle mt-3 break-words">{t('cf.pp.mail', { email: view.email ?? '' })}</p>
        {answers && <p className="ds-subtitle mt-1" data-testid="pp-pick">{t('sf.pp.pick', { artist: messageArtist(answers.artist)?.name ?? answers.artist, name: answers.first_name })}</p>}
      </Card>
      <PayForm verificationCode={pendingVerification(store, cart.id)?.code ?? null} />
      <p className="ds-subtitle"><Link className="ds-link" href="/cos">{t('cf.pp.toCart')}</Link></p>
    </div>
  )
}

export default async function PlataSimulata({ searchParams }: PageProps<'/plata-simulata'>) {
  const { t } = await getT()
  return (
    <Page width="narrow">
      <div className="mb-5"><Stepper steps={[t('cf.step.cart'), t('cf.step.pay'), t('cf.step.done')]} current={1} /></div>
      <PageHeader title={t('cf.pp.title')} />
      <Suspense fallback={<PageSkeleton />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </Page>
  )
}
