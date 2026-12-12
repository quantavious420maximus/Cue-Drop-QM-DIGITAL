import { connection } from 'next/server'
import { Suspense } from 'react'
import { PageHeader } from '../../../components/ds/page'
import { AsideLink, Panel } from '../../../components/ds/panel'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { LangSwitch } from '../../../components/lang-switch'
import { getT } from '../../../lib/i18n/server'
import { pageTitle } from '../../../lib/i18n/titles'
import { currentAccess, requireView } from '../../../lib/session'
import { activeOf } from '../../../twin/active'
import { readStore } from '../../../twin/request'

export async function generateMetadata() {
  return pageTitle('Profil utilizator')
}

async function Profile() {
  await connection()
  const store = await readStore()
  await requireView(store, { page: 'harta' })
  const owner = (await currentAccess())?.kind === 'owner'
  const active = await activeOf(store)
  const { lang, t } = await getT()
  const ro = lang === 'ro'
  return (
    <>
      <PageHeader section title={ro ? 'Profil utilizator' : 'User profile'} subtitle={t(owner ? 'shell.role.owner' : 'shell.role.organizator')} />
      <Panel art="badge" title={t('shell.user.label')}>
        <div className="flex items-center justify-between gap-3"><span>{t('lang.label')}</span><LangSwitch /></div>
        <AsideLink href="/consola/evenimente" title={t('shell.event.label')} sub={active.kind === 'event' ? active.event.name : t('header.testData')} />
        <AsideLink href="/consola/acreditari" title={ro ? 'Acces & Acreditări' : 'Access & Credentials'} sub={ro ? 'Verifică accesul echipei pe zone.' : 'Review staff access by zone.'} />
      </Panel>
    </>
  )
}

export default function UserProfile() {
  return <Suspense fallback={<PageSkeleton />}><Profile /></Suspense>
}
