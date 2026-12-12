import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { PrintButton } from '../../../../components/bani/print-button'
import { PageSkeleton } from '../../../../components/ds/skeleton'
import { journalItem } from '../../../../components/incident/desk-data'
import { DeskBack, DeskIcon, LogFacts, LogState, SeverityMark } from '../../../../components/incident/desk-elements'
import { CardIllustration } from '../../../../components/ds/card-art'
import { logHref } from '../../../../components/incident/desk-model'
import { ALL_SCOPE } from '../../../../domain/control/scope'
import { incidentLog } from '../../../../domain/siguranta/incident-log'
import { requireView } from '../../../../lib/session'
import { readStore } from '../../../../twin/request'
import { pageTitle } from '../../../../lib/i18n/titles'
import { getT } from '../../../../lib/i18n/server'
import { formatDate } from '../../../../lib/i18n/lang'
import { trSignal as tr } from '../../../../lib/i18n/glossary-signals'
import '../../../../components/incident/incidents.css'

export async function generateMetadata() {
  return pageTitle('Jurnal de incident')
}

async function Content({ params, searchParams }: PageProps<'/consola/jurnal/[cheie]'>) {
  await connection()
  const { cheie } = await params
  const { start } = await searchParams
  const store = await readStore()
  const now = new Date()
  await requireView(store, { page: 'harta' }, now)
  const r = incidentLog(store, now, ALL_SCOPE, decodeURIComponent(cheie), typeof start === 'string' ? start : undefined)
  if (!r.ok) notFound()
  const log = r.value
  const { lang, t } = await getT()
  const row = journalItem(store, log, lang)
  const dates = new Set(log.entries.map(e => e.at.slice(0, 10)))
  return (
    <div data-testid="jurnal-incident" className="id-layout id-file">
      <section className="id-main">
        <DeskBack history t={t} />
        <header className="id-file-head">
          <CardIllustration art={row.art} />
          <div className="id-meta"><SeverityMark level={log.severity} t={t} /><LogState row={row} t={t} /></div>
          <h2 className="id-title">{row.heading}</h2>
          <p className="id-location"><DeskIcon name="pin" />{row.metric} · {formatDate(lang, log.opened_at, 'UTC')}</p>
        </header>
        {row.exercise && <p className="id-exercise">{t('jrn.exercise.note')}</p>}
        <h3 className="id-section-title">{t('desk.time')}</h3>
        <ol className="id-timeline">
          {log.entries.map((e, i) => (
            <li key={e.at + '-' + i} data-kind={e.kind}>
              <time dateTime={e.at}>{dates.size > 1 && <span>{formatDate(lang, e.at, 'UTC')}</span>}{e.at.slice(11, 19)}</time>
              <div>
                <details className="id-step">
                  <summary>
                    <span>
                      <span className="id-event">
                        <strong>{tr(lang, e.kind_label)}</strong>
                        {e.mode && <span className="id-response" data-mode={e.mode}>{t(e.mode === 'simulat' ? 'jrn.simulated' : 'jrn.real')}</span>}
                      </span>
                      <span className="id-author">{tr(lang, e.who)}</span>
                    </span>
                    <DeskIcon name="down" />
                  </summary>
                  <p className="id-text">{tr(lang, e.text)}</p>
                </details>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <aside className="id-aside">
        <div className="id-details">
          <h3 className="id-section-title">{t('desk.incident')}</h3>
          <LogFacts row={row} lang={lang} t={t} />
          <a className="id-action no-print" href={logHref(log, true)} download data-testid="jurnal-csv">{t('desk.export')}<DeskIcon name="download" /></a>
          <PrintButton />
        </div>
        <details className="id-disclosure no-print">
          <summary>{t('desk.records')}<DeskIcon name="down" /></summary>
          <p>{t(log.kind === 'evacuare' ? 'jrn.note.evac' : 'jrn.note')}</p>
        </details>
      </aside>
    </div>
  )
}

export default function JurnalIncident(props: PageProps<'/consola/jurnal/[cheie]'>) {
  return <Suspense fallback={<PageSkeleton />}><Content {...props} /></Suspense>
}
