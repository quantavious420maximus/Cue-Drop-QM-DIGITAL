import Link from 'next/link'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { Badge } from '../../../components/ui/badge'
import { Button } from '../../../components/ui/button'
import { ConfirmSubmit } from '../../../components/ds/confirm-submit'
import { Table, Td, Th } from '../../../components/ui/table'
import { getCampaign, listCampaigns } from '../../../domain/clipuri/campaign'
import { lastReadAt, participantRows } from '../../../domain/clipuri/leaderboard'
import { snapshotIndex } from '../../../domain/clipuri/rules'
import { PLATFORM_LABEL } from '../../../domain/clipuri/types'
import { listBenefits } from '../../../domain/spine/benefits'
import { readStore } from '../../../twin/request'
import { reviewClipAction } from './actions'
import { NewCampaignForm, RulesForm, SyncButton } from './forms'
import { Intro, Notice, PageHeader } from '../../../components/ds/page'
import { FigureRow, HeadActions, Panel, Workspace } from '../../../components/studio/workspace'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { formatDate, formatTime, formatNumber } from '../../../lib/i18n/lang'
import { getT } from '../../../lib/i18n/server'
import { pageTitle } from '../../../lib/i18n/titles'




export async function generateMetadata() {
  return pageTitle('Clipuri')
}

const stamp = (lang: 'ro' | 'en', iso: string): string => `${formatDate(lang, iso)}, ${formatTime(lang, iso)}`

async function Content({ searchParams }: { searchParams: PageProps<'/consola/clipuri'>['searchParams'] }) {
  await connection() // readings, clips and tickets change at runtime
  const { c } = await searchParams
  const store = await readStore()
  const { t, lang } = await getT()
  const all = listCampaigns(store)
  const campaign = (typeof c === 'string' ? getCampaign(store, c) : null) ?? all[0] ?? null
  const rows = campaign ? participantRows(store, campaign.id, new Date()) : []
  const flaggedCount = campaign ? [...store.clips.values()].filter((k) => k.campaign_id === campaign.id && k.moderation === 'flagged').length : 0
  const read = campaign ? lastReadAt(store, campaign.id) : null

  const fresh = (
    <Panel aria-labelledby="nou">
      <details>
        <summary id="nou" className="ds-section-title cursor-pointer scroll-mt-4">{t('clip.new')}</summary>
        <div className="mt-4">
          <NewCampaignForm />
        </div>
      </details>
    </Panel>
  )
  if (!campaign) return <div className="grid gap-3">{fresh}</div>

  return (
    <div className="grid gap-3">
      <FigureRow
        figures={[
          { art: 'shield', label: t('clip.k.review'), value: flaggedCount, detail: t('clip.k.review.d'), href: '#verificat' },
          { art: 'people', label: t('clip.k.people'), value: rows.length, detail: t('clip.k.people.d'), href: '#participanti' },
          { art: 'chart', label: t('clip.k.views'), value: formatNumber(lang, rows.reduce((n, r) => n + r.total_views, 0)), detail: t('clip.k.views.d') },
          { art: 'ticket', label: t('clip.k.tickets'), value: rows.reduce((n, r) => n + r.tickets_brought, 0), detail: t('clip.k.tickets.d') },
        ]}
      />
      <Workspace>
        <Panel
          aria-labelledby="campanie"
          title={
            <span className="flex flex-wrap items-center gap-2">
              <span id="campanie">{campaign.title}</span>
              <Badge tone={campaign.status === 'live' ? 'success' : 'neutral'}>{t(`clip.status.${campaign.status}` as const)}</Badge>
            </span>
          }
          sub={<>{t('clip.lastRead')}: {read ? stamp(lang, read) : t('clip.lastRead.never')} · <Link className="ds-link" href={`/campanii/${encodeURIComponent(campaign.id)}`}>{t('clip.public')}</Link></>}
          action={<SyncButton campaignId={campaign.id} />}
        >
          {all.length > 1 && (
            <nav aria-label={t('clip.campaigns')} className="flex flex-wrap items-center gap-2 text-footnote">
              <span className="text-ink-3">{t('clip.campaigns')}</span>
              {all.map((x) => (
                <Link key={x.id} className="ds-linktab" aria-current={x.id === campaign.id ? 'page' : undefined} href={`/consola/clipuri?c=${encodeURIComponent(x.id)}`}>{x.title}</Link>
              ))}
            </nav>
          )}
          <Review campaignId={campaign.id} campaignTitle={campaign.title} />
        </Panel>

        <Participants campaignId={campaign.id} />

        <Panel aria-labelledby="reguli">
          <details>
            <summary id="reguli" className="ds-section-title cursor-pointer scroll-mt-4">{t('clip.rules')}</summary>
            <div className="mt-4">
              <RulesForm campaign={campaign} benefits={listBenefits(store).map((b) => ({ id: b.id, name: b.example ? `${b.name} ${t('clip.example')}` : b.name }))} />
            </div>
          </details>
        </Panel>

        {fresh}
      </Workspace>
    </div>
  )
}

async function Participants({ campaignId }: { campaignId: string }) {
  const store = await readStore()
  const { t, lang } = await getT()
  const rows = participantRows(store, campaignId, new Date())
  const simulated = rows.some((r) => [...store.accounts.values()].some((a) => a.fan_id === r.fan_id && a.provider === 'simulated'))
  return (
    <Panel
      titleId="participanti"
      title={<>{t('clip.people')} <Badge>{rows.length}</Badge></>}
      sub={t('clip.rankNote')}
      action={simulated ? <Badge tone="warn">{t('clip.simViews')}</Badge> : undefined}
    >
      {rows.length === 0 ? (
        <p className="ds-body">{t('clip.people.none')}</p>
      ) : (
        <div className="overflow-x-auto">
        <Table bare className="min-[40.0625rem]:min-w-[46rem]">
          <thead>
            <tr>
              <Th num>{t('clip.th.rank')}</Th>
              <Th>{t('clip.th.name')}</Th>
              <Th>{t('clip.th.code')}</Th>
              <Th num>{t('clip.th.views')}</Th>
              <Th num>{t('clip.th.clips')}</Th>
              <Th num>{t('clip.th.accounts')}</Th>
              <Th num>{t('clip.th.tickets')}</Th>
              <Th>{t('clip.th.prize')}</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.fan_id}>
                <Td num role="meta" labelled>{r.rank ?? t('clip.noRank')}</Td>
                <Td role="primary">
                  <Link className="ds-link" href={`/campanii/${encodeURIComponent(campaignId)}/participant/${encodeURIComponent(r.fan_id)}`}>{r.display_name}</Link>
                </Td>
                <Td role="meta">{r.code}</Td>
                <Td num role="value">{formatNumber(lang, r.total_views)}</Td>
                <Td num role="meta" labelled>{r.eligible_clips}</Td>
                <Td num role="meta" labelled>{r.accounts}</Td>
                <Td num role="meta" labelled>{r.tickets_brought}</Td>
                <Td role="detail">{r.prize ?? ''}</Td>
              </tr>
            ))}
          </tbody>
        </Table>
        </div>
      )}
    </Panel>
  )
}

/** The clips a person has to look at, inside the panel of their campaign: what was read, why it was held back, and the two decisions. */
async function Review({ campaignId, campaignTitle }: { campaignId: string; campaignTitle: string }) {
  const store = await readStore()
  const { t, lang } = await getT()
  const flagged = [...store.clips.values()].filter((k) => k.campaign_id === campaignId && k.moderation === 'flagged')
  const index = snapshotIndex(store)
  return (
    <section aria-labelledby="verificat" className="grid gap-3">
      <h3 id="verificat" className="ds-title scroll-mt-4">
        {t('clip.review')} <Badge tone={flagged.length > 0 ? 'warn' : 'success'}>{flagged.length}</Badge>
      </h3>
      {flagged.length === 0 ? (
        <p className="ds-body">{t('clip.review.none')}</p>
      ) : (
        <div className="grid gap-3">
          {flagged.map((k) => {
            const history = index.get(k.id) ?? []
            const owner = store.accounts.get(k.account_id)
            const fan = owner ? store.fans.get(owner.fan_id) : null
            return (
              <div key={k.id} className="grid gap-3 rounded-ctl border border-edge bg-sunken/40 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]" data-testid="clip-review">
                <div className="grid content-start gap-2">
                  <p className="ds-title flex flex-wrap items-center gap-2">
                    {fan?.display_name ?? t('clip.participant')} · {PLATFORM_LABEL[k.platform]} {owner?.handle}
                    <Badge tone="warn">{t('clip.chip.flagged')}</Badge>
                    {owner?.provider === 'simulated' && <Badge>{t('cn.simulated')}</Badge>}
                  </p>
                  <p className="ds-subtitle break-all"><a className="ds-link" href={k.url}>{k.url}</a></p>
                  <Notice tone="warn">{t('clip.review.why')}</Notice>
                </div>
                <div className="grid content-start gap-1 rounded-ctl border border-line bg-surface p-3">
                  <p className="ds-eyebrow">{t('clip.readings')}</p>
                  <ul className="grid gap-1">
                    {history.map((x, i) => (
                      <li key={i} className="ds-body tabular-nums">
                        {t('clip.reading', { at: stamp(lang, x.at), views: formatNumber(lang, x.view_count), likes: formatNumber(lang, x.like_count), comments: formatNumber(lang, x.comment_count) })}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 lg:col-span-2">
                  <form action={reviewClipAction}>
                    <input type="hidden" name="clip_id" value={k.id} />
                    <input type="hidden" name="decision" value="remove" />
                    <ConfirmSubmit
                      variant="destructive"
                      title={t('clip.remove.title')}
                      subtitle={campaignTitle}
                      text={
                        <div className="grid gap-3">
                          <Notice tone="warn">{t('clip.review.why')}</Notice>
                          <p>{t('clip.remove.text', { name: fan?.display_name ?? owner?.handle ?? t('clip.participant') })}</p>
                        </div>
                      }
                      confirmLabel={t('clip.remove.yes')}
                      cancelLabel={t('dlg.cancel')}
                      data-testid="clip-remove"
                    >
                      {t('clip.remove')}
                    </ConfirmSubmit>
                  </form>
                  <form action={reviewClipAction}>
                    <input type="hidden" name="clip_id" value={k.id} />
                    <input type="hidden" name="decision" value="clear" />
                    <Button type="submit">{t('clip.keep')}</Button>
                  </form>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}

async function Header() {
  const { t } = await getT()
  return (
    <PageHeader section
      title={t('nav.clipuri')}
      subtitle={<Intro text={t('clip.sub')} more={t('calm.about')} />}
      action={
        <HeadActions>
          <a href="#nou" className="ds-btn" data-variant="secondary" data-size="md">{t('clip.new')}</a>
        </HeadActions>
      }
    />
  )
}

export default function Clipuri({ searchParams }: PageProps<'/consola/clipuri'>) {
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
