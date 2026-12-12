import { CardIllustration } from '../../../components/ds/card-art'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { Notice, PageHeader } from '../../../components/ds/page'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { whenText } from '../../../components/evenimente/dates'
import { SwitchForm } from '../../../components/evenimente/switch-form'
import { Badge } from '../../../components/ui/badge'
import { ButtonLink } from '../../../components/ui/button'
import { Lead, SeeAlso } from '../../../components/console/calm'
import { Frame, Panel } from '../../../components/console/titanium'
import { listEvents, mayManageEvents, stepReached } from '../../../domain/evenimente/events'
import { readiness } from '../../../domain/evenimente/ready'
import { eventStore } from '../../../domain/evenimente/scoped'
import { MAX_EVENTS } from '../../../domain/evenimente/types'
import { LangProvider } from '../../../lib/i18n/client'
import { getT } from '../../../lib/i18n/server'
import { pageTitle } from '../../../lib/i18n/titles'
import { currentAccess } from '../../../lib/session'
import { activeOf } from '../../../twin/active'
import { readStore } from '../../../twin/request'

export async function generateMetadata() {
  return pageTitle('Evenimente')
}

async function Content() {
  await connection() // the active event is the one of this browser, and the counts change with every person
  const real = await readStore()
  if (!mayManageEvents(await currentAccess())) notFound()
  const { t, lang } = await getT()
  const now = new Date()
  const active = await activeOf(real)
  const events = listEvents(real)
  const demoActive = active.kind === 'demo'
  return (
    <LangProvider lang={lang}>
      <Frame>
        <PageHeader
          title={t('ev.title')}
          subtitle={<Lead text={t('ev.sub')} />}
          action={
            events.length < MAX_EVENTS ? (
              <ButtonLink href="/consola/evenimente/nou" data-testid="event-new">
                {t('ev.new')}
              </ButtonLink>
            ) : undefined
          }
        />
        {events.length >= MAX_EVENTS && <Notice tone="neutral">{t('ev.new.limit')}</Notice>}

        <Panel title={t('tb.ev.list')}>
        <div className="orbit-grid">
        <div className="tb-item orbit-event" data-testid="event-card" data-id="demo" data-active={demoActive ? 'true' : 'false'}>
          <span className="orbit-visual"><CardIllustration art="mic" /></span>
          <div className="tb-item-title">
            <h3>{t('ev.demo.name')}</h3>
            {demoActive && <Badge tone="accent">{t('ev.active')}</Badge>}
          </div>
          <Lead text={t('ev.demo.detail')} more={t('cn.details')} />
          {!demoActive && (
            <div>
              <SwitchForm event="demo" to="/consola/evenimente" testId="open-demo">
                {t('ev.open.demo')}
              </SwitchForm>
            </div>
          )}
        </div>

        {events.map((e) => {
          const view = eventStore(real, e.id)
          const r = view ? readiness(view, now, 0) : null
          const isActive = active.kind === 'event' && active.event.id === e.id
          return (
            <div key={e.id} className="tb-item orbit-event" data-testid="event-card" data-id={e.id} data-active={isActive ? 'true' : 'false'}>
              <span className="orbit-visual"><CardIllustration art="ticket" /></span>
              <div className="tb-item-title">
                <h3>{e.name}</h3>
                <Badge tone="warn">{t('ev.status.pregatire')}</Badge>
                {isActive && <Badge tone="accent">{t('ev.active')}</Badge>}
              </div>
              <p className="ds-body">
                {whenText(t, lang, e)} · {e.venue}
              </p>
              <p className="ds-subtitle">{e.template ? t('ev.template', { name: t(`ev.tpl.${e.template}.name` as 'ev.tpl.conferinta.name') }) : t('ev.template.none')}</p>
              <p className="ds-subtitle" data-testid="event-summary">
                {!r || r.posts_total === 0 ? t('ev.sum.nostruct') : r.ready ? t('ev.sum.ready') : t('ev.sum.missing', { empty: r.posts_empty, waiting: r.not_entered.length, heads: r.departments_without_head.length })}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                {/* one primary: finishing the set-up while it is unfinished, opening the event once it is done */}
                {isActive ? (
                  <ButtonLink href={`/consola/evenimente/${e.id}`} variant={e.setup_done_at ? 'primary' : 'ghost'} data-testid="event-details-link">
                    {t('ev.open.event')}
                  </ButtonLink>
                ) : (
                  <SwitchForm event={e.id} to={`/consola/evenimente/${e.id}`} variant={e.setup_done_at ? 'primary' : 'ghost'} testId="open-event">
                    {t('ev.open.event')}
                  </SwitchForm>
                )}
                <ButtonLink variant={e.setup_done_at ? 'ghost' : 'primary'} href={`/consola/evenimente/${e.id}?pas=${e.setup_done_at ? 5 : stepReached(e)}`}>
                  {t('ev.continue')}
                </ButtonLink>
              </div>
            </div>
          )
        })}
        </div>
        </Panel>
        <SeeAlso store={real} pages={['oameni', 'acreditari', 'structura']} />
      </Frame>
    </LangProvider>
  )
}

export default function Evenimente() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content />
    </Suspense>
  )
}
