import Link from 'next/link'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { LiveBar } from '../../components/live/live-bar'
import { Badge } from '../../components/ui/badge'
import { Button } from '../../components/ui/button'
import { NumRow, Panel, two } from '../../components/ds/panel'
import { listTeamTasks } from '../../domain/incident/team'
import { TEAMS } from '../../domain/incident/types'
import { liveHead } from '../../domain/live/since'
import { hasConsoleMenu } from '../../lib/console-menu'
import { currentAccess, liveIdentity, requireView } from '../../lib/session'
import { readStore } from '../../twin/request'
import { teamTaskAction } from './actions'
import { PageSkeleton } from '../../components/ds/skeleton'
import { Page, PageHeader, StatRow } from '../../components/ds/page'
import { trProgramme } from '../../lib/i18n/glossary-programme'
import { getT } from '../../lib/i18n/server'
import { pageTitle } from '../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Echipa')
}

async function Content() {
  await connection() // new tasks arrive at runtime
  const store = await readStore()
  await requireView(store, { page: 'team' })
  const live = await liveIdentity({ role: 'echipa' })
  const tasks = listTeamTasks(store)
  const organiser = hasConsoleMenu(await currentAccess())
  const { t, lang } = await getT()
  const reportName = (id: string) => store.reports.get(id)?.act_name ?? ''

  return (
    <>
      <LiveBar role={live.role} subject={live.subject} initialSeq={liveHead(store)} />
      {(organiser || tasks.length > 0) && <StatRow kpi stats={(['de_facut', 'preluat', 'gata'] as const).map(status => ({
        art: !organiser ? undefined : status === 'gata' ? 'check' : status === 'preluat' ? 'people' : 'tasks',
        label: t(`ec.status.${status}` as const),
        value: tasks.filter(x => x.status === status).length,
      }))} />}
      {tasks.length === 0 ? (
        <Panel title={t('ec.none')}>
          <p className="ds-subtitle">{t('ec.none.text')}</p>
        </Panel>
      ) : (
        <>
          {TEAMS.map((team) => {
            const mine = tasks.filter((x) => x.team === team)
            if (mine.length === 0) return null
            return (
              <Panel key={team} titleId={`echipa-${team}`} title={<>{t(`ec.team.${team}` as const)} <Badge>{t('ec.count', { done: mine.filter((x) => x.status === 'gata').length, n: mine.length })}</Badge></>}>
                <ul className="ds-numlist">
                  {mine.map((x, i) => (
                    <li key={x.id}>
                      <NumRow
                        n={two(i + 1)}
                        data-done={x.status === 'gata' ? '' : undefined}
                        title={trProgramme(lang, x.title)}
                        sub={
                          <span className="flex flex-wrap items-center gap-2">
                            <Badge tone={x.status === 'gata' ? 'success' : x.status === 'preluat' ? 'accent' : 'warn'}>{t(`ec.status.${x.status}` as const)}</Badge>
                            {x.taken_by && <span>{x.taken_by}</span>}
                            {reportName(x.report_id) && <span>{reportName(x.report_id)}</span>}
                          </span>
                        }
                        end={
                          x.status !== 'gata' ? (
                            <form action={teamTaskAction} className="flex flex-wrap gap-2">
                              <input type="hidden" name="id" value={x.id} />
                              {x.status === 'de_facut' && <Button type="submit" name="to" value="preluat" variant="ghost">{t('ec.take')}</Button>}
                              <Button type="submit" name="to" value="gata">{t('ec.finish')}</Button>
                            </form>
                          ) : undefined
                        }
                      />
                    </li>
                  ))}
                </ul>
              </Panel>
            )
          })}
        </>
      )}
    </>
  )
}

async function Header() {
  const { t } = await getT()
  return <PageHeader section title={t('ec.title')} subtitle={<>{t('ec.sub')} <Link className="ds-link" href="/program">{t('ec.programme')}</Link></>} />
}

export default function Echipa() {
  return (
    <Page width="page" className="ds-tpage">
      <Suspense fallback={null}>
        <Header />
      </Suspense>
      <Suspense fallback={<PageSkeleton />}>
        <Content />
      </Suspense>
    </Page>
  )
}
