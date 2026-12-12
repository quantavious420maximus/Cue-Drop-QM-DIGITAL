import { LiveBar } from '../../components/live/live-bar'
import { WaitingRoom } from './room'
import { Page, PageHeader } from '../../components/ds/page'
import { getT } from '../../lib/i18n/server'
import { pageTitle } from '../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Sala de așteptare')
}

export default async function Lansare() {
  const { t } = await getT()
  return (
    <Page width="narrow">
      <LiveBar role="client" />
      <PageHeader title={t('cf.wr.room')} subtitle={t('cf.wr.sub')} />
      <WaitingRoom />
    </Page>
  )
}
