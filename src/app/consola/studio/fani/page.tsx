import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { ApprovalQueue } from '../../../../components/fanstudio/approval-queue'
import { ComposerBar } from '../../../../components/fanstudio/composer-bar'
import { ExploreGrid } from '../../../../components/fanstudio/explore-grid'
import { CreatieFrame } from '../../../../components/fanstudio/creatie-frame'
import { SettingsForm } from '../../../../components/fanstudio/settings-form'
import { EmptyState } from '../../../../components/ds/empty-state'
import { StudioShell } from '../../../../components/fanstudio/studio-shell'
import { marketingEntryCode, qrEpoch } from '../../../../domain/acces/qr'
import { studioSettingsAllowed, studioTeamActor } from '../../../../domain/fanstudio/actor'
import { readSettings } from '../../../../domain/fanstudio/quota'
import { templatesFor } from '../../../../domain/fanstudio/templates'
import { teamGallery } from '../../../../domain/fanstudio/views'
import { roleSecret, type GateEnv } from '../../../../lib/gate'
import { LangProvider } from '../../../../lib/i18n/client'
import { getT } from '../../../../lib/i18n/server'
import { pageTitle } from '../../../../lib/i18n/titles'
import { currentAccess } from '../../../../lib/session'
import { readStore } from '../../../../twin/request'
import { creatieViewer } from '../../../../domain/creatie/viewer'

export async function generateMetadata() {
  return pageTitle('Studio')
}

const TABS = ['creatie', 'explorare', 'galerie', 'aprobare', 'setari'] as const
type Tab = (typeof TABS)[number]
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

async function Content({ searchParams }: { searchParams: PageProps<'/consola/studio/fani'>['searchParams'] }) {
  await connection()
  const access = await currentAccess()
  const actor = studioTeamActor(access)
  const store = await readStore()
  // a department post (no studio actor) gets the team's Creație only: its own gallery, no swap tools, none of the fans' tabs
  const viewer = creatieViewer(access, store)
  const postOnly = !actor && access?.kind === 'role' && access.claim.role === 'post' && viewer.teamMode && !!viewer.gallery
  if (!actor && !postOnly) notFound()
  const settingsOk = studioSettingsAllowed(access)
  const sp = await searchParams
  const asked = one(sp.tab) as Tab | undefined
  const tab: Tab = postOnly ? 'creatie' : asked && TABS.includes(asked) && (asked !== 'setari' || settingsOk) ? asked : 'creatie'
  const { t, lang } = await getT()
  const waiting = teamGallery(store, 'asteapta')
  const tabs = TABS.filter((x) => (x !== 'setari' || settingsOk) && (!postOnly || x === 'creatie')).map((x) => ({
    id: x,
    href: x === 'creatie' ? '/consola/studio/fani' : `/consola/studio/fani?tab=${x}`,
    label: x === 'aprobare' ? `${t('fs.tab.queue')} · ${waiting.length}` : t(x === 'explorare' ? 'fs.tab.explore' : x === 'creatie' ? 'fs.tab.creatie' : x === 'galerie' ? 'fs.tab.gallery.team' : 'fs.tab.settings'),
  }))
  const templates = templatesFor('echipa', [])
  const hrefs = settingsOk ? { 'mesaj-artist': '/consola/mesaj-artist' } : {}
  const invite = tab === 'setari' && settingsOk ? await (async () => {
    const secret = roleSecret(process.env as GateEnv)
    return secret ? marketingEntryCode(secret, qrEpoch(store), new Date()) : null
  })() : null
  return (
    <LangProvider lang={lang}>
      <StudioShell
        title={t('fs.hero.title')}
        lead={t('fs.lead')}
        current={tab}
        app={tab === 'creatie'}
        testId="fs-team-studio"
        tabs={[...tabs, ...(actor?.by === 'marketing' ? [] : [{ id: 'montaj', href: '/consola/studio', label: t('fs.toMontage') }])]}
        dock={tab === 'explorare' ? <ComposerBar allowed={templates.map((x) => x.id)} base="/consola/studio/fani" /> : undefined}
      >
        {tab === 'explorare' && <ExploreGrid templates={templates} base="/consola/studio/fani" hrefs={hrefs} />}
        {tab === 'aprobare' && (waiting.length === 0 ? <EmptyState title={t('fs.q.empty')} subtitle={t('fs.q.empty.sub')} /> : <ApprovalQueue rows={waiting} previews />)}
        {tab === 'creatie' && <CreatieFrame title={t('fs.creatie.frame')} team swaps={viewer.swapTools} tool={one(sp.unealta)} />}
        {tab === 'galerie' && <ApprovalQueue rows={teamGallery(store)} previews={false} />}
        {tab === 'setari' && settingsOk && (
          <div className="grid gap-4">
            <SettingsForm settings={readSettings(store)} />
            {invite && (
              <section className="ds-card ds-panel" data-testid="fs-invite">
                <h2 className="ds-panel-title">{t('fs.set.invite')}</h2>
                <p className="ds-panel-sub">{t('fs.set.invite.sub')}</p>
                <code className="break-all text-sm">{invite.path}</code>
              </section>
            )}
          </div>
        )}
      </StudioShell>
    </LangProvider>
  )
}

export default function TeamStudioPage({ searchParams }: PageProps<'/consola/studio/fani'>) {
  return (
    <Suspense fallback={null}>
      <Content searchParams={searchParams} />
    </Suspense>
  )
}
