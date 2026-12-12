import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { EmptyState } from '../../../../../components/ds/empty-state'
import { PageHeader } from '../../../../../components/ds/page'
import { TemplateWorkspace } from '../../../../../components/fanstudio/template-workspace'
import '../../../../../components/fanstudio/fanstudio.css'
import { posterFont } from '../../../../../components/fanstudio/font'
import { studioSettingsAllowed, studioTeamActor } from '../../../../../domain/fanstudio/actor'
import { DEMO_WIDE, TEMPLATES } from '../../../../../domain/fanstudio/templates'
import { isTemplateId } from '../../../../../domain/fanstudio/types'
import { LangProvider } from '../../../../../lib/i18n/client'
import { getT } from '../../../../../lib/i18n/server'
import { pageTitle } from '../../../../../lib/i18n/titles'
import { currentAccess } from '../../../../../lib/session'
import { readStore } from '../../../../../twin/request'

export async function generateMetadata() {
  return pageTitle('Studio')
}

async function Content({ params, searchParams }: PageProps<'/consola/studio/fani/[template]'>) {
  await connection()
  const access = await currentAccess()
  if (!studioTeamActor(access)) notFound()
  const { template: id } = await params
  if (!isTemplateId(id)) notFound()
  const { t, lang } = await getT()
  // the artist's message keeps its own page, its consent and its approval: the organiser's
  if (id === 'mesaj-artist') {
    if (studioSettingsAllowed(access)) redirect('/consola/mesaj-artist')
    return (
      <LangProvider lang={lang}>
        <PageHeader title={t('fs.tpl.mesaj-artist')} />
        <EmptyState title={t('fs.team.only.organiser')} action={<Link className="ds-link" href="/consola/studio/fani?tab=explorare">{t('fs.back')}</Link>} />
      </LangProvider>
    )
  }
  await readStore()
  const demo = id === 'vertical' && (await searchParams).demo === '1'
  return (
    <LangProvider lang={lang}>
      <PageHeader
        title={t(`fs.tpl.${id}`)}
        subtitle={t(`fs.tpl.${id}.sub`)}
        breadcrumb={
          <Link className="ds-link" href="/consola/studio/fani?tab=explorare">
            {t('fs.back')}
          </Link>
        }
      />
      <div className={`fs-root fs-root-tpl ${posterFont.variable}`}>
        <TemplateWorkspace template={TEMPLATES[id]} campaigns={[]} quotaLeft={1} mode="team" {...(demo ? { demoSrc: DEMO_WIDE } : {})} />
      </div>
    </LangProvider>
  )
}

export default function TeamTemplatePage(props: PageProps<'/consola/studio/fani/[template]'>) {
  return (
    <Suspense fallback={null}>
      <Content {...props} />
    </Suspense>
  )
}
