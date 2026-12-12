import Link from 'next/link'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { Button, ButtonLink } from '../../../components/ds/button'
import { Card } from '../../../components/ds/card'
import { EmptyState } from '../../../components/ds/empty-state'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { Intro, LinkTabs, PageHeader, StatRow } from '../../../components/ds/page'
import { Badge } from '../../../components/ds/badge'
import { DecideRow } from '../../../components/frontrow/decide-row'
import { DecideRequest, GrantBonus, TicketOnlyToggle } from '../../../components/frontrow/reward-forms'
import { ActionForm, Submit } from '../../../components/frontrow/forms'
import { Field, Input, Select } from '../../../components/ds/field'
import { MissionForm } from '../../../components/frontrow/mission-form'
import { MissionCard, ProofLink } from '../../../components/frontrow/parts'
import { feedTotals } from '../../../domain/frontrow/feed'
import { FRONTROW_TABLES, missionTopFans } from '../../../domain/frontrow/export'
import { holderMap } from '../../../domain/frontrow/holder'
import { bonusLines, rankArtist } from '../../../domain/frontrow/leaderboard'
import { previousWeekKey, weekKeyOf } from '../../../domain/frontrow/periods'
import { approvalQueue, missionResults, missionRows, proposalRows } from '../../../domain/frontrow/queries'
import { decidedRequests, requestQueue, stockLeft } from '../../../domain/frontrow/rewards'
import { readState } from '../../../domain/frontrow/store'
import type { Key } from '../../../lib/i18n'
import { LangProvider } from '../../../lib/i18n/client'
import { trFrontrow } from '../../../lib/i18n/glossary-frontrow'
import { formatDate, formatNumber } from '../../../lib/i18n/lang'
import { getT } from '../../../lib/i18n/server'
import { formatWeek } from '../../../lib/i18n/week'
import { pageTitle } from '../../../lib/i18n/titles'
import { requireView } from '../../../lib/session'
import { FigureRow, HeadActions, Workspace } from '../../../components/studio/workspace'
import { readStore } from '../../../twin/request'
import { addFeedPostAction, closeMissionAction, createMissionAction, reviewMissionAction, syncViewsAction } from './actions'




export async function generateMetadata() {
  return pageTitle('Frontrow')
}

const TABS = ['coada', 'misiuni', 'feed', 'rezultate', 'premii'] as const

/** The organiser's four views of Frontrow: the approval queue (posts and the artists' proposals), the missions, the results, the reward requests. */
async function Content({ searchParams }: { searchParams: Promise<{ vedere?: string }> }) {
  await connection() // the queue changes at runtime
  const store = await readStore()
  await requireView(store, { page: 'frontrow' })
  const { t, lang } = await getT()
  const { vedere } = await searchParams
  const tab = TABS.find((x) => x === vedere) ?? 'coada'
  const now = new Date()
  const state = readState(store)
  const holders = holderMap(state, store)
  const holder = (fanId: string | undefined) => (
    <Badge tone={fanId && holders.get(fanId) ? 'brand' : 'neutral'} data-testid="holder-badge">{t(fanId && holders.get(fanId) ? 'fr.org.holder.yes' : 'fr.org.holder.no')}</Badge>
  )
  const n = (x: number) => formatNumber(lang, x)
  const queue = approvalQueue(state)
  const proposals = proposalRows(state, now)
  const today = now.toISOString().slice(0, 10)
  const requests = requestQueue(state)
  const thisWeek = weekKeyOf(now)
  const weeks = [thisWeek, previousWeekKey(now)]
  const openMissions = missionRows(state, now).filter((r) => r.state === 'open').length

  return (
    <LangProvider lang={lang}>
      <PageHeader section title="Frontrow" subtitle={<Intro text={t('fr.org.sub')} more={t('calm.about')}><p>{t('fr.org.holder.note')}</p></Intro>} action={<HeadActions><ButtonLink variant="secondary" href="/consola/frontrow?vedere=misiuni">{t('fr.org.missions.new')}</ButtonLink></HeadActions>} />
      <div className="grid gap-3">
        {/* the figures are counts of the lists behind the tabs; they are not links, the tabs under them are */}
        <FigureRow
          figures={[
            { art: 'chat', label: t('tc.fr.posts'), value: n(queue.length) },
            { art: 'report', label: t('fr.org.proposals'), value: n(proposals.length) },
            { art: 'tasks', label: t('tc.fr.openMissions'), value: n(openMissions) },
            { art: 'film', label: t('tc.fr.feedPosts'), value: n(state.feedPosts.length) },
          ]}
        />
        <Workspace>
        {/* the views are a model: that stays said in view, on every tab */}
        <p className="ds-pagenote">{t('fr.me.viewsNote')}</p>
        <LinkTabs
          scroll
          label={t('fr.org.title')}
          items={[
            { href: '/consola/frontrow?vedere=coada', label: queue.length + proposals.length > 0 ? `${t('fr.org.tab.queue')} (${queue.length + proposals.length})` : t('fr.org.tab.queue'), current: tab === 'coada' },
            { href: '/consola/frontrow?vedere=misiuni', label: t('fr.org.tab.missions'), current: tab === 'misiuni' },
            { href: '/consola/frontrow?vedere=feed', label: t('fr.org.tab.feed'), current: tab === 'feed' },
            { href: '/consola/frontrow?vedere=rezultate', label: t('fr.org.tab.results'), current: tab === 'rezultate' },
            { href: '/consola/frontrow?vedere=premii', label: requests.length > 0 ? `${t('fr.org.tab.rewards')} (${requests.length})` : t('fr.org.tab.rewards'), current: tab === 'premii' },
          ]}
        />

        {tab === 'coada' && (
          <div className="grid gap-3" data-tour="frontrow" data-tour-empty={queue.length + proposals.length === 0 ? 'true' : undefined}>
            <p className="ds-subtitle">{t('fr.org.queue.sub')}</p>
            {queue.length === 0 ? (
              <EmptyState title={t('fr.org.queue.empty')} />
            ) : (
              queue.map(({ submission: s, mission, fan, artist }) => (
                <Card key={s.id} className="grid gap-3 p-4" data-testid="queue-item">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="ds-title">{fan?.name}</p>
                    {holder(fan?.id)}
                  </div>
                  <p className="ds-subtitle">{mission ? trFrontrow(lang, mission.title) : ''}{artist ? ` · ${artist.name}` : ''}</p>
                  <ProofLink s={s} t={t} />
                  <p className="ds-body">{t('fr.org.queue.sentAt', { date: formatDate(lang, s.createdAt) })}</p>
                  <DecideRow submissionId={s.id} />
                </Card>
              ))
            )}
            <h2 className="ds-section-title mt-4">{t('fr.org.proposals')}</h2>
            {proposals.length === 0 ? (
              <p className="ds-subtitle">{t('fr.org.proposalsEmpty')}</p>
            ) : (
              proposals.map((r) => (
                <div key={r.mission.id} className="grid gap-2" data-testid="proposal">
                  <MissionCard row={r} t={t} lang={lang} footer={
                    <div className="mt-1 flex flex-wrap gap-2 sm:justify-end">
                      <form action={reviewMissionAction} className="grid max-sm:flex-1">
                        <input type="hidden" name="mission" value={r.mission.id} />
                        <input type="hidden" name="decision" value="approve" />
                        <Button type="submit" variant="secondary">{t('fr.org.openIt')}</Button>
                      </form>
                      <form action={reviewMissionAction}>
                        <input type="hidden" name="mission" value={r.mission.id} />
                        <input type="hidden" name="decision" value="decline" />
                        <Button type="submit" variant="quiet">{t('fr.org.decline')}</Button>
                      </form>
                    </div>
                  } />
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'misiuni' && (
          <div className="grid gap-3">
            <h2 className="ds-section-title">{t('fr.org.missions.new')}</h2>
            <Card className="p-4">
              <MissionForm action={createMissionAction} t={t} artists={state.artists} today={today} submit={t('fr.org.create')} />
            </Card>
            <h2 className="ds-section-title mt-4">{t('fr.org.missions.list')}</h2>
            {missionRows(state, now).map((r) => (
              <div key={r.mission.id} className="grid gap-2">
                <MissionCard row={r} t={t} lang={lang} />
                {r.state === 'open' && (
                  <form action={closeMissionAction}>
                    <input type="hidden" name="mission" value={r.mission.id} />
                    <Button type="submit" variant="secondary" size="sm">{t('fr.org.close')}</Button>
                  </form>
                )}
              </div>
            ))}
            <h2 className="ds-section-title mt-4">{t('fr.org.artists')}</h2>
            <ul className="flex flex-wrap gap-3">
              {state.artists.map((a) => (
                <li key={a.id}>
                  <Link href={`/artist/${a.slug}/misiuni`} className="ds-link">{t('fr.org.openArtist', { name: a.name })}</Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        {tab === 'feed' && (
          <div className="grid gap-3" data-testid="console-feed">
            <p className="ds-subtitle">{t('fr.org.feed.sub')}</p>
            <h2 className="ds-section-title">{t('fr.org.feed.new')}</h2>
            <Card className="p-4">
              <ActionForm action={addFeedPostAction}>
                <Field label={t('fr.org.f.artist')}>
                  <Select name="artist" required defaultValue={state.artists[0]?.id}>
                    {state.artists.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label={t('fr.org.feed.url')}>
                  <Input name="url" type="url" required maxLength={500} inputMode="url" autoComplete="off" placeholder="https://" data-testid="feed-url" />
                </Field>
                <p className="ds-body">{t('fr.org.feed.urlHelp')}</p>
                <Field label={t('fr.org.feed.caption')}>
                  <Input name="caption" maxLength={140} data-testid="feed-caption" />
                </Field>
                <Submit>{t('fr.org.feed.add')}</Submit>
              </ActionForm>
            </Card>
            <h2 className="ds-section-title mt-4">{t('fr.org.feed.list')}</h2>
            {state.feedPosts.length === 0 ? (
              <p className="ds-subtitle">{t('fr.org.feed.empty')}</p>
            ) : (
              [...state.feedPosts].reverse().map((p) => (
                <Card key={p.id} className="grid gap-1 p-4" data-testid="feed-post-row">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="brand">{t(`fr.host.${p.network}`)}</Badge>
                    <p className="ds-title">{state.artists.find((a) => a.id === p.artistId)?.name}</p>
                    {p.demo && <Badge>{t('fr.demo.tag')}</Badge>}
                  </div>
                  <p className="ds-body">{trFrontrow(lang, p.caption)}</p>
                  <a href={p.url} target="_blank" rel="noopener noreferrer" className="ds-link text-footnote break-all">{p.url}</a>
                </Card>
              ))
            )}
          </div>
        )}

        {tab === 'rezultate' && (
          <div className="grid gap-3">
            <p className="ds-subtitle">{t('fr.org.results.sub')}</p>
            {missionResults(state).map((r) => (
              <div key={r.mission.id} className="grid gap-2">
                <p className="ds-title">{trFrontrow(lang, r.mission.title)}</p>
                <div className="flex flex-wrap items-center gap-2" data-testid="result-fans">
                  <span className="ds-subtitle">{t('fr.org.fans.title')}:</span>
                  {missionTopFans(state, r.mission.id).length === 0 ? (
                    <span className="ds-body">{t('fr.org.fans.none')}</span>
                  ) : (
                    missionTopFans(state, r.mission.id).map((f) => (
                      <span key={f.fanId} className="inline-flex items-center gap-1" data-testid="result-fan">
                        <span className="ds-subtitle ds-num">{f.name} · {n(f.points)}</span>
                        {holder(f.fanId)}
                      </span>
                    ))
                  )}
                </div>
                <StatRow
                  stats={[
                    { label: t('fr.org.r.submissions'), value: n(r.submissions) },
                    { label: t('fr.org.r.approved'), value: n(r.approved), detail: `${n(r.pending)} ${t('fr.org.r.pending').toLowerCase()} · ${n(r.rejected)} ${t('fr.org.r.rejected').toLowerCase()}` },
                    { label: t('fr.org.r.views'), value: n(r.modelViews), detail: t('fr.me.model') },
                    { label: t('fr.org.r.replies'), value: n(r.feedReplies), detail: t('fr.feed.simCheck') },
                  ]}
                />
              </div>
            ))}
            {/* one card for each artist: the replies in the feed and the bonus of the two weeks that can be granted, instead of three cards that repeat the name */}
            <h2 className="ds-section-title mt-4">{t('fr.org.perArtist')}</h2>
            <p className="ds-subtitle">{t('fr.org.bonus.sub')}</p>
            {state.artists.map((a) => {
              const f = feedTotals(state, a.id)
              return (
                <Card key={a.id} className="grid gap-3 p-4" data-testid={`artist-results-${a.slug}`}>
                  <h3 className="ds-title">{a.name}</h3>
                  <div className="grid gap-1" data-testid={`feed-totals-${a.slug}`}>
                    <p className="ds-subtitle">{t('fr.org.feed.replies')}</p>
                    <StatRow stats={[{ label: t('fr.art.postsInFeed'), value: n(f.posts) }, { label: t('fr.org.r.replies'), value: n(f.replies), detail: t('fr.feed.simCheck') }, { label: t('fr.me.points'), value: n(f.points) }]} />
                  </div>
                  {weeks.map((week) => {
                    const granted = bonusLines(state, a.id, week)
                    const top = rankArtist(state, a.id, { kind: 'week', key: week }).slice(0, 3)
                    return (
                      <div key={week} className="grid gap-2 border-t border-edge pt-3" data-testid={`bonus-${a.slug}-${week}`}>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="ds-subtitle"><strong>{t('fr.org.bonus.line', { week: formatWeek(lang, week) })}</strong></p>
                          {granted.length > 0 && <Badge tone="ok">{t('fr.org.bonus.done')}</Badge>}
                        </div>
                        {top.length === 0 ? (
                          <p className="ds-body">{t('fr.board.empty')}</p>
                        ) : (
                          top.map((r) => (
                            <p key={r.fanId} className="ds-subtitle ds-num">{t('fr.org.bonus.winners', { rank: r.rank, name: r.name, n: r.points })}</p>
                          ))
                        )}
                        {top.length > 0 && <GrantBonus artistId={a.id} week={week} granted={granted.length > 0} />}
                      </div>
                    )
                  })}
                </Card>
              )
            })}
            <p className="ds-body">{t('fr.org.feed.note')}</p>
            <ActionForm action={syncViewsAction}>
              <Submit variant="secondary">{t('fr.org.sync')}</Submit>
              <p className="ds-body">{t('fr.org.syncNote')}</p>
            </ActionForm>
            <Card className="grid gap-2 p-4" data-testid="frontrow-csv">
              <h2 className="ds-section-title">{t('fr.org.csv.title')}</h2>
              <p className="ds-subtitle">{t('fr.org.csv.note')}</p>
              <ul className="flex flex-wrap gap-x-4 gap-y-1">
                {FRONTROW_TABLES.map((tab) => (
                  <li key={tab}>
                    <a className="ds-link" href={`/consola/export/frontrow/${tab}`} download data-testid={`frontrow-csv-${tab}`}>
                      {t(`fr.org.csv.${tab}`)}
                    </a>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        )}

        {tab === 'premii' && (
          <div className="grid gap-3">
            <p className="ds-subtitle">{t('fr.org.rewards.sub')}</p>
            {requests.length === 0 ? (
              <EmptyState title={t('fr.org.rewards.empty')} />
            ) : (
              requests.map(({ request: q, reward, fan }) => (
                <Card key={q.id} className="grid gap-3 p-4" data-testid="request-item">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="ds-title">{t('fr.org.rewards.asks', { name: fan?.name ?? '', reward: reward ? trFrontrow(lang, reward.name) : '' })}</p>
                    {holder(fan?.id)}
                  </div>
                  <p className="ds-subtitle ds-num">{t('fr.org.rewards.cost', { n: q.cost })} · {t('fr.org.queue.sentAt', { date: formatDate(lang, q.createdAt) })}</p>
                  <DecideRequest requestId={q.id} />
                </Card>
              ))
            )}
            <h2 className="ds-section-title mt-4">{t('fr.org.rewards.stock')}</h2>
            <ul className="grid gap-3">
              {state.rewards.map((r) => (
                <li key={r.id} className="grid gap-1" data-testid={`stock-${r.id}`}>
                  <span className="ds-subtitle ds-num">{t('fr.org.rewards.stockLine', { name: trFrontrow(lang, r.name), n: stockLeft(state, r.id), max: r.stock })}</span>
                  <TicketOnlyToggle rewardId={r.id} on={!!r.ticketOnly} />
                </li>
              ))}
            </ul>
            <p className="ds-body">{t('fr.org.ticketOnly.hint')}</p>
            <h2 className="ds-section-title mt-4">{t('fr.org.rewards.decided')}</h2>
            {decidedRequests(state).map(({ request: q, reward, fan }) => (
              <p key={q.id} className="ds-subtitle flex flex-wrap items-center gap-x-2">
                {holder(fan?.id)} {fan?.name} · {reward ? trFrontrow(lang, reward.name) : ''} · {t(`fr.req.status.${q.status}` as Key)}{q.reason ? ` · ${q.reason}` : ''}
              </p>
            ))}
          </div>
        )}
        </Workspace>
      </div>
    </LangProvider>
  )
}

export default function FrontrowConsolePage({ searchParams }: { searchParams: Promise<{ vedere?: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  )
}
