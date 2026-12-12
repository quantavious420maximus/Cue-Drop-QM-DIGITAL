import { connection } from 'next/server'
import { Suspense } from 'react'
import { PageSkeleton, Skeleton } from '../../../components/ds/skeleton'
import { IncidentDesk } from '../../../components/incident/incident-desk'
import { DeskIcon } from '../../../components/incident/desk-elements'
import { alertItems } from '../../../components/incident/desk-data'
import { countersToday } from '../../../domain/consola/counters'
import { signalsToday } from '../../../domain/consola/signals'
import { taskIdOf } from '../../../domain/consola/signal-groups'
import { daySummaryOf, pickSummaryWriter } from '../../../domain/consola/summary'
import type { Store } from '../../../domain/store'
import { modelNote, withModelTrace } from '../../../lib/claude'
import { getT } from '../../../lib/i18n/server'
import { LangProvider } from '../../../lib/i18n/client'
import { trSignal as tr } from '../../../lib/i18n/glossary-signals'
import { pageTitle } from '../../../lib/i18n/titles'
import { requireView } from '../../../lib/session'
import { readStore } from '../../../twin/request'

export async function generateMetadata() {
  return pageTitle('Incidente & Alerte')
}

// The current priorities are usable while the optional daily summary is written.
async function Brief({ store, now }: { store: Store; now: Date }) {
  const { lang } = await getT()
  const { value: made, trace } = await withModelTrace(async () => daySummaryOf(store, now, pickSummaryWriter()))
  const failed = made.failed ?? trace.failed
  return <>
    <p data-testid="rezumat">{tr(lang, made.text)}</p>
    {failed && <p role="note" data-testid="rezumat-note">{modelNote(lang, failed)}</p>}
  </>
}

async function Content() {
  await connection()
  const store = await readStore()
  await requireView(store, { page: 'harta' })
  const now = new Date()
  const { lang, t } = await getT()
  const signals = signalsToday(store, now)
  const items = alertItems(store, signals, lang, t)
  const counters = countersToday(store, now)
  const daily = [
    { label: t('desk.tasks'), value: signals.filter(s => taskIdOf(s)).length, id: 'sem-kpi-sarcini' },
    { label: t('sem.c.tickets'), value: counters.tickets_sold, id: 'cifra-bilete' },
    { label: t('sem.c.questions'), value: counters.questions, id: 'cifra-intrebari' },
    { label: t('sem.c.offers'), value: counters.offers_accepted, id: 'cifra-oferte' },
    { label: t('sem.c.clips'), value: counters.clips_read, id: 'cifra-clipuri' },
  ]
  return (
    <LangProvider lang={lang}>
      <IncidentDesk mode="alerts" items={items}>
        <section className="id-note">
          <h3><DeskIcon name="lines" />{t('desk.daily')}</h3>
          <Suspense fallback={<Skeleton className="mt-4 h-16" />}><Brief store={store} now={now} /></Suspense>
        </section>
        <details className="id-disclosure">
          <summary>{t('desk.activity')}<DeskIcon name="down" /></summary>
          <dl className="id-facts">{daily.map(c => <div key={c.id}><dt>{c.label}</dt><dd data-testid={c.id}>{c.value}</dd></div>)}</dl>
          <p>{t('sem.today.note')}</p>
        </details>
      </IncidentDesk>
    </LangProvider>
  )
}

export default function AlertsPage() {
  return <Suspense fallback={<PageSkeleton />}><Content /></Suspense>
}
