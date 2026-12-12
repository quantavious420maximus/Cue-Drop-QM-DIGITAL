import Link from 'next/link'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { DeskBack, DeskIcon } from '../../../../components/incident/desk-elements'
import { PageSkeleton } from '../../../../components/ds/skeleton'
import { fanChoiceCounts } from '../../../../domain/incident/fan-choice'
import { incidentOptions } from '../../../../domain/incident/options'
import { getReport } from '../../../../domain/incident/report'
import { listTeamTasks } from '../../../../domain/incident/team'
import { FAN_CHOICES, minutesText, TEAMS } from '../../../../domain/incident/types'
import { showSlotTime } from '../../../../domain/logistica/time'
import { requireView } from '../../../../lib/session'
import { readStore } from '../../../../twin/request'
import { DecideForm } from './forms'
import { pageTitle } from '../../../../lib/i18n/titles'
import { LangProvider } from '../../../../lib/i18n/client'
import { CardIllustration } from '../../../../components/ds/card-art'
import { getT } from '../../../../lib/i18n/server'
import { trSignal as tr } from '../../../../lib/i18n/glossary-signals'
import '../../../../components/incident/incidents.css'

export async function generateMetadata() {
  return pageTitle('Incident')
}

async function Content({ params }: PageProps<'/consola/incident/[id]'>) {
  await connection()
  const id = decodeURIComponent((await params).id)
  const store = await readStore()
  await requireView(store, { page: 'incident', id })
  const report = getReport(store, id)
  if (!report) notFound()
  const slot = store.slots.get(report.slot_id)
  const { lang, t } = await getT()
  const minutes = report.minutes ?? 0
  const heading = (
    <>
      <DeskBack t={t} />
      <header className="id-file-head">
        <CardIllustration art="mic" />
        <div className="id-meta">
          <span className="id-state" data-closed={report.status === 'rezolvat'}>
            <DeskIcon name={report.status === 'rezolvat' ? 'ok' : 'clock'} />
            {t(`inc.st.${report.status}`)}
          </span>
          {slot && <span>{slot.stage} · {t('punct.slot', { from: showSlotTime(slot.starts_at, lang), to: slot.ends_at.slice(11) })}</span>}
        </div>
        <h2 className="id-title">{report.kind === 'anulare' ? t('inc.title.cancel', { act: report.act_name }) :
          t('inc.title.late', { act: report.act_name, time: lang === 'en' ? t('inc.minutes', { n: minutes }) : minutesText(minutes) })}</h2>
        {(report.reason || report.note) && <p className="id-desc">
          {report.reason && t('inc.reason', { reason: t(`inc.reason.${report.reason}`) })}{' '}
          {report.note && t('inc.note', { note: report.note })}
        </p>}
      </header>
    </>
  )

  if (report.status === 'nou') {
    const options = incidentOptions(store, report.id, new Date())
    if (!options.length) return <div className="id-file"><section className="id-main">{heading}<p className="id-exercise">{t('inc.noOptions')}</p></section></div>
    return <LangProvider lang={lang}>
      <DecideForm key={id} reportId={id} mustChoose={report.kind === 'anulare'}
        options={options.map(o => ({ id: o.id, label: tr(lang, o.label), sentence: tr(lang, o.sentence) }))}>
        {heading}
      </DecideForm>
    </LangProvider>
  }

  const counts = fanChoiceCounts(store, report.id)
  const tasks = listTeamTasks(store, { report_id: report.id })
  const done = tasks.filter(task => task.status === 'gata').length
  return (
    <div className="id-layout id-file">
      <section className="id-main">
        {heading}
        {tasks.length > 0 && <>
          <h3 className="id-section-title">{t('inc.teams')} <span>{t('inc.teams.done', { done, n: tasks.length })}</span></h3>
          <progress className="id-progress" aria-label={t('inc.teams')} value={done} max={tasks.length} />
          {TEAMS.map(team => {
            const work = tasks.filter(task => task.team === team)
            return work.length > 0 && <section key={team} className="id-team">
              <h4>{t(`inc.team.${team}`)}</h4>
              <ul>{work.map(task => <li key={task.id}>
                <span>{tr(lang, task.title)}</span>
                <span className="id-state" data-closed={task.status === 'gata'}>
                  <DeskIcon name={task.status === 'gata' ? 'ok' : 'clock'} />{t(`inc.task.${task.status}`)}
                </span>
              </li>)}</ul>
            </section>
          })}
        </>}
      </section>
      <aside className="id-aside">
        {report.decision && <section className="id-details">
          <h3 className="id-section-title">{t('inc.yours')}</h3>
          <p className="id-desc">{tr(lang, report.decision.option_label)}. {t('inc.notified', { n: counts.notified })}</p>
          {tasks.length > 0 && <Link className="id-action" href="/echipa">{t('inc.teamPage')}<DeskIcon name="arrow" /></Link>}
        </section>}
        <section className="id-note">
          <h3>{t('desk.tally')}</h3>
          <dl className="id-facts">
            {FAN_CHOICES.map(k => <div key={k}>
              <dt>{t(`inc.choice.${k}`)}</dt><dd data-testid={`alegeri-${k}`}>{counts[k]}</dd>
            </div>)}
            <div><dt>{t('inc.noChoice')}</dt><dd>{counts.fara_alegere}</dd></div>
          </dl>
          {counts.rambursare > 0 && <p>{t('inc.refunds.a')} <Link className="id-link" href="/consola/suport">{t('sem.src.suport')}</Link>. {t('inc.refunds.b')}</p>}
        </section>
      </aside>
    </div>
  )
}

export default function Incident(props: PageProps<'/consola/incident/[id]'>) {
  return <Suspense fallback={<PageSkeleton />}><Content {...props} /></Suspense>
}
