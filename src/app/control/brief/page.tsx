import { connection } from 'next/server'
import { Suspense } from 'react'
import { BriefView } from '../../../components/control/brief-view'
import { briefFacts, templateBrief } from '../../../domain/control/brief'
import { scopeForAccess } from '../../../domain/control/scope'
import { getT } from '../../../lib/i18n/server'
import { currentAccess, requireView } from '../../../lib/session'
import { readStore } from '../../../twin/request'

export async function generateMetadata() {
  const { t } = await getT()
  return { title: `${t('brief.title')} · Orbit Nibiru` }
}

async function Content() {
  await connection() // the brief is about now
  const store = await readStore()
  await requireView(store, { page: 'control' })
  const { t, lang } = await getT()
  const scope = scopeForAccess(store, await currentAccess(), new Date())
  if (!scope) return <p className="ds-container py-8 text-sm text-ink-3">{t('brief.only')}</p>
  const facts = briefFacts(store, new Date(), scope)
  return <BriefView facts={facts} localText={templateBrief(facts, lang)} />
}

async function Loading() {
  const { t } = await getT()
  return <p className="px-5 py-8 text-sm text-ink-3">{t('brief.loading')}</p>
}

export default function BriefPage() {
  return (
    <Suspense fallback={<Suspense fallback={null}><Loading /></Suspense>}>
      <Content />
    </Suspense>
  )
}
