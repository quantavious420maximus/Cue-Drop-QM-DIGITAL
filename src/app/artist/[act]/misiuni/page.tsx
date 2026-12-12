import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { ButtonLink } from '../../../../components/ds/button'
import { Suspense } from 'react'
import { Card } from '../../../../components/ds/card'
import { EmptyState } from '../../../../components/ds/empty-state'
import { Notice, Page, PageHeader, StatRow } from '../../../../components/ds/page'
import { MissionForm } from '../../../../components/frontrow/mission-form'
import { MissionCard, ModelTag, ProofLink } from '../../../../components/frontrow/parts'
import { mayViewArtist } from '../../../../domain/frontrow/access'
import { actorForAct } from '../../../../domain/frontrow/actor'
import { artistBySlug, artistPanel } from '../../../../domain/frontrow/queries'
import { readState } from '../../../../domain/frontrow/store'
import { LangProvider } from '../../../../lib/i18n/client'
import { trFrontrow } from '../../../../lib/i18n/glossary-frontrow'
import { formatNumber } from '../../../../lib/i18n/lang'
import { getT } from '../../../../lib/i18n/server'
import { pageTitle } from '../../../../lib/i18n/titles'
import { currentAccess, requireView } from '../../../../lib/session'
import { readStore } from '../../../../twin/request'
import { proposeMissionAction } from './actions'

export async function generateMetadata() {
  return pageTitle('Misiuni Frontrow')
}

/**
 * The Frontrow part of the artist's own page: the missions fans do for this act, the approved posts, the totals, and a proposal form.
 * Scena's rule for an artist session decides who may open it (`canView` page `artist`): the organiser, the owner, and the artist of THIS act.
 * The panel is cut to this act again below, so nothing here reads another act.
 */
async function Content({ params }: { params: Promise<{ act: string }> }) {
  await connection()
  const act = decodeURIComponent((await params).act)
  const store = await readStore()
  await requireView(store, { page: 'artist', act })
  const { t, lang } = await getT()
  const state = readState(store)
  const artist = artistBySlug(state, act)
  const access = await currentAccess()
  const actor = actorForAct(access, artist)
  if (!artist) {
    return (
      <LangProvider lang={lang}>
        <Page width="narrow">
          <PageHeader title={t('fr.art.crumb')} subtitle={t('fr.art.notInFrontrow')} />
          <p className="ds-subtitle mb-4">{t('fr.art.howAppears')}</p>
          <ButtonLink href={`/artist/${encodeURIComponent(act)}`} variant="secondary">{t('fr.art.backHome')}</ButtonLink>
        </Page>
      </LangProvider>
    )
  }
  if (!mayViewArtist(actor, artist.id)) notFound()
  const now = new Date()
  const panel = artistPanel(state, artist.id, now)
  if (!panel) notFound()
  const n = (x: number) => formatNumber(lang, x)
  const canPropose = actor?.role === 'artist'
  return (
    <LangProvider lang={lang}>
      <Page width="narrow">
        <PageHeader title={artist.name} subtitle={t('fr.art.title')} />
        {!canPropose && <Notice className="mb-4">{t('fr.art.ownerNote')}</Notice>}
        <h2 className="ds-section-title mb-2">{t('fr.art.totals')}</h2>
        <StatRow
          stats={[
            { label: t('fr.org.r.submissions'), value: n(panel.totals.posts) },
            { label: t('fr.org.r.approved'), value: n(panel.totals.approved) },
            { label: t('fr.org.r.views'), value: n(panel.totals.modelViews), detail: t('fr.me.model') },
            { label: t('fr.art.replies'), value: n(panel.totals.feedReplies), detail: t('fr.feed.simCheck') },
          ]}
        />
        <p className="ds-body mt-2">{t('fr.org.feed.note')}</p>

        <h2 className="ds-section-title mt-6 mb-2">{t('fr.art.missions')}</h2>
        {panel.missions.length === 0 ? (
          <p className="ds-subtitle">{t('fr.art.missionsEmpty')}</p>
        ) : (
          <div className="grid gap-3">
            {panel.missions.map((r) => (
              <MissionCard key={r.mission.id} row={r} t={t} lang={lang} />
            ))}
          </div>
        )}

        <h2 className="ds-section-title mt-6 mb-2">{t('fr.art.feedPosts')}</h2>
        {panel.feedPosts.length === 0 ? (
          <p className="ds-subtitle">{t('fr.art.feedPostsEmpty')}</p>
        ) : (
          <div className="grid gap-3" data-testid="artist-feed-posts">
            {panel.feedPosts.map((p) => (
              <Card key={p.id} className="grid gap-2 p-4">
                <p className="ds-title">{t(`fr.host.${p.network}`)}</p>
                <p className="ds-body">{trFrontrow(lang, p.caption)}</p>
                <a href={p.url} target="_blank" rel="noopener noreferrer" className="ds-link text-footnote break-all">{p.url}</a>
              </Card>
            ))}
          </div>
        )}

        <h2 className="ds-section-title mt-6 mb-2">{t('fr.art.posts')}</h2>
        {panel.posts.length === 0 ? (
          <EmptyState title={t('fr.art.postsEmpty')} />
        ) : (
          <div className="grid gap-3">
            {panel.posts.map(({ submission: s, mission, fan }) => (
              <Card key={s.id} className="grid gap-2 p-4">
                <p className="ds-title">{mission ? trFrontrow(lang, mission.title) : ''}</p>
                <p className="ds-subtitle">{t('fr.art.postBy', { name: fan?.name ?? '' })}</p>
                <ProofLink s={s} t={t} />
                <p className="ds-body ds-num flex flex-wrap items-center gap-2">
                  {t('fr.me.views')}: {s.views === null ? '-' : n(s.views)} <ModelTag t={t} />
                </p>
              </Card>
            ))}
          </div>
        )}
        <p className="ds-body mt-2">{t('fr.me.viewsNote')}</p>

        {canPropose && (
          <>
            <h2 className="ds-section-title mt-6 mb-1">{t('fr.art.propose')}</h2>
            <p className="ds-subtitle mb-2">{t('fr.art.proposeNote')}</p>
            <Card className="p-4">
              <MissionForm action={proposeMissionAction} t={t} today={now.toISOString().slice(0, 10)} submit={t('fr.art.send')} />
            </Card>
          </>
        )}
      </Page>
    </LangProvider>
  )
}

export default function ArtistMissionsPage({ params }: { params: Promise<{ act: string }> }) {
  return (
    <Suspense fallback={null}>
      <Content params={params} />
    </Suspense>
  )
}
