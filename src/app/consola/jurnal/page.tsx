import { connection } from 'next/server'
import { Suspense } from 'react'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { IncidentDesk } from '../../../components/incident/incident-desk'
import { journalItem } from '../../../components/incident/desk-data'
import { ALL_SCOPE } from '../../../domain/control/scope'
import { incidentRows } from '../../../domain/siguranta/incident-log'
import { requireView } from '../../../lib/session'
import { readStore } from '../../../twin/request'
import { pageTitle } from '../../../lib/i18n/titles'
import { LangProvider } from '../../../lib/i18n/client'
import { getLang } from '../../../lib/i18n/server'

export async function generateMetadata() {
  return pageTitle('Istoric incidente')
}

async function Content() {
  await connection()
  const store = await readStore()
  const now = new Date()
  await requireView(store, { page: 'harta' }, now)
  const lang = await getLang()
  const rows = incidentRows(store, now, ALL_SCOPE)
  return (
    <LangProvider lang={lang}>
      <IncidentDesk mode="log" items={rows.map(row => journalItem(store, row, lang))} />
    </LangProvider>
  )
}

export default function JurnalPage() {
  return <Suspense fallback={<PageSkeleton />}><Content /></Suspense>
}
