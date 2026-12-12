import Link from 'next/link'
import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import { connection } from 'next/server'
import { Suspense } from 'react'
import '../../../../components/console/titanium-b.css'
import { AddPerson } from '../../../../components/oameni/add-person'
import { CopyLink } from '../../../../components/oameni/copy-link'
import { ImportPanel } from '../../../../components/oameni/import-panel'
import { DefList, Notice, PageHeader } from '../../../../components/ds/page'
import { PageSkeleton } from '../../../../components/ds/skeleton'
import { DetailsForm } from '../../../../components/evenimente/details-form'
import { whenText } from '../../../../components/evenimente/dates'
import { ReadinessPanel } from '../../../../components/evenimente/readiness-panel'
import { Stepper } from '../../../../components/evenimente/stepper'
import { SwitchForm } from '../../../../components/evenimente/switch-form'
import { Badge } from '../../../../components/ui/badge'
import { Button, ButtonLink } from '../../../../components/ui/button'
import { Card } from '../../../../components/ui/card'
import { field } from '../../../../components/ui/field'
import { Table, Td, Th } from '../../../../components/ui/table'
import { mayManageEvents, stepReached } from '../../../../domain/evenimente/events'
import { readiness } from '../../../../domain/evenimente/ready'
import { sampleCsv } from '../../../../domain/evenimente/sample'
import { eventStore, structureOf } from '../../../../domain/evenimente/scoped'
import { isStep, type EventRecord, type Step } from '../../../../domain/evenimente/types'
import { invitationRows } from '../../../../domain/oameni/invitations'
import { peopleScope } from '../../../../domain/oameni/scope'
import { oameniState } from '../../../../domain/oameni/state'
import { freePosts } from '../../../../domain/oameni/view'
import { TEMPLATES } from '../../../../domain/structura/builder/templates'
import { inviteLinks, originOf } from '../../../../lib/invite-links'
import { LangProvider } from '../../../../lib/i18n/client'
import { formatDate, formatTime, type Lang } from '../../../../lib/i18n/lang'
import { getT } from '../../../../lib/i18n/server'
import { pageTitle } from '../../../../lib/i18n/titles'
import { currentAccess } from '../../../../lib/session'
import { activeOf } from '../../../../twin/active'
import { readStore } from '../../../../twin/request'
import { chooseTemplateAction, finishAction, inviteAllAction, saveDetailsAction } from '../actions'

export async function generateMetadata() {
  return pageTitle('Eveniment')
}

const one = (v: string | string[] | undefined): string => (typeof v === 'string' ? v : '')
const when = (lang: Lang, iso: string): string => `${formatDate(lang, iso)}, ${formatTime(lang, iso)}`
const INVITE_TONE = { trimisa: 'warn', acceptata: 'success', expirata: 'neutral', revocata: 'error' } as const
const LIST_ID = 'ev-free-posts'

async function Content({ params, searchParams }: { params: PageProps<'/consola/evenimente/[id]'>['params']; searchParams: PageProps<'/consola/evenimente/[id]'>['searchParams'] }) {
  await connection() // the list changes with every person who comes in
  const real = await readStore()
  const access = await currentAccess()
  if (!mayManageEvents(access)) notFound()
  const { id } = await params
  const event = real.evenimente.get(id)
  const view = event ? eventStore(real, id) : null
  if (!event || !view) notFound()
  const query = await searchParams
  const asked = Number(one(query.pas))
  const hasTemplate = event.template !== null
  // the steps after the template need one: asking for them before gives the template step, with the reason
  const step: Step | null = isStep(asked) ? (asked >= 3 && !hasTemplate ? 2 : asked) : null
  const codes = one(query.e) === '' ? [] : one(query.e).split(',')
  const wrongOrder = isStep(asked) && asked >= 3 && !hasTemplate
  const { t, lang } = await getT()
  const now = new Date()
  const active = await activeOf(real)
  const isActive = active.kind === 'event' && active.event.id === id
  const scope = peopleScope(view, access, now)
  const r = readiness(view, now)
  const state = oameniState(view)
  const onPost = state.people.filter((p) => p.post_id !== null && p.revoked_at === null).length
  const templateName = event.template ? t(`ev.tpl.${event.template}.name` as 'ev.tpl.conferinta.name') : null
  const base = `/consola/evenimente/${id}`

  const values = { name: one(query.name) || event.name, starts_on: one(query.starts_on) || event.starts_on, ends_on: one(query.ends_on) || event.ends_on, venue: one(query.venue) || event.venue }

  return (
    <LangProvider lang={lang}>
      <div className="grid gap-6">
        <PageHeader
          title={event.name}
          subtitle={`${whenText(t, lang, event)} · ${event.venue}`}
          action={
            <span className="inline-flex flex-wrap items-center gap-2">
              <Badge tone="warn" data-testid="event-status">
                {t('ev.status.pregatire')}
              </Badge>
              {isActive ? <Badge tone="accent">{t('ev.active')}</Badge> : <SwitchForm event={id} to={base} variant={event.setup_done_at ? 'primary' : 'ghost'} testId="event-open">{t('ev.open.event')}</SwitchForm>}
            </span>
          }
          breadcrumb={
            <Link className="ds-link" href="/consola/evenimente">
              {t('ev.title')}
            </Link>
          }
        />
        <Stepper t={t} id={id} current={step} hasTemplate={hasTemplate} />

        {step === 1 && (
          <Card className="grid gap-4" data-testid="step-panel-1">
            <p className="ds-eyebrow">{t('ev.step.of', { n: 1 })}</p>
            <h2 className="ds-section-title">{t('ev.s1.title')}</h2>
            <p className="ds-body">{t('ev.s1.body')}</p>
            <DetailsForm t={t} action={saveDetailsAction} id={id} values={values} codes={codes} submit={t('ev.f.save')} />
          </Card>
        )}

        {step === 2 && (
          <Card className="grid gap-4" data-testid="step-panel-2">
            <p className="ds-eyebrow">{t('ev.step.of', { n: 2 })}</p>
            <h2 className="ds-section-title">{t('ev.s2.title')}</h2>
            <p className="ds-body">{t('ev.s2.body')}</p>
            {(codes.length > 0 || wrongOrder) && (
              <Notice tone="scarlet" role="alert" data-testid="event-errors">
                {(wrongOrder ? ['NO_TEMPLATE', ...codes] : codes).map((c) => (
                  <p key={c}>{t(`ev.e.${c}` as 'ev.e.UNKNOWN')}</p>
                ))}
              </Notice>
            )}
            {onPost > 0 && <Notice tone="warn">{t('ev.s2.locked')}</Notice>}
            <form action={chooseTemplateAction} className="grid gap-3">
              <input type="hidden" name="id" value={id} />
              <div className="grid gap-3 md:grid-cols-2">
                {TEMPLATES.map((tp) => {
                  const s = structureOf(tp.id)
                  return (
                    <label key={tp.id} className="ds-card grid cursor-pointer content-start gap-1 p-4" data-testid={`template-${tp.id}`}>
                      <span className="inline-flex items-center gap-2">
                        <input type="radio" name="template" value={tp.id} defaultChecked={event.template === tp.id} disabled={onPost > 0 && event.template !== tp.id} required />
                        <span className="ds-title">{t(`ev.tpl.${tp.id}.name` as 'ev.tpl.conferinta.name')}</span>
                        {event.template === tp.id && <Badge tone="accent">{t('ev.s2.chosen')}</Badge>}
                      </span>
                      <span className="ds-body">{t(`ev.tpl.${tp.id}.blurb` as 'ev.tpl.conferinta.blurb')}</span>
                      <span className="ds-subtitle">{t('ev.s2.counts', { departments: s.departments.size, posts: s.posts.size, places: s.workPoints.size })}</span>
                    </label>
                  )
                })}
              </div>
              <div>
                <Button type="submit" data-testid="template-submit">
                  {t('ev.s2.use')}
                </Button>
              </div>
            </form>
          </Card>
        )}

        {step === 3 && scope && (
          <Card className="grid gap-4" data-testid="step-panel-3">
            <p className="ds-eyebrow">{t('ev.step.of', { n: 3 })}</p>
            <h2 className="ds-section-title">{t('ev.s3.title')}</h2>
            <p className="ds-body">{t('ev.s3.body')}</p>
            <p className="ds-body" data-testid="people-count">
              {state.people.length === 0 ? t('ev.s3.none') : t('ev.s3.count', { people: state.people.length, onpost: onPost })}
            </p>
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="grid content-start gap-3">
                <h3 className="ds-section-title">{t('oam.imp.title')}</h3>
                <ImportPanel eventId={id} sample={sampleCsv(view, lang)} />
              </div>
              <div className="grid content-start gap-3">
                <h3 className="ds-section-title">{t('oam.add.title')}</h3>
                <AddPerson listId={LIST_ID} eventId={id} />
              </div>
            </div>
            <datalist id={LIST_ID}>
              {freePosts(view, scope, null).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}, {p.point}
                </option>
              ))}
            </datalist>
            <div className="flex flex-wrap items-center gap-3">
              <SwitchForm event={id} to="/consola/oameni" variant="ghost" testId="open-people">
                {t('ev.s3.manage')}
              </SwitchForm>
              <ButtonLink href={`${base}?pas=4`} data-testid="to-step-4">
                {t('ev.next')}
              </ButtonLink>
            </div>
          </Card>
        )}

        {step === 4 && scope && (
          <Step4 t={t} lang={lang} id={id} view={view} scope={scope} now={now} query={query} />
        )}

        {step === 5 && (
          <Card className="grid gap-4" data-testid="step-panel-5">
            <p className="ds-eyebrow">{t('ev.step.of', { n: 5 })}</p>
            <h2 className="ds-section-title">{t('ev.s5.title')}</h2>
            <p className="ds-body">{t('ev.s5.body')}</p>
            {codes.length > 0 && (
              <Notice tone="scarlet" role="alert">
                {codes.map((c) => (
                  <p key={c}>{t(`ev.e.${c}` as 'ev.e.UNKNOWN')}</p>
                ))}
              </Notice>
            )}
            <Details t={t} lang={lang} event={event} templateName={templateName} />
            <ReadinessPanel t={t} r={r} eventId={id} hasStructure={hasTemplate} />
            {event.setup_done_at ? (
              <Notice tone="ok" data-testid="setup-done">
                {t('ev.s5.done', { when: when(lang, event.setup_done_at) })}
              </Notice>
            ) : (
              <form action={finishAction}>
                <input type="hidden" name="id" value={id} />
                <Button type="submit" data-testid="finish">
                  {t('ev.s5.finish')}
                </Button>
              </form>
            )}
          </Card>
        )}

        {step === null && (
          <>
            <Card className="grid gap-4" data-testid="event-home">
              <Details t={t} lang={lang} event={event} templateName={templateName} />
              <div className="flex flex-wrap items-center gap-3">
                <ButtonLink href={`${base}?pas=${event.setup_done_at ? 5 : stepReached(event)}`} data-testid="wizard-link">
                  {event.setup_done_at ? t('ev.home.wizard') : t('ev.continue')}
                </ButtonLink>
                <ButtonLink variant="ghost" href={`${base}?pas=1`}>
                  {t('ev.home.edit')}
                </ButtonLink>
                {hasTemplate && (
                  <details className="tb-more basis-full" data-testid="home-more">
                    <summary>{t('calm.ev.more')}</summary>
                    <div className="flex flex-wrap items-center gap-3">
                    <Link className="ds-link" href={`${base}/structura`} data-testid="home-structure">
                      {t('ev.home.structure')}
                    </Link>
                    <SwitchForm event={id} to="/consola/oameni" variant="ghost" testId="home-people">
                      {t('ev.home.people')}
                    </SwitchForm>
                    <SwitchForm event={id} to="/consola/acreditari" variant="ghost">
                      {t('ev.home.acr')}
                    </SwitchForm>
                    </div>
                  </details>
                )}
              </div>
            </Card>
            <section aria-labelledby="gata" className="grid gap-3">
              <h2 id="gata" className="ds-section-title">
                {t('ev.ready.title')}
              </h2>
              <ReadinessPanel t={t} r={r} eventId={id} hasStructure={hasTemplate} />
            </section>
          </>
        )}
      </div>
    </LangProvider>
  )
}

function Details({ t, lang, event, templateName }: { t: Parameters<typeof whenText>[0]; lang: Lang; event: EventRecord; templateName: string | null }) {
  return (
    <DefList
      items={[
        { term: t('ev.f.name'), value: event.name },
        { term: `${t('ev.f.start')} / ${t('ev.f.end')}`, value: whenText(t, lang, event) },
        { term: t('ev.f.venue'), value: event.venue },
        { term: t('ev.step.2'), value: templateName ?? t('ev.template.none') },
      ]}
    />
  )
}

async function Step4({ t, lang, id, view, scope, now, query }: { t: Parameters<typeof whenText>[0]; lang: Lang; id: string; view: NonNullable<ReturnType<typeof eventStore>>; scope: NonNullable<ReturnType<typeof peopleScope>>; now: Date; query: Record<string, string | string[] | undefined> }) {
  const rows = invitationRows(view, scope, now)
  const links = await inviteLinks(view, rows, originOf(await headers()))
  const state = oameniState(view)
  const waiting = state.people.filter((p) => p.revoked_at === null && p.post_id !== null && !rows.some((x) => x.person_id === p.id && x.open)).length
  const sent = one(query.sent)
  const codes = one(query.e) === '' ? [] : one(query.e).split(',')
  return (
    <Card className="grid gap-4" data-testid="step-panel-4">
      <p className="ds-eyebrow">{t('ev.step.of', { n: 4 })}</p>
      <h2 className="ds-section-title">{t('ev.s4.title')}</h2>
      <p className="ds-body">{t('ev.s4.body')}</p>
      {codes.length > 0 && (
        <Notice tone="scarlet" role="alert">
          {codes.map((c) => (
            <p key={c}>{t(`ev.e.${c}` as 'ev.e.UNKNOWN')}</p>
          ))}
        </Notice>
      )}
      {sent !== '' && (
        <Notice tone={one(query.refused) === '0' ? 'ok' : 'warn'} role="status" data-testid="invite-result">
          {t('ev.s4.result', { sent, refused: one(query.refused) })} {one(query.why) !== '' && t('ev.s4.result.why', { why: t(`oam.e.${one(query.why)}` as 'oam.e.UNKNOWN') })}
        </Notice>
      )}
      <p className="ds-body">{waiting > 0 ? t('ev.s4.waiting', { n: waiting }) : t('ev.s4.nowaiting')}</p>
      <form action={inviteAllAction} className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="id" value={id} />
        <label className="grid gap-1">
          <span className="ds-subtitle">{t('ev.s4.hours')}</span>
          <select name="hours" defaultValue="24" className={field}>
            <option value="24">{t('ev.s4.hours.24')}</option>
            <option value="48">{t('ev.s4.hours.48')}</option>
          </select>
        </label>
        <Button type="submit" data-testid="invite-all">
          {t('ev.s4.all')}
        </Button>
      </form>
      {rows.length === 0 ? (
        <p className="ds-body" data-testid="invitations-empty">
          {t('ev.s4.none')}
        </p>
      ) : (
        <>
          <p className="ds-subtitle">{t('ev.s4.open.hint')}</p>
          <Table aria-label={t('ev.s4.title')} data-testid="invitations-table">
            <thead>
              <tr>
                <Th>{t('oam.inv.th.person')}</Th>
                <Th>{t('oam.inv.th.post')}</Th>
                <Th>{t('oam.inv.th.until')}</Th>
                <Th>{t('oam.inv.th.state')}</Th>
                <Th>{t('oam.inv.th.link')}</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const link = links.get(row.id)
                return (
                  <tr key={row.id} data-state={row.state}>
                    <Td role="primary">{row.person}</Td>
                    <Td role="meta">
                      {row.post}
                      <span className="ds-subtitle block">{row.post_id}</span>
                    </Td>
                    <Td role="meta" labelled>{when(lang, row.expires_at)}</Td>
                    <Td role="value">
                      <Badge tone={INVITE_TONE[row.state]}>{t(`oam.inv.st.${row.state}`)}</Badge>
                      {row.accepted_at && <span className="ds-subtitle block">{t('oam.inv.accepted', { time: when(lang, row.accepted_at) })}</span>}
                    </Td>
                    <Td role="action">
                      {link && (
                        <span className="inline-flex flex-wrap items-center gap-2">
                          <CopyLink path={link.path} />
                          <a className="ds-link" href={link.path} target="_blank" rel="noreferrer" data-testid="open-invite-link">
                            {t('ev.s4.open')}
                          </a>
                          {link.svg && (
                            <details>
                              <summary className="ds-link cursor-pointer">{t('oam.inv.qr')}</summary>
                              <div role="img" aria-label={t('oam.inv.qr.label', { name: row.person })} className="mt-2 w-full max-w-[12rem] rounded-xl bg-white p-2 [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: link.svg }} />
                            </details>
                          )}
                        </span>
                      )}
                    </Td>
                  </tr>
                )
              })}
            </tbody>
          </Table>
        </>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Link className="ds-link" href={`/consola/evenimente/${id}?pas=3`}>
          {t('ev.back')}
        </Link>
        <ButtonLink href={`/consola/evenimente/${id}?pas=5`} data-testid="to-step-5">
          {t('ev.next')}
        </ButtonLink>
      </div>
    </Card>
  )
}

export default function Eveniment({ params, searchParams }: PageProps<'/consola/evenimente/[id]'>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  )
}
