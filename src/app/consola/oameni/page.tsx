import Link from 'next/link'
import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { AddPeople } from '../../../components/oameni/add-people'
import { CopyLink } from '../../../components/oameni/copy-link'
import { PersonActions } from '../../../components/oameni/person-actions'
import { Notice, PageHeader } from '../../../components/ds/page'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { Figures, Lead, SeeAlso } from '../../../components/console/calm'
import { Frame, Panel } from '../../../components/console/titanium'
import { Badge } from '../../../components/ui/badge'
import { Button, ButtonLink } from '../../../components/ui/button'
import { field } from '../../../components/ui/field'
import { Table, Td, Th } from '../../../components/ui/table'
import { invitationRows, type Issuer } from '../../../domain/oameni/invitations'
import { sampleCsv } from '../../../domain/evenimente/sample'
import { peopleScope } from '../../../domain/oameni/scope'
import { PERSON_STATUSES, type PersonStatus } from '../../../domain/oameni/types'
import { freePosts, listPeople, type StatusFilter } from '../../../domain/oameni/view'
import { inviteLinks, originOf, QR_ON_PAGE } from '../../../lib/invite-links'
import { LangProvider } from '../../../lib/i18n/client'
import { formatDate, formatTime, type Lang } from '../../../lib/i18n/lang'
import { getT } from '../../../lib/i18n/server'
import type { TFn } from '../../../lib/i18n'
import { pageTitle } from '../../../lib/i18n/titles'
import { currentAccess, requireView } from '../../../lib/session'
import { pageStore } from '../../../twin/active'
import { readStore } from '../../../twin/request'

export async function generateMetadata() {
  return pageTitle('Oameni')
}

const TONE: Record<StatusFilter, 'neutral' | 'accent' | 'success' | 'error' | 'warn'> = { fara_post: 'neutral', pe_post: 'accent', invitat: 'warn', activ: 'success', revocat: 'error', demo: 'neutral' }
const INVITE_TONE = { trimisa: 'warn', acceptata: 'success', expirata: 'neutral', revocata: 'error' } as const
const LIST_ID = 'oam-free-posts'

const one = (v: string | string[] | undefined): string => (typeof v === 'string' ? v : '')
const when = (lang: Lang, iso: string): string => `${formatDate(lang, iso)}, ${formatTime(lang, iso)}`

const issuerText = (t: TFn, i: Issuer): string => (i.kind === 'post' ? t('oam.inv.by.post', { title: i.title, holder: i.holder }) : t(`oam.inv.by.${i.kind}`))

async function Content({ searchParams }: { searchParams: PageProps<'/consola/oameni'>['searchParams'] }) {
  await connection() // people and invitations change with every action
  const { store, event } = await pageStore(await readStore())
  await requireView(store, { page: 'oameni' })
  const now = new Date()
  const scope = peopleScope(store, await currentAccess(), now)
  if (!scope) notFound()
  const { lang, t } = await getT()
  const query = await searchParams
  const q = one(query.q)
  const dep = one(query.dep)
  const st = event !== null && one(query.st) === 'demo' ? '' : one(query.st)
  // a prepared event has no invented holders to show: the „demo” list and its filter are the demo event's alone
  const page = Number(one(query.p)) || 1
  // a first visit (no filter sent yet) with nobody brought in by the organiser shows the invented holders, so the page is never empty in the demo
  const firstVisit = Object.keys(query).length === 0
  const real = firstVisit && event === null ? listPeople(store, scope, { q: '', department: '', status: '', demo: false, page: 1 }, now).counts : null
  const nobodyYet = real !== null && PERSON_STATUSES.reduce((n, s) => n + real[s], 0) === 0
  const demo = event === null && (one(query.demo) === '1' || nobodyYet)
  const view = listPeople(store, scope, { q, department: dep, status: st, demo, page }, now)
  const free = freePosts(store, scope, dep && store.departments.has(dep) ? dep : null)
  const invitations = invitationRows(store, scope, now)
  const people = PERSON_STATUSES.reduce((n, s) => n + view.counts[s], 0)

  // the links of the open invitations: the same signed token the QR codes of `/qr` use, drawn for the moment of the page
  const links = await inviteLinks(store, invitations, originOf(await headers()))

  const filtered = q !== '' || dep !== '' || st !== '' || demo

  const params = (extra: Record<string, string>): string => {
    const p = new URLSearchParams()
    if (q) p.set('q', q)
    if (dep) p.set('dep', dep)
    if (st) p.set('st', st)
    if (demo) p.set('demo', '1')
    for (const [k, v] of Object.entries(extra)) p.set(k, v)
    return p.toString()
  }

  return (
    <LangProvider lang={lang}>
      <Frame data-tour="people">
        {event && (
          <Notice tone="brand" data-testid="oam-event-note">
            {t('ev.oam.note', { name: event.name })}
          </Notice>
        )}

        <Figures
          kpi className="tb-kpis"
          stats={[
            { art: 'people', label: t('oam.k.people'), value: people, detail: t('calm.oam.people.d', { free: view.counts.fara_post, onpost: view.counts.pe_post, revoked: view.counts.revocat }) },
            { art: 'chat', label: t('oam.k.invited'), value: view.counts.invitat, detail: t('oam.k.invited.d') },
            { art: 'badge', label: t('oam.k.active'), value: view.counts.activ, detail: t('oam.k.active.d') },
            { art: 'tasks', label: t('oam.k.posts'), value: view.free_posts, detail: t('oam.k.posts.d', { n: view.demo_posts }) },
          ]}
        />

        <Panel
          titleId="lista"
          title={t('tb.oam.list')}
          sub={
            <>
              {scope.all ? t('oam.scope.all') : t('oam.scope.dept')}{' '}
              <a className="ds-link" href={`/consola/export/oameni/oameni${event ? `?eveniment=${event.id}` : ''}`} download data-testid="people-csv" title={t('oam.export.note')}>
                {t('oam.export')}
              </a>
            </>
          }
        >
          <form method="get" role="search" className="tb-tools">
            <label>
              <span>{t('oam.f.q')}</span>
              <input name="q" defaultValue={q} placeholder={t('oam.f.q.ph')} className={`${field} sm:min-w-[16rem]`} />
            </label>
            <Button type="submit" variant="ghost">{t('oam.f.apply')}</Button>
            {filtered && (
              <ButtonLink variant="ghost" href="/consola/oameni">
                {t('oam.f.reset')}
              </ButtonLink>
            )}
            <details className="tb-more basis-full" open={dep !== '' || st !== '' || demo} data-testid="people-filters">
              <summary>{t('calm.filters')}</summary>
              <div className="tb-tools">
                <label>
                  <span>{t('oam.f.dept')}</span>
                  <select name="dep" defaultValue={dep} className={field}>
                    <option value="">{t('oam.f.all')}</option>
                    {view.departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.code} · {d.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>{t('oam.f.status')}</span>
                  <select name="st" defaultValue={st} className={field}>
                    <option value="">{t('oam.f.all')}</option>
                    {PERSON_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {t(`oam.st.${s}`)}
                      </option>
                    ))}
                    {event === null && <option value="demo">{t('oam.st.demo')}</option>}
                  </select>
                </label>
                {event === null && (
                  <label className="tb-check">
                    <input type="checkbox" className="size-5 shrink-0" name="demo" value="1" defaultChecked={demo} />
                    {t('oam.f.demo')}
                  </label>
                )}
              </div>
            </details>
          </form>

          {nobodyYet && (
            <div className="tb-item" data-testid="people-empty-demo">
              <p className="ds-title">{t('oam.empty')}</p>
              <p className="ds-subtitle">{t('oam.empty.sub')}</p>
            </div>
          )}
          {view.rows.some((r) => r.kind === 'demo') && <Notice tone="neutral">{t('oam.demo.note')}</Notice>}

          {view.total === 0 ? (
            <div className="tb-item text-center" data-testid="people-empty">
              <p className="ds-title">{people === 0 && !q && !dep && !st ? t('oam.empty') : t('oam.empty.filtered')}</p>
              {people === 0 && !q && !dep && !st && <p className="ds-subtitle">{t('oam.empty.sub')}</p>}
            </div>
          ) : (
            <Table bare search className="orbit-records" aria-label={t('oam.title')} data-testid="people-table">
              <thead>
                <tr>
                  <Th>{t('oam.th.name')}</Th>
                  <Th>{t('oam.th.post')}</Th>
                  <Th>{t('oam.th.dept')}</Th>
                  <Th>{t('oam.th.firm')}</Th>
                  <Th>{t('oam.th.state')}</Th>
                  <Th>{t('oam.th.actions')}</Th>
                </tr>
              </thead>
              <tbody>
                {view.rows.map((r) => (
                  <tr key={r.key} data-kind={r.kind} data-status={r.status}>
                    <Td role="primary">
                      <span aria-hidden="true" className="orbit-avatar">{r.name.trim().slice(0, 1)}</span><span className="ds-title">{r.name}</span>
                      {r.email && <span className="ds-subtitle block">{r.email}</span>}
                      {r.phone && <span className="ds-subtitle block">{r.phone}</span>}
                    </Td>
                    <Td role="meta">
                      {r.post_title ? (
                        <>
                          {r.post_title}
                          <span className="ds-subtitle block">
                            {r.post_id}
                            {r.work_point ? `, ${r.work_point}` : ''}
                          </span>
                        </>
                      ) : (
                        <span className="text-ink-3">{t('oam.none')}</span>
                      )}
                    </Td>
                    <Td role="meta">{r.department ?? <span className="text-ink-3">{t('oam.none')}</span>}</Td>
                    <Td role="detail">{r.firm ?? <span className="text-ink-3">{t('oam.none')}</span>}</Td>
                    <Td role="value">
                      <Badge tone={TONE[r.status]}>{t(`oam.st.${r.status}`)}</Badge>
                    </Td>
                    <Td role="action">
                      {r.kind === 'real' && r.id && r.status !== 'demo' ? (
                        <PersonActions eventId={event?.id ?? null} personId={r.id} name={r.name} status={r.status as PersonStatus} postId={r.post_id} invitationId={r.invitation_id} listId={LIST_ID} />
                      ) : null}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}

          {view.pages > 1 && (
            <nav aria-label={t('oam.page', { at: view.page, of: view.pages, n: view.total })} className="flex flex-wrap items-center gap-3">
              {view.page > 1 && (
                <Link className="ds-link" href={`/consola/oameni?${params({ p: String(view.page - 1) })}`}>
                  {t('oam.prev')}
                </Link>
              )}
              <span className="ds-subtitle">{t('oam.page', { at: view.page, of: view.pages, n: view.total })}</span>
              {view.page < view.pages && (
                <Link className="ds-link" href={`/consola/oameni?${params({ p: String(view.page + 1) })}`}>
                  {t('oam.next')}
                </Link>
              )}
            </nav>
          )}
          <datalist id={LIST_ID}>
            {free.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}, {p.point}
              </option>
            ))}
          </datalist>
        </Panel>

        <Panel titleId="invitatii" title={t('oam.inv.title')} sub={<Lead text={t('oam.inv.sub')} more={t('cn.details')} />}>
          {invitations.length === 0 ? (
            <p className="ds-body" data-testid="invitations-empty">
              {t('oam.inv.none')}
            </p>
          ) : (
            <Table bare aria-label={t('oam.inv.title')} data-testid="invitations-table">
              <thead>
                <tr>
                  <Th>{t('oam.inv.th.person')}</Th>
                  <Th>{t('oam.inv.th.post')}</Th>
                  <Th>{t('oam.inv.th.by')}</Th>
                  <Th>{t('oam.inv.th.when')}</Th>
                  <Th>{t('oam.inv.th.until')}</Th>
                  <Th>{t('oam.inv.th.state')}</Th>
                  <Th>{t('oam.inv.th.link')}</Th>
                </tr>
              </thead>
              <tbody>
                {invitations.map((r) => {
                  const link = links.get(r.id)
                  return (
                    <tr key={r.id} data-state={r.state}>
                      <Td role="primary">{r.person}</Td>
                      <Td role="meta">
                        {r.post}
                        <span className="ds-subtitle block">{r.post_id}</span>
                      </Td>
                      <Td role="detail">{issuerText(t, r.issuer)}</Td>
                      <Td role="detail">{when(lang, r.issued_at)}</Td>
                      <Td role="meta" labelled>{when(lang, r.expires_at)}</Td>
                      <Td role="value">
                        <Badge tone={INVITE_TONE[r.state]}>{t(`oam.inv.st.${r.state}`)}</Badge>
                        {r.accepted_at && <span className="ds-subtitle block">{t('oam.inv.accepted', { time: when(lang, r.accepted_at) })}</span>}
                      </Td>
                      <Td role="action">
                        {link && (
                          <>
                            <CopyLink path={link.path} />
                            {link.svg && (
                              <details className="mt-2">
                                <summary className="ds-link cursor-pointer">{t('oam.inv.qr')}</summary>
                                <div role="img" aria-label={t('oam.inv.qr.label', { name: r.person })} className="mt-2 w-full max-w-[12rem] rounded-xl bg-white p-2 [&>svg]:h-auto [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: link.svg }} />
                              </details>
                            )}
                          </>
                        )}
                      </Td>
                    </tr>
                  )
                })}
              </tbody>
            </Table>
          )}
          {invitations.filter((r) => r.open).length > QR_ON_PAGE && <p className="ds-subtitle">{t('oam.inv.more')}</p>}
        </Panel>
        <SeeAlso store={store} pages={['structura', 'acreditari', 'poarta', 'evenimente']} />
      </Frame>
    </LangProvider>
  )
}

/** The title and the one button of the page: „Adaugă oameni” opens the sheet with the form and the CSV import. */
async function Header() {
  await connection()
  const { store, event } = await pageStore(await readStore())
  const { lang, t } = await getT()
  const can = peopleScope(store, await currentAccess(), new Date()) !== null
  return (
    <PageHeader section
      title={t('oam.title')}
      subtitle={<Lead text={t('oam.sub')} />}
      action={
        can ? (
          <LangProvider lang={lang}>
            <AddPeople listId={LIST_ID} eventId={event?.id ?? null} sample={event ? sampleCsv(store) : undefined} />
          </LangProvider>
        ) : undefined
      }
    />
  )
}

export default function Oameni({ searchParams }: PageProps<'/consola/oameni'>) {
  return (
    <div>
      <Suspense fallback={null}>
        <Header />
      </Suspense>
      <Suspense fallback={<PageSkeleton />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </div>
  )
}
