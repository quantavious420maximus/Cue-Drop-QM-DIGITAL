import Link from 'next/link'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { Badge } from '../../../../components/ui/badge'
import { ButtonLink } from '../../../../components/ui/button'
import { Card } from '../../../../components/ui/card'
import { formatRonIn, showDateIn } from '../../../../domain/suport/templates'
import { getT } from '../../../../lib/i18n/server'
import { orderView } from '../../../../lib/shop'
import { requireView } from '../../../../lib/session'
import { readStore } from '../../../../twin/request'
import { HandoffButton } from '../../../../components/shop/handoff-button'
import { PageSkeleton } from '../../../../components/ds/skeleton'
import { Page, PageHeader, Stepper } from '../../../../components/ds/page'
import { pageTitle } from '../../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Comanda ta')
}

async function Content({ params }: { params: PageProps<'/comanda/[order]'>['params'] }) {
  await connection() // orders appear at runtime
  const { order: raw } = await params
  const store = await readStore()
  await requireView(store, { page: 'order', order: decodeURIComponent(raw) })
  const view = orderView(store, decodeURIComponent(raw), new Date())
  if (!view) notFound()
  const { order } = view
  const { t, lang } = await getT()
  const ron = (n: number) => formatRonIn(lang, n)
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <Card>
        <p className="ds-eyebrow">{t('cf.or.eyebrow')}</p>
        <p className="ds-ticket-title ds-num">{order.order_number}</p>
        <p className="ds-subtitle mt-1 [overflow-wrap:anywhere]">{t('cf.or.placed', { date: showDateIn(lang, order.placed_at.slice(0, 10)), email: order.email })}</p>
        <p className="mt-2 flex flex-wrap gap-2"><Badge tone="success">{t('cf.or.simulated')}</Badge><Badge>{t('sh.testData')}</Badge></p>
        <ul className="ds-subtitle mt-4 grid gap-2 !text-ink">
          {view.lines.map((l, i) => (
            <li key={i} className="flex justify-between gap-3"><span className="min-w-0">{l.quantity} × {l.name}</span><span className="ds-num shrink-0 whitespace-nowrap">{ron(l.unit_price * l.quantity)}</span></li>
          ))}
        </ul>
        <dl className="ds-subtitle ds-num mt-4 grid gap-1 border-t border-edge pt-3 [&_dd]:whitespace-nowrap [&_dd]:text-ink">
          <div className="flex justify-between"><dt>{t('cf.cart.subtotal')}</dt><dd>{ron(order.totals.subtotal)}</dd></div>
          {order.totals.discount > 0 && <div className="flex justify-between"><dt>{t('cf.cart.discount', { code: order.coupon_code ?? '' })}</dt><dd>-{ron(order.totals.discount)}</dd></div>}
          <div className="flex justify-between"><dt>{t('cf.cart.booking')}</dt><dd>{ron(order.totals.booking_fee)}</dd></div>
          <div className="flex justify-between ds-section-title"><dt>{t('cf.cart.total')}</dt><dd>{ron(order.totals.grand_total)}</dd></div>
        </dl>
        {view.via_clip && <p className="ds-subtitle mt-3" data-testid="order-via-clip">{t('bu.order.via', { song: view.via_clip.song, artist: view.via_clip.artist })}</p>}
        {view.plan && <p className="ds-subtitle mt-3">{t('cf.or.plan', { paid: view.plan.paid_count, count: view.plan.installments_count })}</p>}
      </Card>

      <section aria-labelledby="bilete">
        <h2 id="bilete" className="mb-3 ds-section-title">{t('cf.or.tickets')}</h2>
        {view.tickets.length === 0 ? (
          <p className="ds-subtitle">{t('cf.or.noTickets')}</p>
        ) : (
          <ul className="grid gap-3">
            {view.tickets.map((tk, i) => (
              <li key={tk.barcode}>
                <Card className="flex items-center justify-between gap-3">
                  <span className="ds-title min-w-0 flex-1">{view.tickets.length > 1 ? t('cf.or.ofN', { name: tk.name, i: i + 1, n: view.tickets.length }) : tk.name}</span>
                  <ButtonLink href={`/bilet/${tk.barcode}`} className="shrink-0 whitespace-nowrap">{t('cf.or.myTicket')}</ButtonLink>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
      <HandoffButton order={order.order_number} />
      <p className="ds-subtitle"><Link className="ds-link" href="/magazin">{t('cf.or.back')}</Link></p>
    </div>
  )
}

export default async function Comanda({ params }: PageProps<'/comanda/[order]'>) {
  const { t } = await getT()
  return (
    <Page width="narrow">
      <div className="mb-5"><Stepper steps={[t('cf.step.cart'), t('cf.step.pay'), t('cf.step.done')]} current={2} /></div>
      <PageHeader title={t('cf.or.title')} />
      <Suspense fallback={<PageSkeleton />}>
        <Content params={params} />
      </Suspense>
    </Page>
  )
}
