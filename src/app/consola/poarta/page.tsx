import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { GateReader } from '../../../components/acreditari/gate-reader'
import { PageHeader } from '../../../components/ds/page'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { Figures, Lead, SeeAlso } from '../../../components/console/calm'
import { Frame, Panel } from '../../../components/console/titanium'
import { zoneChoices } from '../../../domain/acreditari/zones'
import { LangProvider } from '../../../lib/i18n/client'
import { getT } from '../../../lib/i18n/server'
import { pageTitle } from '../../../lib/i18n/titles'
import { mayView } from '../../../lib/session'
import { readStore } from '../../../twin/request'

export async function generateMetadata() {
  return pageTitle('Poartă')
}

async function Content() {
  await connection() // the reader works on the gates and zones as they are now
  const store = await readStore()
  if (!(await mayView(store, { page: 'poarta' }))) notFound()
  const { lang, t } = await getT()
  const gates = [...store.workPoints.values()]
    .filter((w) => w.kind === 'poarta')
    .sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))
    .map((w) => ({ id: w.id, name: w.display_name }))
  const zones = zoneChoices(store)
  return (
    <LangProvider lang={lang}>
      <Frame>
        <Figures kpi className="tb-kpis" stats={[
          { art: 'gate', label: lang === 'ro' ? 'Porți de acces' : 'Access gates', value: gates.length },
          { art: 'pin', label: t('acr.th.zones'), value: zones.length },
        ]} />
        <Panel title={t('tb.gate.reader')} sub={t('calm.gate.gates', { n: gates.length, names: gates.map((g) => g.name).join(', ') })} ruled>
          <div data-tour="gate"><GateReader gates={gates} zones={zones} /></div>
        </Panel>
        <SeeAlso store={store} pages={['acreditari', 'oameni']} />
      </Frame>
    </LangProvider>
  )
}

async function Header() {
  const { t } = await getT()
  return <PageHeader section title={t('acr.gate.title')} subtitle={<Lead text={t('acr.gate.sub')}><p>{t('acr.demo')}</p></Lead>} />
}

export default function Poarta() {
  return (
    <div>
      <Suspense fallback={null}>
        <Header />
      </Suspense>
      <Suspense fallback={<PageSkeleton />}>
        <Content />
      </Suspense>
    </div>
  )
}
