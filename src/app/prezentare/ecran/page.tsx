import Link from 'next/link'
import { headers } from 'next/headers'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { Card } from '../../../components/ds/card'
import { Page, PageHeader } from '../../../components/ds/page'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { StageSetup } from '../../../components/prezentare/stage-setup'
import { getT } from '../../../lib/i18n/server'
import { pageTitle } from '../../../lib/i18n/titles'
import { qrSvg } from '../../../lib/qr'
import { requireView } from '../../../lib/session'
import { readStore } from '../../../twin/request'

export async function generateMetadata() {
  return pageTitle('Ecranul de scenă')
}

async function Content() {
  await connection()
  await requireView(await readStore(), { page: 'prezentare' })
  const { t } = await getT()
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000'
  const proto = h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https')
  // the address of the remote and nothing else: the phone still has to enter with the password
  const svg = await qrSvg(`${proto}://${host}/telecomanda`)
  return (
    <div className="grid gap-4" data-testid="stage-page">
      <Card className="pz-card grid gap-4">
        <ol className="grid list-decimal gap-1.5 pl-5 ds-body">
          <li>{t('pz.stage.how1')}</li>
          <li>{t('pz.stage.how2')}</li>
          <li>{t('pz.stage.how3')}</li>
        </ol>
        <StageSetup />
      </Card>
      <Card className="pz-card grid items-center gap-4 sm:grid-cols-[auto_1fr]">
        <div className="pz-qr" role="img" aria-label={t('pz.stage.qr')} dangerouslySetInnerHTML={{ __html: svg }} />
        <div className="grid justify-items-start gap-2">
          <p className="ds-body">{t('pz.stage.qr')}</p>
          <Link className="ds-link" href="/telecomanda" prefetch={false} data-testid="stage-remote-link">{t('pz.stage.remoteLink')}</Link>
        </div>
      </Card>
    </div>
  )
}

/** Where a browser becomes the stage screen. The owner only. */
export default async function StageScreenPage() {
  const { t } = await getT()
  return (
    <Page width="narrow">
      <PageHeader title={t('pz.stage.title')} subtitle={t('pz.stage.subtitle')} />
      <Suspense fallback={<PageSkeleton />}>
        <Content />
      </Suspense>
    </Page>
  )
}
