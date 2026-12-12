import { AnnouncementBanner } from '../../../components/live/announcement-banner'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { NoticeCards } from '../../../components/logistica/notices'
import { SlotCampanie, SlotRecomandari } from '../../../components/slots'
import { Badge } from '../../../components/ui/badge'
import { Card } from '../../../components/ui/card'
import { planForOrder } from '../../../domain/installment-plans'
import { planAmounts } from '../../../domain/installment-pay'
import { ownsTicket } from '../../../domain/acces/access'
import { notificationsFor } from '../../../domain/logistica/notify'
import { formatRonIn, showDateIn } from '../../../domain/suport/templates'
import { LiveBar } from '../../../components/live/live-bar'
import { liveHead } from '../../../domain/live/since'
import { requireView } from '../../../lib/session'
import { IncidentCard } from '../../../components/incident/incident-card'
import { choiceOf, compensationBenefits, confirmationFor, offeredChoice, otherDays } from '../../../domain/incident/fan-choice'
import { currentAccess, liveIdentity } from '../../../lib/session'
import { readStore } from '../../../twin/request'
import { mesajDeps } from '../../../lib/mesaj-artist-runtime'
import { settleTicketOp } from '../../../lib/mesaj-artist-server'
import { readNoticeAction } from './actions'
import { Ask, DownloadButton } from './ask'
import { PayInstallment } from './pay-installment'
import { ClientFrontrowCard } from '../../../components/frontrow/client-card'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { DefList, Page } from '../../../components/ds/page'
import { trProgramme } from '../../../lib/i18n/glossary-programme'
import { getT } from '../../../lib/i18n/server'
import { pageTitle } from '../../../lib/i18n/titles'
import { qrSvg } from '../../../lib/qr'
import { ticketing } from '../../../domain/platform'
import { Thanks } from './thanks'
import { history } from '../../../lib/artist-demo'
import { TicketMessageCard } from '../../../components/mesaj-artist/ticket-message'

export async function generateMetadata() {
  return pageTitle('Biletul meu')
}

async function Content({ params }: { params: PageProps<'/bilet/[barcode]'>['params'] }) {
  await connection() // tickets and plans change at runtime
  const { barcode } = await params
  // a clip of this ticket that waited for the session past its deadline gets the approved text now, before the page is drawn
  await settleTicketOp(await currentAccess(), mesajDeps(), decodeURIComponent(barcode)).catch(() => undefined) // a store that cannot be written right now must not hide the ticket: the status poll of the card tries again
  const store = await readStore()
  await requireView(store, { page: 'ticket', barcode: decodeURIComponent(barcode) })
  const ticket = ticketing(store).ticket(decodeURIComponent(barcode))
  if (!ticket) notFound()
  const plan = planForOrder(store, ticket.order_increment_id, new Date())
  const next = plan?.payments.find((p) => p.status !== 'paid')
  const amounts = plan ? planAmounts(plan) : null
  const { t, lang } = await getT()
  const access = await currentAccess()
  const canPay = ownsTicket(store, access, ticket.barcode)
  const thanks = history(store).find(j=>j.barcode===ticket.barcode)
  // the way back is a page this session may open: the list of test orders for the owner, the buyer's own order for the buyer
  const back = access?.kind === 'owner' ? { href: '/bilete', label: t('tk.back') } : canPay ? { href: `/comanda/${encodeURIComponent(ticket.order_increment_id)}`, label: t('tk.backOrder') } : null
  const unread = notificationsFor(store, ticket.barcode).filter((n) => !n.read && !n.incident)
  const offer = offeredChoice(store, ticket.barcode)
  const chosen = offer?.incident ? choiceOf(store, offer.incident.report_id, ticket.barcode) : null
  const live = await liveIdentity({ role: 'client', subject: ticket.barcode })
  // the QR carries the very code the gate looks a ticket up by (`ticketing(store).ticket(code)`), so scanning it and typing it are the same entry
  const qr = await qrSvg(ticket.barcode)
  const ron = (bani: number): string => formatRonIn(lang, bani)

  return (
    <div className="grid gap-6">
      <AnnouncementBanner barcode={ticket.barcode} />
      <LiveBar role={live.role} subject={live.subject} initialSeq={liveHead(store)} />
      {offer?.incident && (
        <IncidentCard
          barcode={ticket.barcode}
          text={trProgramme(lang, offer.text)}
          choices={offer.incident.choices}
          confirmed={chosen ? trProgramme(lang, confirmationFor(store, chosen)) : null}
          days={otherDays(store, ticket.barcode).map((d) => ({ value: d, label: showDateIn(lang, d) }))}
          benefits={compensationBenefits(store).map((b) => ({ id: b.id, name: b.name }))}
        />
      )}
      <NoticeCards notices={unread.map((n) => ({ ...n, text: trProgramme(lang, n.text) }))} action={readNoticeAction} />
      <Card data-tour="ticket">
        <p className="ds-eyebrow">{t('tk.eyebrow')}</p>
        <h1 className="ds-ticket-title">{ticket.name}</h1>
        <div className="mt-3 grid justify-items-center gap-1.5 text-center" data-testid="ticket-qr">
          <div role="img" aria-label={t('tk.qr.aria')} className="ds-ticket-qr" dangerouslySetInnerHTML={{ __html: qr }} />
          <p className="ds-ticket-code ds-num" data-testid="ticket-code">{ticket.barcode}</p>
          <p className="ds-body">{t('tk.qr.hint')}</p>
        </div>
        <div className="mt-4">
          <DownloadButton />
        </div>
        <div className="mt-5">
        <DefList
          pairs
          className=""
          items={[
            { term: t('tk.order'), value: ticket.order_increment_id },
            { term: t('tk.personalize'), value: ticket.personalize_deadline ? showDateIn(lang, ticket.personalize_deadline) : t('tk.unset') },
            { term: t('tk.checkin'), value: <Badge tone={ticket.checkin_done ? 'success' : 'warn'}>{t(ticket.checkin_done ? 'tk.done' : 'tk.notDone')}</Badge> },
            { term: t('tk.checkinDeadline'), value: ticket.checkin_deadline ? showDateIn(lang, ticket.checkin_deadline) : t('tk.unset') },
            { term: t('tk.checkinFee'), value: ron(ticket.checkin_fee_amount) },
          ]}
        />
        </div>
        <p className="ds-body mt-4">{t('tk.testData')}</p>
      </Card>

      {thanks ? (canPay && <Thanks id={thanks.id} phase={thanks.phase} name={thanks.firstName || ''} en={lang==='en'} />) : <TicketMessageCard store={store} barcode={ticket.barcode} t={t} />}

      {plan && (
        <Card aria-labelledby="rate">
          <h2 id="rate" className="ds-section-title">{t('tk.plan.title')}</h2>
          <p className="ds-subtitle mt-2">{t('tk.plan.paid', { paid: plan.paid_count, count: plan.installments_count, total: ron(plan.total_amount) })}</p>
          {amounts && <p className="ds-subtitle ds-num mt-1" data-testid="plan-sums">{t('tk.plan.sums', { paid: ron(amounts.paid), left: ron(amounts.left) })}</p>}
          <p className="ds-body mt-2">
            {next ? t('tk.plan.next', { amount: ron(next.amount), due: showDateIn(lang, next.due_date), overdue: next.status === 'overdue' ? t('tk.plan.overdue') : '' }) : t('tk.plan.complete')}
          </p>
          <PayInstallment barcode={ticket.barcode} canPay={canPay} hasNext={next !== undefined} />
        </Card>
      )}

      <section aria-labelledby="mai-mult" className="grid gap-3">
        <h2 id="mai-mult" className="ds-section-title">{t('tk.more')}</h2>
        <Link className="ds-card ds-rowlink" data-interactive="true" href={`/bilet/${encodeURIComponent(ticket.barcode)}/locatie`}>
          <span className="grid gap-0.5">
            <span className="ds-title">{t('tk.loc.title')}</span>
            <span className="ds-body">{t('tk.loc.text')}</span>
          </span>
          <span className="ds-rowlink-chev" aria-hidden="true" />
        </Link>
        <ClientFrontrowCard onTicket />
        <SlotCampanie email={ticket.customer_email} store={store} t={t} />
      </section>
      <SlotRecomandari email={ticket.customer_email} lang={lang} />
      <Ask barcode={ticket.barcode} />
      {back && (
        <p className="ds-subtitle">
          <Link className="ds-link" href={back.href} prefetch={false}>{back.label}</Link>
        </p>
      )}
    </div>
  )
}

export default function BiletulMeu({ params }: PageProps<'/bilet/[barcode]'>) {
  return (
    <Page width="form" flush>
      <Suspense fallback={<PageSkeleton />}>
        <Content params={params} />
      </Suspense>
    </Page>
  )
}
