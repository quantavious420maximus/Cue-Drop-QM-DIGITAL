import { connection } from 'next/server'
import { Suspense } from 'react'
import { LiveBar } from '../../components/live/live-bar'
import { Badge } from '../../components/ui/badge'
import { Panel } from '../../components/ds/panel'
import { programmeDays } from '../../domain/incident/programme'
import { liveHead } from '../../domain/live/since'
import { showDateIn } from '../../domain/suport/templates'
import { getT } from '../../lib/i18n/server'
import { DayPicker } from './day-picker'
import { hasConsoleMenu } from '../../lib/console-menu'
import { currentAccess, liveIdentity } from '../../lib/session'
import { readStore } from '../../twin/request'
import { AnnouncementBanner } from '../../components/live/announcement-banner'
import { PageSkeleton } from '../../components/ds/skeleton'
import { Intro, Page, PageHeader } from '../../components/ds/page'
import { pageTitle } from '../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Program')
}

async function Content() {
  await connection() // the programme changes while the festival is being prepared
  const store = await readStore()
  const live = await liveIdentity({ role: 'client' })
  const { t, lang } = await getT()
  const days = programmeDays(store)
  const organiser = hasConsoleMenu(await currentAccess())
  const panels = days.map(d => (
    <Panel key={d.day} title={showDateIn(lang, d.day)} action={<Badge>{t('pg.prog.demoDay')}</Badge>}>
      <div className="ds-stages">
        {d.stages.map((st) => (
          <div key={st.stage} className="ds-stage">
            <p className="ds-stage-name">{st.stage}</p>
            <ul className="ds-stage-slots">
              {st.slots.map((s) => (
                <li key={s.id} className="ds-slot" data-status={s.status} data-testid={`slot-${s.id}`}>
                  <p className="ds-slot-time" aria-label={t('pg.prog.range', { from: s.start, to: s.end })}>{s.start} - {s.end}</p>
                  <p className="ds-slot-act">
                    <span>{s.act}</span>
                    <span className="sr-only" data-testid="slot-demo"> {t('pg.prog.demo')}</span>
                    {s.status === 'modificat' && <Badge tone="warn">{t('pg.prog.changed')}</Badge>}
                    {s.status === 'anulat' && <Badge tone="error">{t('pg.prog.cancelled')}</Badge>}
                  </p>
                  {s.note && <p className="ds-slot-note">{s.note}</p>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Panel>
  ))
  return (
    <>
      <AnnouncementBanner />
      <LiveBar role={live.role} subject={live.subject} initialSeq={liveHead(store)} />
      {days.length === 0 && <p className="ds-subtitle">{t('pg.prog.empty')}</p>}
      {days.length > 1 && organiser ? <DayPicker days={days.map((d, i) => ({
        id: d.day,
        date: showDateIn(lang, d.day),
        count: d.stages.reduce((n, st) => n + st.slots.filter(slot => slot.status !== 'anulat').length, 0),
        panel: panels[i],
      }))} /> : panels}
    </>
  )
}

export default async function Program() {
  const { t } = await getT()
  return (
    <Page width="page" className="ds-tpage">
      <PageHeader section title={t('pg.prog.title')} subtitle={<Intro text={t('pg.prog.sub')} more={t('calm.about')} />} />
      <Suspense fallback={<PageSkeleton />}>
        <Content />
      </Suspense>
    </Page>
  )
}
