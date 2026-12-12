import Link from 'next/link'
import '../../../../components/console/titanium-b.css'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { SocialLoop } from '../../../../components/bucla/social-block'
import { RequestMoves } from '../../../../components/departament/request-moves'
import { SendRequest } from '../../../../components/departament/send-request'
import { Badge } from '../../../../components/ds/badge'
import { EmptyState } from '../../../../components/ds/empty-state'
import { Notice, PageHeader } from '../../../../components/ds/page'
import { Figures } from '../../../../components/console/calm'
import { CalmTabs, type CalmTab } from '../../../../components/console/calm-tabs'
import { PageSkeleton } from '../../../../components/ds/skeleton'
import { Card } from '../../../../components/ui/card'
import { Table, Td, Th } from '../../../../components/ui/table'
import { postIdOf } from '../../../../domain/acces/token'
import { isAll, scopeForAccess } from '../../../../domain/control/scope'
import { inviteeView } from '../../../../domain/evenimente/invitee'
import { studioWho } from '../../../../domain/studio/roles'
import { departmentHome, type DepartmentHome, type PersonLine, type PersonState, type Todo } from '../../../../domain/departament/home'
import type { RequestRow, RequestState } from '../../../../domain/departament/requests'
import { accountsOf, finViewOf, mayAccount } from '../../../../domain/financiar/access'
import { financeNow } from '../../../../domain/financiar/clock'
import { contractRows, invoiceRows } from '../../../../domain/financiar/views'
import { chipOf } from '../../../../domain/ingest/label'
import { showDue } from '../../../../domain/logistica/time'
import { messageTargets } from '../../../../domain/mesaje/views'
import { peopleScope } from '../../../../domain/oameni/scope'
import { decisionRow } from '../../../../domain/structura/decision-view'
import { departmentView } from '../../../../domain/structura/department-view'
import { tr } from '../../../../lib/i18n/glossary-control'
import { LangProvider } from '../../../../lib/i18n/client'
import { decideClipAction } from '../../studio/actions'
import { formatMoney } from '../../../../lib/i18n/lang'
import { getT } from '../../../../lib/i18n/server'
import type { TFn } from '../../../../lib/i18n'
import { pageTitle } from '../../../../lib/i18n/titles'
import { currentAccess, requireView } from '../../../../lib/session'
import { pageStore } from '../../../../twin/active'
import { readStore } from '../../../../twin/request'

export async function generateMetadata() {
  return pageTitle('Departament')
}

const PEOPLE_SHOWN = 8
const REQUESTS_SHOWN = 6
const STATE_TONE: Record<PersonState, 'ok' | 'brand' | 'warn' | 'neutral'> = { activ: 'ok', invitat: 'brand', pe_post: 'warn', titular_test: 'neutral', gol: 'neutral' }
const REQUEST_TONE: Record<RequestState, 'ok' | 'brand' | 'warn' | 'neutral'> = { trimisa: 'warn', acceptata: 'brand', facuta: 'ok', refuzata: 'neutral' }
const TODO_TARGET: Record<Todo['kind'], string> = { decide: 'cereri', in_work: 'cereri', problems: 'probleme', tasks: 'sarcini', stock: 'stoc', no_head: 'oameni', empty_posts: 'oameni', not_entered: 'oameni' }

/** `27.11 18:00`: a term as the wall clock writes it, like the messages do. */
const dueText = (iso: string): string => `${iso.slice(8, 10)}.${iso.slice(5, 7)} ${iso.slice(11, 16)}`

/** The link to one table of this home as a file: the route reads the department and, for a prepared event an organiser works in, the event. */
function CsvLink({ table, id, event, t }: { table: string; id: string; event: string | null; t: TFn }) {
  return (
    <a className="ds-link" href={`/consola/export/departament/${table}?dep=${encodeURIComponent(id)}${event ? `&eveniment=${event}` : ''}`} download data-testid={`dep-csv-${table}`} title={t('dep.csv.note')}>
      {t('dep.csv')}
    </a>
  )
}

function PersonTable({ lines, t }: { lines: PersonLine[]; t: TFn }) {
  return (
    <Table aria-label={t('dep.people.title')}>
      <thead>
        <tr>
          <Th>{t('dep.people.th.post')}</Th>
          <Th>{t('dep.people.th.person')}</Th>
          <Th>{t('dep.people.th.state')}</Th>
        </tr>
      </thead>
      <tbody>
        {lines.map((l) => (
          <tr key={l.post_id} data-state={l.state}>
            <Td role="primary">
              {l.post_title}
              <span className="ds-subtitle block">{l.work_point}</span>
            </Td>
            <Td role="meta">{l.holder || <span className="text-ink-3">-</span>}</Td>
            <Td role="value">
              <span className="inline-flex flex-wrap items-center gap-1">
                <Badge tone={STATE_TONE[l.state]}>{t(`dep.st.${l.state}`)}</Badge>
                {l.on_shift && <Badge tone="ok">{t('dep.shift')}</Badge>}
              </span>
            </Td>
          </tr>
        ))}
      </tbody>
    </Table>
  )
}

function Request({ r, t, organiser, departmentId, headless }: { r: RequestRow; t: TFn; organiser: boolean; departmentId: string; headless: boolean }) {
  const open = r.state === 'trimisa' || r.state === 'acceptata'
  return (
    <li className="grid gap-2 border-t border-edge py-3 first:border-t-0 first:pt-0" data-testid="request" data-id={r.id} data-state={r.state} data-side={r.side}>
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={REQUEST_TONE[r.state]}>{t(`dep.req.state.${r.state}`)}</Badge>
        <p className="ds-title">{r.subject}</p>
      </div>
      <p className="ds-subtitle">
        {r.side === 'received' ? t('dep.req.from', { from: r.from.department || r.from.title }) : t('dep.req.to', { to: r.to })} · {t('dep.req.due', { due: dueText(r.due) })}
      </p>
      {r.refuse_reason && (
        <p className="ds-body" data-testid="request-reason">
          {t('dep.req.reason', { reason: r.refuse_reason })}
        </p>
      )}
      {r.moves.length > 0 && r.act_as && <RequestMoves id={r.id} moves={r.moves} actAs={r.act_as} />}
      {r.side === 'received' && open && r.moves.length === 0 && <p className="ds-body">{t(headless ? 'dep.req.readonly.nohead' : 'dep.req.readonly')}</p>}
      {(r.detail || organiser) && (
        <details>
          <summary className="ds-link cursor-pointer">{t('dep.det.title')}</summary>
          {r.detail && <p className="ds-body mt-1 whitespace-pre-line">{r.detail}</p>}
          {organiser && (
            <p className="ds-body mt-1">
              <Link className="ds-link" href={`/consola/mesaje?cutie=department:${encodeURIComponent(departmentId)}`}>
                {t('dep.req.thread')}
              </Link>
            </p>
          )}
        </details>
      )}
    </li>
  )
}

function RequestList({ id, title, sub, rows, empty, emptySub, t, organiser, departmentId, headless }: { id: string; title: string; sub: string; rows: RequestRow[]; empty: string; emptySub: string; t: TFn; organiser: boolean; departmentId: string; headless: boolean }) {
  const shown = rows.slice(0, REQUESTS_SHOWN)
  const rest = rows.slice(REQUESTS_SHOWN)
  return (
    <Card id={id} className="grid content-start gap-3" data-testid={id}>
      <div>
        <h2 className="ds-section-title">{title}</h2>
        <p className="ds-subtitle">{sub}</p>
      </div>
      {rows.length === 0 ? (
        <EmptyState title={empty} subtitle={emptySub} />
      ) : (
        <>
          <ul>
            {shown.map((r) => (
              <Request key={r.id} r={r} t={t} organiser={organiser} departmentId={departmentId} headless={headless} />
            ))}
          </ul>
          {rest.length > 0 && (
            <details>
              <summary className="ds-link cursor-pointer">{t('dep.det.title')}</summary>
              <ul className="mt-2">
                {rest.map((r) => (
                  <Request key={r.id} r={r} t={t} organiser={organiser} departmentId={departmentId} headless={headless} />
                ))}
              </ul>
            </details>
          )}
        </>
      )}
    </Card>
  )
}

function Today({ v, t }: { v: DepartmentHome; t: TFn }) {
  return (
    <Card className="grid gap-3" data-testid="azi" aria-labelledby="azi-title">
      <div>
        <h2 id="azi-title" className="ds-section-title">
          {t('dep.today.title')}
        </h2>
        <p className="ds-subtitle">{v.mode === 'demo' ? t('dep.today.sub', { clock: v.clock ?? '' }) : t('dep.today.sub.event')}</p>
      </div>
      {v.todo.length === 0 ? (
        <p className="ds-body" data-testid="azi-empty">
          <span className="ds-title">{t('dep.today.empty')}</span> {v.mode === 'demo' ? t('dep.today.empty.sub') : t('dep.today.empty.sub.event')}
        </p>
      ) : (
        <ul className="grid gap-2">
          {v.todo.map((x) => (
            <li key={x.kind} className="flex flex-wrap items-center justify-between gap-2" data-todo={x.kind}>
              <p className="ds-title">{t(`dep.todo.${x.kind}`, { n: x.count })}</p>
              <a className="ds-link" href={`#${TODO_TARGET[x.kind]}`}>
                {t(`dep.todo.go.${x.kind}`)}
              </a>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

async function Content({ params }: { params: PageProps<'/consola/departament/[id]'>['params'] }) {
  await connection() // who is on duty and what is burning change with the clock
  const real = await readStore()
  const access = await currentAccess()
  // somebody who came in through the invitation to a prepared event reads that event's structure, named by their link (never by a cookie); everybody else reads the event they work in
  const invitee = inviteeView(real, access)
  const { store, event } = invitee ?? (await pageStore(real))
  const id = decodeURIComponent((await params).id)
  await requireView(invitee ? store : real, { page: 'departament', id })
  const now = new Date()
  const scope = scopeForAccess(store, access, now)
  const { lang, t } = await getT()
  const r = departmentHome(store, scope, id, now)
  if (!r.ok) {
    if (r.errors[0].code === 'DEPARTMENT_NOT_FOUND') notFound()
    return (
      <Card>
        <p className="ds-body">{t('dep.off', { name: store.departments.get(id)?.name ?? id })}</p>
        <p className="ds-body mt-2">
          <Link className="ds-link" href="/consola/structura">
            {t('dep.back')}
          </Link>
        </p>
      </Card>
    )
  }
  const v = r.value
  const organiser = !!scope && isAll(scope) && scope.post_id === null
  const claimPost = access?.kind === 'role' && access.claim.role === 'post' ? postIdOf(access.claim) : null
  const actAs = scope?.post_id ?? v.head?.post_id ?? null
  const canSend = v.mode === 'demo' && !!actAs && store.posts.get(actAs)?.department_id === id
  const chip = v.data ? chipOf(v.data) : null
  const noData = v.data?.no_data === true
  const peopleScopeOf = invitee ? null : peopleScope(store, access, now)
  const detail = v.mode === 'demo' ? departmentView(store, id, now) : null
  const accounts = scope && v.mode === 'demo' && mayAccount(finViewOf(scope), id) ? accountsOf(id) : null
  const contracts = accounts ? contractRows(store, accounts) : []
  const late = accounts ? invoiceRows(store, accounts, financeNow(store, now)).filter((i) => i.status === 'restanta') : []
  const targets = messageTargets(store).filter((d) => d.id !== id && store.departments.get(d.id)?.enabled)
  // a term three hours on from the clock of the control room, on the hour: never in the past
  // an organiser working in a prepared event names it; a person who came in through its invitation does not (the route reads it from their link)
  const csvEvent = event && !invitee ? event.id : null
  const defaultDue = `${new Date(Date.parse(v.clock_at ?? now.toISOString()) + 3 * 3_600_000).toISOString().slice(0, 13)}:00`

  const openRequests = v.requests ? v.requests.received.filter((x) => x.state === 'trimisa' || x.state === 'acceptata').length : 0
  const tabs: CalmTab[] = [
    {
      id: 'oameni',
      label: t('calm.dep.tab.people'),
      body: (
        <>
        <section aria-labelledby="oameni-title" id="oameni" className="grid gap-3">
          <Card className="grid content-start gap-3" data-testid="people">
            <div>
              <h2 id="oameni-title" className="ds-section-title">
                {t('dep.people.title')}
              </h2>
              <p className="ds-subtitle">{t('dep.people.sub')}</p>
            </div>
            {v.people.lines.length === 0 ? (
              <EmptyState title={t('dep.people.none')} subtitle={t('dep.people.none.sub')} />
            ) : (
              <>
                <PersonTable lines={v.people.lines.slice(0, PEOPLE_SHOWN)} t={t} />
                {v.people.lines.length > PEOPLE_SHOWN && <p className="ds-body">{t('dep.people.more', { n: v.people.lines.length - PEOPLE_SHOWN })}</p>}
              </>
            )}
            <p className="ds-body">
              <CsvLink table="oameni" id={id} event={csvEvent} t={t} />
              {peopleScopeOf && (
                <>
                  {' · '}
                  <Link className="ds-link" href={`/consola/oameni?dep=${encodeURIComponent(id)}`}>
                    {t('dep.people.go')}
                  </Link>
                </>
              )}
            </p>
          </Card>
        </section>

        {v.mode === 'event' && (
          <Card className="grid content-start gap-2" data-testid="demo-only">
            <div>
              <h2 className="ds-section-title">{t('dep.demo.title')}</h2>
              <p className="ds-subtitle">{t('dep.demo.sub')}</p>
            </div>
            <ul className="grid gap-1">
              {(['requests', 'problems', 'tasks', 'money', 'shifts'] as const).map((k) => (
                <li key={k} className="ds-body">
                  {t(`dep.demo.${k}`)}
                </li>
              ))}
            </ul>
          </Card>
        )}
        </>
      ),
    },
  ]
  if (v.requests)
    tabs.push({
      id: 'cereri',
      label: t('calm.dep.tab.requests'),
      count: openRequests,
      body: (
        <>
        {v.requests && !v.head && (
          <Notice tone="warn" role="status" data-testid="dep-nohead">
            {t(organiser ? 'dep.req.nohead.org' : 'dep.req.nohead')}
          </Notice>
        )}

        {v.requests && (
          <section id="cereri" aria-label={`${t('dep.req.recv.title')}, ${t('dep.req.sent.title')}`} className="grid gap-6 lg:grid-cols-2">
            <RequestList id="cereri-primite" title={t('dep.req.recv.title')} sub={t('dep.req.recv.sub')} rows={v.requests.received} empty={t('dep.req.recv.empty')} emptySub={t('dep.req.recv.empty.sub')} t={t} organiser={organiser} departmentId={id} headless={!v.head} />
            <RequestList id="cereri-trimise" title={t('dep.req.sent.title')} sub={t('dep.req.sent.sub')} rows={v.requests.sent} empty={t('dep.req.sent.empty')} emptySub={t('dep.req.sent.empty.sub')} t={t} organiser={organiser} departmentId={id} headless={!v.head} />
          </section>
        )}

        {v.requests && (
          <p className="ds-body">
            <CsvLink table="cereri" id={id} event={csvEvent} t={t} />
          </p>
        )}

        {v.requests && (
          <Card className="grid content-start gap-3" data-testid="send-request">
            <div>
              <h2 className="ds-section-title">{t('dep.send.title')}</h2>
              <p className="ds-subtitle">{t('dep.send.sub')}</p>
            </div>
            {canSend && actAs ? <SendRequest fromPostId={actAs} departments={targets} defaultDue={defaultDue} /> : <p className="ds-body">{t('dep.send.none')}</p>}
          </Card>
        )}
        </>
      ),
    })
  if (v.problems)
    tabs.push({
      id: 'probleme',
      label: t('calm.dep.tab.problems'),
      count: v.problems.length,
      body: (
        <>
        {v.problems && (
          <Card id="probleme" className="grid content-start gap-3" data-testid="probleme">
            <div>
              <h2 className="ds-section-title">{t('dep.prob.title')}</h2>
              <p className="ds-subtitle">{t('dep.prob.sub')}</p>
            </div>
            {v.problems.length === 0 ? (
              <EmptyState title={t('dep.prob.empty')} subtitle={t('dep.prob.empty.sub')} />
            ) : (
              <ul className="grid gap-2">
                {v.problems.map((p) => (
                  <li key={p.key} className="flex flex-wrap items-center gap-2" data-testid="problem">
                    <Badge tone={p.severity === 3 ? 'scarlet' : p.severity === 2 ? 'warn' : 'neutral'}>{t('dep.prob.sev', { n: p.severity })}</Badge>
                    <span className="ds-title">{tr(lang, p.headline)}</span>
                    <Link className="ds-link" href={`/control?loc=${encodeURIComponent(p.work_point_id)}`}>
                      {t('dep.prob.open')}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <p className="ds-subtitle" data-testid="prob-source">
              {v.data?.source === 'simulator' ? t('dep.data.simulated') : t('dep.data.live')} <CsvLink table="probleme" id={id} event={csvEvent} t={t} />
            </p>
          </Card>
        )}
        </>
      ),
    })
  if (v.tasks)
    tabs.push({
      id: 'sarcini',
      label: t('calm.dep.tab.tasks'),
      count: v.tasks.open.length,
      body: (
        <>
        {v.tasks && (
          <Card id="sarcini" className="grid content-start gap-3" data-testid="sarcini">
            <div>
              <h2 className="ds-section-title">{t('dep.task.title')}</h2>
              <p className="ds-subtitle">{t('dep.task.sub')}</p>
            </div>
            {v.tasks.open.length === 0 ? (
              <EmptyState title={t('dep.task.empty')} subtitle={t('dep.task.empty.sub')} />
            ) : (
              <ul className="grid gap-1">
                {v.tasks.open.slice(0, 8).map((x) => (
                  <li key={x.id} className="ds-body">
                    <span className="ds-title">{x.title}</span> · {t('dep.task.due', { due: showDue(x.due_at, lang) })}
                  </li>
                ))}
              </ul>
            )}
            <p className="ds-subtitle">
              <CsvLink table="sarcini" id={id} event={csvEvent} t={t} />
            </p>
          </Card>
        )}
        </>
      ),
    })
  if (v.budget || v.stock)
    tabs.push({
      id: 'resurse',
      label: t('calm.dep.tab.resources'),
      count: v.stock && !noData ? v.stock.low_total : 0,
      body: (
        <>
        {v.budget && (
          <Card className="grid content-start gap-2" data-testid="buget">
            <div>
              <h2 className="ds-section-title">{t('dep.bud.title')}</h2>
              <p className="ds-subtitle">{t('dep.bud.sub')}</p>
            </div>
            <p className="ds-title">
              {t('dep.bud.left', { left: formatMoney(lang, v.budget.left) })} {v.budget.over && <Badge tone="warn">{t('dep.bud.over')}</Badge>}
            </p>
            <p className="ds-body">{t('dep.bud.line', { allocated: formatMoney(lang, v.budget.allocated), committed: formatMoney(lang, v.budget.committed), paid: formatMoney(lang, v.budget.paid) })}</p>
            <p className="ds-body">
              <CsvLink table="buget" id={id} event={csvEvent} t={t} />
              {organiser && (
                <>
                  {' · '}
                  <Link className="ds-link" href={`/consola/bugete?dep=${encodeURIComponent(id)}`}>
                    {t('dep.bud.open')}
                  </Link>
                </>
              )}
            </p>
          </Card>
        )}

        {v.stock && (
          <Card id="stoc" className="grid content-start gap-2" data-testid="stoc">
            <div>
              <h2 className="ds-section-title">{t('dep.stock.title')}</h2>
              <p className="ds-subtitle">{t('dep.stock.sub')}</p>
            </div>
            <p className="ds-title">{noData ? '-' : v.stock.low_total === 0 ? t('dep.stock.ok') : t('dep.stock.low', { n: v.stock.low_total })}</p>
            {!noData && (
              <>
                <ul className="grid gap-1">
                  {v.stock.low.map((x) => (
                    <li key={`${x.place}-${x.name}`} className="ds-body">
                      <span className="ds-title">{x.name}</span> · {x.place} · {x.minutes_left === 0 ? t('dep.stock.left.now', { qty: x.qty, unit: x.unit }) : x.minutes_left === null ? t('dep.stock.left.na', { qty: x.qty, unit: x.unit }) : t('dep.stock.left', { qty: x.qty, unit: x.unit, min: x.minutes_left })}
                    </li>
                  ))}
                </ul>
                <details>
                  <summary className="ds-link cursor-pointer">{t('dep.det.title')}</summary>
                  <ul className="mt-2 grid gap-1">
                    {v.stock.places.map((p) => (
                      <li key={p.id} className="ds-body">
                        {t('dep.stock.place', { name: p.name, pct: Math.round(p.level * 100) })} ·{' '}
                        <Link className="ds-link" href={`/control?loc=${encodeURIComponent(p.id)}`}>
                          {t('dep.stock.open')}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </details>
              </>
            )}
            <p className="ds-subtitle">
              {v.data?.source === 'simulator' ? t('dep.data.simulated') : t('dep.data.live')} <CsvLink table="stoc" id={id} event={csvEvent} t={t} />
            </p>
          </Card>
        )}
        </>
      ),
    })
  tabs.push({
    id: 'detalii',
    label: t('dep.det.title'),
    body: (
      <>
        <Card className="grid gap-6" data-testid="detalii">
            <section className="grid gap-2">
              <h3 className="ds-title">{t('dep.det.posts')}</h3>
              <PersonTable lines={v.people.lines} t={t} />
            </section>
            {detail && detail.ok && detail.value.subdepartments.length > 0 && (
              <section className="grid gap-2">
                <h3 className="ds-title">{t('dep.det.teams')}</h3>
                <ul className="grid gap-2">
                  {detail.value.subdepartments.map(({ sub, lead }) => (
                    <li key={sub.id} className="ds-body">
                      <span className="ds-title">{sub.name}</span>
                      <span className="ds-subtitle block">{t('dep.det.team.line', { lead: `${sub.lead_title}${lead ? `, ${lead.post.holder}` : ''}`, deployment: sub.deployment, units: sub.units, when: sub.escalates_when, to: sub.escalation_target })}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {detail && detail.ok && (
              <section className="grid gap-2">
                <h3 className="ds-title">{t('dep.det.decisions')}</h3>
                {detail.value.decisions.length === 0 ? (
                  <p className="ds-body">{t('dep.det.decisions.none')}</p>
                ) : (
                  <ul className="grid gap-1">
                    {detail.value.decisions.map((d) => (
                      <li key={d.id} className="ds-body">
                        {organiser ? (
                          <Link className="ds-link" href={`/consola/decizii?dep=${encodeURIComponent(id)}#${d.id}`}>
                            {d.what}
                          </Link>
                        ) : (
                          d.what
                        )}{' '}
                        <span className="ds-subtitle">
                          {decisionRow(store, d).where}, {d.chosen ? t('dep.det.decision.chosen', { chosen: d.chosen }) : t('dep.det.decision.open')}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}
            {accounts && (
              <section className="grid gap-2">
                <h3 className="ds-title">{t('dep.det.accounts')}</h3>
                <p className="ds-body">{t('dep.det.accounts.line', { contracts: contracts.length, late: late.length })}</p>
                {organiser && (
                  <p className="ds-body">
                    <Link className="ds-link" href={`/consola/contracte?dep=${encodeURIComponent(id)}`}>
                      {t('dep.det.contracts')}
                    </Link>
                    ,{' '}
                    <Link className="ds-link" href={`/consola/facturi?dep=${encodeURIComponent(id)}`}>
                      {t('dep.det.invoices')}
                    </Link>
                    ,{' '}
                    <Link className="ds-link" href={`/consola/bugete?dep=${encodeURIComponent(id)}`}>
                      {t('dep.det.budget')}
                    </Link>
                    .
                  </p>
                )}
              </section>
            )}
        </Card>
        </>
    ),
  })

  return (
    <LangProvider lang={lang}>
      <div className="grid gap-5" data-tour="department">
        <PageHeader
          className="!mb-0"
          title={`${v.department.code} · ${v.department.name}`}
          subtitle={
            <span className="inline-flex flex-wrap items-center gap-2">
              <Badge tone="brand">{v.direction ?? ''}</Badge>
              {chip && (
                <Badge tone={chip.tone} title={tr(lang, chip.title)} data-testid="data-chip">
                  {tr(lang, chip.text)}
                </Badge>
              )}
              {v.mode === 'demo' && <Badge>{t('dep.test')}</Badge>}
              <span>{t('dep.reports', { to: v.department.reports_to })}</span>
            </span>
          }
        />

        {event && (
          <Notice tone="brand" data-testid="dep-event-note">
            {t(invitee ? 'dep.event.note.invitee' : 'dep.event.note', { name: event.name })}
          </Notice>
        )}
        {noData && (
          <Notice tone="warn" role="status">
            {t('dep.nodata')}
          </Notice>
        )}

        <p className="ds-body" data-testid="dep-head">
          {v.head ? (v.head.holder ? t('dep.head', { title: v.head.title, holder: v.head.holder }) : t('dep.head.empty', { title: v.head.title })) : t('dep.head.none')}
        </p>


        <Today v={v} t={t} />

        <Figures
          kpi className="tb-kpis"
          stats={[
            { art: 'people', label: t('dep.k.onpost'), value: v.people.on_post, detail: `${t('dep.k.onpost.d', { n: v.people.posts, empty: v.people.empty })}${v.people.test_holders > 0 ? ` ${t('dep.k.onpost.test', { test: v.people.test_holders })}` : ''}` },
            { art: 'gate', label: t('dep.k.entered'), value: v.people.entered, detail: t('dep.k.entered.d') },
            { art: 'chat', label: t('dep.k.invited'), value: v.people.invited, detail: t('calm.dep.invited.d', { n: v.people.no_invite }) },
            { art: 'refund', label: t('dep.k.shift'), value: v.people.on_shift ?? '-', detail: v.people.on_shift === null ? t('dep.k.shift.event') : t('dep.k.shift.d', { clock: v.clock ?? '' }) },
          ]}
        />

        {v.social && <SocialLoop block={v.social} t={t} lang={lang} mayApprove={studioWho(store, access, now).head} decide={decideClipAction} />}


        <CalmTabs label={t('calm.dep.tabs')} tabs={tabs} />

        <nav aria-label={t('dep.links')} className="tb-also">
          <span className="tb-also-label">{t('calm.also')}</span>
          {!invitee && (
            <Link href="/control">
              {t('dep.link.control')}
            </Link>
          )}
          {claimPost && (
            <Link href={invitee ? '/eu/eveniment' : '/eu'} data-testid="dep-link-post">
              {t('dep.link.post')}
            </Link>
          )}
          {peopleScopeOf && (
            <Link href={`/consola/oameni?dep=${encodeURIComponent(id)}`}>
              {t('dep.link.people')}
            </Link>
          )}
          {organiser && v.mode === 'demo' && (
            <Link href={`/consola/mesaje?cutie=department:${encodeURIComponent(id)}`}>
              {t('dep.link.messages')}
            </Link>
          )}
          {organiser && (
            <Link href="/consola/structura">
              {t('dep.back')}
            </Link>
          )}
        </nav>


      </div>
    </LangProvider>
  )
}

export default function Departament({ params }: PageProps<'/consola/departament/[id]'>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content params={params} />
    </Suspense>
  )
}
