import Link from 'next/link'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { ActionForm, RejectForm } from '../../../components/studio/action-form'
import { ByClip, ByGroup, Conversions, Funnel, Origin } from '../../../components/bucla/tables'
import { Breadcrumb, How, Intro, Notice, PageHeader } from '../../../components/ds/page'
import { EmptyState } from '../../../components/ds/empty-state'
import { HeadActions, Panel } from '../../../components/studio/workspace'
import { Fold } from '../../../components/ds/calm'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { Badge } from '../../../components/ui/badge'
import { Card } from '../../../components/ui/card'
import { Table, Td, Th } from '../../../components/ui/table'
import { clipsWithoutLink } from '../../../domain/bucla/links'
import { BUCLA_TABLES } from '../../../domain/bucla/export'
import { buclaView } from '../../../domain/bucla/funnel'
import { fanRanking, PROPOSE_TOP } from '../../../domain/bucla/rank'
import { OPEN_CAP_PER_CLIP_HOUR, OPENS_STORED_MAX } from '../../../domain/bucla/track'
import { studioWho, whoIsPost } from '../../../domain/studio/roles'
import { LangProvider } from '../../../lib/i18n/client'
import { formatMoney, formatNumber } from '../../../lib/i18n/lang'
import { getT } from '../../../lib/i18n/server'
import { pageTitle } from '../../../lib/i18n/titles'
import { currentAccess, requireView } from '../../../lib/session'
import { readStore } from '../../../twin/request'
import { createMissingLinksAction, decidePerkAction } from './actions'

export async function generateMetadata() {
  return pageTitle('Bucla')
}

const one = (v: string | string[] | undefined): string | null => (typeof v === 'string' && v !== '' ? v : null)

async function Content({ searchParams }: { searchParams: PageProps<'/consola/bucla'>['searchParams'] }) {
  await connection() // the figures move with every visit
  const store = await readStore()
  await requireView(store, { page: 'bucla' })
  const access = await currentAccess()
  const params = await searchParams
  const { t, lang } = await getT()
  const now = new Date()
  const seed = one(params.seed) === '1'
  const as = one(params.ca)
  const real = studioWho(store, access, now)
  const who = real.kind === 'owner' && as ? whoIsPost(store, as) : real
  const mayDecide = who.head || who.organizer
  const view = buclaView(store, now, { seed })
  const tracked = view.tracked
  const ranking = fanRanking(store)
  const missing = clipsWithoutLink(store).length
  const nothingYet = tracked.totals.opens + tracked.totals.carts + tracked.totals.orders === 0
  const hidden = real.kind === 'owner' && as ? <input type="hidden" name="as" value={as} /> : null
  const here = (extra: string) => `/consola/bucla${extra}`
  const keep = as ? `&ca=${encodeURIComponent(as)}` : ''

  return (
    <LangProvider lang={lang}>
      <div className="grid gap-3">
        {view.opens_capped && (
          <Notice tone="warn" role="status" data-testid="bucla-capped">
            {t('bu.capped')}
          </Notice>
        )}

        {/* what needs a person here: approved clips that have no tracked link yet */}
        {missing > 0 && (
          <div className="ds-card ds-panel" data-testid="bucla-missing-links">
            <div className="ds-quietrow">
              <p className="ds-body ds-quietrow-text">{t('bu.links.missing', { n: missing })}</p>
              {mayDecide ? (
                <ActionForm action={createMissingLinksAction} submit={t('bu.links.make')}>
                  {hidden}
                </ActionForm>
              ) : (
                <p className="ds-subtitle">{t('bu.rank.readonly')}</p>
              )}
            </div>
          </div>
        )}

        <section aria-labelledby="funnel-title" className="ds-card ds-panel" data-testid="bucla-funnel" data-tour="bucla">
          <h2 id="funnel-title" className="ds-section-title">
            {t('bu.funnel.title')}
          </h2>
          <Funnel block={tracked} t={t} lang={lang} calm before={t('calm.bu.before')} />
          {nothingYet && <p className="ds-body" data-testid="bucla-empty">{t('bu.empty')}</p>}
          <How label={t('calm.about')} data-testid="bucla-how">
            <div className="grid gap-2">
              <p className="ds-body" data-testid="bucla-intro">{t('bu.intro')}</p>
              <p className="ds-body" data-testid="bucla-funnel-rule">{t('bu.funnel.rule')}</p>
              <p className="ds-body">{t('bu.how.link')}</p>
              <p className="ds-body">{t('bu.how.rule', { cap: OPEN_CAP_PER_CLIP_HOUR, max: OPENS_STORED_MAX })}</p>
              <p className="ds-body">{t('bu.how.cart')}</p>
              <h3 className="ds-title mt-2">{t('bu.origin.title')}</h3>
              <ul className="grid gap-1">
                {(['urmarit', 'in_aplicatie', 'seed', 'calc'] as const).map((o) => (
                  <li key={o} className="ds-body">
                    <Origin origin={o} t={t} /> {t(`bu.origin.${o}`)}
                  </li>
                ))}
              </ul>
              <p className="ds-body">{t('bu.nomodel')}</p>
            </div>
          </How>
        </section>

        <Panel title={t('bu.cv.title')}>
          <Conversions block={tracked} t={t} lang={lang} />
        </Panel>

        <Panel aria-label={t('bu.by.clip')} id="bucla-pe-clip" className="scroll-mt-4">
          <h2 className="ds-section-title">{t('bu.by.clip')}</h2>
          <ByClip rows={tracked.by_clip} t={t} lang={lang} id="bucla-by-clip" />
        </Panel>
        <Fold title={`${t('bu.by.song')} · ${t('bu.by.artist')} · ${t('bu.by.campaign')}`}>
          <div className="grid gap-3">
            <h2 className="ds-section-title">{t('bu.by.song')}</h2>
            <ByGroup rows={tracked.by_song} kind="song" t={t} lang={lang} id="bucla-by-song" />
            <h2 className="ds-section-title">{t('bu.by.artist')}</h2>
            <ByGroup rows={tracked.by_artist} kind="artist" t={t} lang={lang} id="bucla-by-artist" />
            <h2 className="ds-section-title">{t('bu.by.campaign')}</h2>
            <ByGroup rows={tracked.by_campaign} kind="campaign" t={t} lang={lang} id="bucla-by-campaign" />
          </div>
        </Fold>

        <section className="grid gap-3" data-testid="bucla-seed-switch">
          <p className="ds-body">
            <Link className="ds-link" href={seed ? here(as ? `?ca=${encodeURIComponent(as)}` : '') : here(`?seed=1${keep}`)} data-testid="bucla-seed-toggle">
              {t(seed ? 'bu.seed.hide' : 'bu.seed.show')}
            </Link>
          </p>
          {view.seeded && (
            <Card className="grid gap-4" data-testid="bucla-seed" data-origin="seed">
              <div>
                <h2 className="ds-section-title">
                  {t('bu.seed.title')} <Badge tone="warn">{t('bu.tag.seed')}</Badge>
                </h2>
                <p className="ds-subtitle">{t('bu.seed.note')}</p>
              </div>
              <Funnel block={view.seeded} t={t} lang={lang} />
              <Conversions block={view.seeded} t={t} lang={lang} />
              <ByClip rows={view.seeded.by_clip} t={t} lang={lang} id="bucla-seed-by-clip" />
              <ByGroup rows={view.seeded.by_campaign} kind="campaign" t={t} lang={lang} id="bucla-seed-by-campaign" />
            </Card>
          )}
        </section>


        <Card className="grid gap-3 scroll-mt-4" id="clasament" data-testid="bucla-ranking">
          <div>
            <h2 className="ds-section-title">{t('bu.rank.title')}</h2>
            <p className="ds-subtitle">{t('bu.rank.note', { n: PROPOSE_TOP })}</p>
          </div>
          {ranking.length === 0 ? (
            <EmptyState title={t('bu.rank.empty')} />
          ) : (
            <Table aria-label={t('bu.rank.title')}>
              <thead>
                <tr>
                  <Th>{t('bu.rank.th.rank')}</Th>
                  <Th>{t('bu.rank.th.fan')}</Th>
                  <Th>{t('bu.rank.th.orders')}</Th>
                  <Th>{t('bu.rank.th.value')}</Th>
                  <Th>{t('bu.rank.th.state')}</Th>
                </tr>
              </thead>
              <tbody>
                {ranking.map((f) => (
                  <tr key={f.fan_id} data-fan={f.fan_id} data-proposed={f.proposed ? 'da' : 'nu'}>
                    <Td className="tabular-nums">{f.rank}</Td>
                    <Td>
                      {f.name} <Origin origin="urmarit" t={t} />
                    </Td>
                    <Td className="tabular-nums">{formatNumber(lang, f.orders)}</Td>
                    <Td className="tabular-nums">{formatMoney(lang, f.value)}</Td>
                    <Td>
                      {f.perk ? (
                        <span data-testid="perk-state">
                          <Badge tone={f.perk.status === 'acordat' ? 'success' : 'neutral'}>{t(f.perk.status === 'acordat' ? 'bu.rank.granted' : 'bu.rank.refused', { by: f.perk.decided_by })}</Badge>
                        </span>
                      ) : f.proposed ? (
                        <div className="grid gap-2">
                          <Badge tone="warn">{t('bu.rank.waiting')} · {t('bu.rank.perk')}</Badge>
                          {mayDecide ? (
                            <div className="grid gap-2 sm:grid-cols-2">
                              <ActionForm action={decidePerkAction} submit={t('bu.rank.grant')}>
                                <input type="hidden" name="fan" value={f.fan_id} />
                                <input type="hidden" name="approve" value="da" />
                                {hidden}
                              </ActionForm>
                              <RejectForm action={decidePerkAction} submit={t('bu.rank.refuse')} title={t('bu.rank.refuseTitle')} reasonLabel={t('bu.rank.reason')}>
                                <input type="hidden" name="fan" value={f.fan_id} />
                                <input type="hidden" name="approve" value="nu" />
                                {hidden}
                              </RejectForm>
                            </div>
                          ) : (
                            <p className="ds-subtitle">{t('bu.rank.readonly')}</p>
                          )}
                        </div>
                      ) : (
                        <span className="ds-subtitle">{t('bu.rank.none')}</span>
                      )}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>

        <Fold title={t('bu.csv')} data-testid="bucla-csv">
          <p className="ds-panel-sub mb-2">{t('bu.csv.note')}</p>
          <ul className="ds-quietlinks">
            {BUCLA_TABLES.map((tab) => (
              <li key={tab}>
                <a className="ds-linktab" href={`/consola/export/bucla/${tab}${seed ? '?seed=1' : ''}`} download data-testid={`bucla-csv-${tab}`}>
                  {t(`bu.csv.${tab}`)}
                </a>
              </li>
            ))}
          </ul>
        </Fold>
      </div>
    </LangProvider>
  )
}

export default async function BuclaPage({ searchParams }: PageProps<'/consola/bucla'>) {
  const { t } = await getT()
  return (
    <div>
      <PageHeader breadcrumb={<Breadcrumb items={[{ label: 'Event Control', href: '/control' }, { label: 'Studio', href: '/consola/studio' }, { label: t('bu.crumb') }]} />} title={t('bu.page.title')} subtitle={<Intro text={t('bu.page.sub')} more={t('calm.about')} />} action={<HeadActions />} />
      <div>
        <Suspense fallback={<PageSkeleton />}>
          <Content searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  )
}
