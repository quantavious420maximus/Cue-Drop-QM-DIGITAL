import Link from 'next/link'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { ownsTicket } from '../../../../domain/acces/access'
import { participantView } from '../../../../domain/locatie/participant'
import { currentAccess } from '../../../../lib/session'
import { readStore } from '../../../../twin/request'
import { ParticipantClient } from '../../../../components/locatie/participant-client'
import { AnnouncementBanner } from '../../../../components/live/announcement-banner'
import { Page } from '../../../../components/ds/page'
import { PageSkeleton } from '../../../../components/ds/skeleton'
import { pageTitle } from '../../../../lib/i18n/titles'
import { ticketing } from '../../../../domain/platform'
import { getT } from '../../../../lib/i18n/server'

export async function generateMetadata() {
  return pageTitle('Locația mea')
}

async function Content({ params }: { params: PageProps<'/bilet/[barcode]/locatie'>['params'] }) {
  await connection() // the picture follows the simulated clock
  const { barcode } = await params
  const code = decodeURIComponent(barcode)
  const store = await readStore()
  // a participant's location is theirs alone: the organiser may open every ticket page but not this one
  if (!ownsTicket(store, await currentAccess(), code)) notFound()
  const ticket = ticketing(store).ticket(code)
  if (!ticket) notFound()
  const initial = participantView(store, ticket.customer_email, new Date())
  const { t } = await getT()
  return (
    <div className="grid gap-4">
      <nav aria-label={t('loc.crumb.aria')} className="ds-crumbs">
        <Link href={`/bilet/${encodeURIComponent(code)}`}>{t('loc.crumb.back')}</Link>
      </nav>
      <AnnouncementBanner barcode={code} />
      <ParticipantClient barcode={code} initial={initial} />
    </div>
  )
}

export default function LocatiaMea({ params }: PageProps<'/bilet/[barcode]/locatie'>) {
  return (
    <Page width="narrow" flush>
      <Suspense fallback={<PageSkeleton />}>
        <Content params={params} />
      </Suspense>
    </Page>
  )
}
