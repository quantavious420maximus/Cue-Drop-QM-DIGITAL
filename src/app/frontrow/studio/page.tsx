import { frontrowView } from '../../../lib/frontrow/render'
import Link from 'next/link'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { ButtonLink } from '../../../components/ds/button'
import { EmptyState } from '../../../components/ds/empty-state'
import { Page } from '../../../components/ds/page'
import { ComposerBar } from '../../../components/fanstudio/composer-bar'
import { ExploreGrid } from '../../../components/fanstudio/explore-grid'
import { FanGallery } from '../../../components/fanstudio/fan-gallery'
import { CreatieFrame } from '../../../components/fanstudio/creatie-frame'
import { StudioShell } from '../../../components/fanstudio/studio-shell'
import { studioTeamActor } from '../../../domain/fanstudio/actor'
import { readSettings } from '../../../domain/fanstudio/quota'
import { templatesFor } from '../../../domain/fanstudio/templates'
import { fanGallery } from '../../../domain/fanstudio/views'
import { getT } from '../../../lib/i18n/server'
import { pageTitle } from '../../../lib/i18n/titles'
import { currentAccess } from '../../../lib/session'

export async function generateMetadata() {
  return pageTitle('Studio')
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

async function Content({ searchParams }: { searchParams: PageProps<'/frontrow/studio'>['searchParams'] }) {
  await connection() // the fan's clips move with every approval
  const { t } = await getT()
  const { store, member } = await frontrowView()
  const templates = templatesFor('fan', readSettings(store).fanTemplates)
  const ids = templates.map((x) => x.id)
  if (!member?.fanId) {
    // not a fan: the organiser and the marketing team see what fans see, and go on to their own studio; anybody else is asked to enter
    const team = studioTeamActor(await currentAccess()) !== null
    return (
      <Page width="wide">
        <StudioShell
          title={t('fs.hero.title')}
          lead={t('fs.lead')}
          tabs={[]}
          current="explorare"
          testId="fs-fan-studio"
          note={
            team ? (
              <p className="fs-note" data-testid="fs-team-note">
                {t('fs.team.preview')}{' '}
                <Link className="ds-link" href="/consola/studio/fani">
                  {t('fs.team.preview.go')}
                </Link>
              </p>
            ) : (
              <EmptyState title={t('fs.enter')} subtitle={t('fs.enter.sub')} action={<ButtonLink href="/frontrow">{t('fs.enter.go')}</ButtonLink>} />
            )
          }
        >
          <ExploreGrid templates={templates} base={team ? '/consola/studio/fani' : '/frontrow/studio'} />
        </StudioShell>
      </Page>
    )
  }
  const sp = await searchParams
  const asked = one(sp.tab)
  const tab = asked === 'galerie' || asked === 'explorare' ? asked : 'creatie'
  const rows = fanGallery(store, member.fanId)
  return (
    <Page width="wide">
      <StudioShell
        title={t('fs.hero.title')}
        lead={t('fs.lead')}
        current={tab}
        app={tab === 'creatie'}
        testId="fs-fan-studio"
        tabs={[
          { id: 'creatie', label: t('fs.tab.creatie'), href: '/frontrow/studio' },
          { id: 'explorare', label: t('fs.tab.explore'), href: '/frontrow/studio?tab=explorare' },
          { id: 'galerie', label: rows.length > 0 ? `${t('fs.tab.gallery')} · ${rows.length}` : t('fs.tab.gallery'), href: '/frontrow/studio?tab=galerie' },
        ]}
        dock={tab === 'explorare' ? <ComposerBar allowed={ids} base="/frontrow/studio" /> : undefined}
      >
        {tab === 'explorare' && <ExploreGrid templates={templates} base="/frontrow/studio" />}
        {tab === 'creatie' && <CreatieFrame title={t('fs.creatie.frame')} team={false} tool={one(sp.unealta)} />}
        {tab === 'galerie' && <FanGallery rows={rows} />}
      </StudioShell>
    </Page>
  )
}

export default function FanStudioPage({ searchParams }: PageProps<'/frontrow/studio'>) {
  return (
    <Suspense fallback={null}>
      <Content searchParams={searchParams} />
    </Suspense>
  )
}
