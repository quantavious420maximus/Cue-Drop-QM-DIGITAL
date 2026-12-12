import { frontrowView } from '../../../../lib/frontrow/render'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { ButtonLink } from '../../../../components/ds/button'
import { EmptyState } from '../../../../components/ds/empty-state'
import { Page, PageHeader } from '../../../../components/ds/page'
import { TemplateWorkspace } from '../../../../components/fanstudio/template-workspace'
import '../../../../components/fanstudio/fanstudio.css'
import { posterFont } from '../../../../components/fanstudio/font'
import { quotaLeft, readSettings } from '../../../../domain/fanstudio/quota'
import { DEMO_WIDE, TEMPLATES } from '../../../../domain/fanstudio/templates'
import { isTemplateId } from '../../../../domain/fanstudio/types'
import { campaignsFor } from '../../../../domain/fanstudio/views'
import { getT } from '../../../../lib/i18n/server'
import { pageTitle } from '../../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Studio')
}

async function Content({ params, searchParams }: PageProps<'/frontrow/studio/[template]'>) {
  await connection()
  const { template: id } = await params
  const sp = await searchParams
  if (!isTemplateId(id)) notFound()
  const { t } = await getT()
  const { store, member } = await frontrowView()
  const settings = readSettings(store)
  const template = TEMPLATES[id]
  if (template.audience !== 'fan' || !settings.fanTemplates.includes(id)) notFound()
  if (!member?.fanId) {
    return (
      <Page width="narrow">
        <PageHeader title={t(`fs.tpl.${id}`)} />
        <EmptyState title={t('fs.enter')} subtitle={t('fs.enter.sub')} action={<ButtonLink href="/frontrow">{t('fs.enter.go')}</ButtonLink>} />
      </Page>
    )
  }
  const demo = sp.demo === '1' && id === 'vertical'
  return (
    <Page width="wide" className={`fs-root fs-root-tpl ${posterFont.variable}`}>
      <PageHeader
        className="fs-tpl-head"
        title={t(`fs.tpl.${id}`)}
        subtitle={t(`fs.tpl.${id}.sub`)}
        breadcrumb={
          <Link className="ds-link" href="/frontrow/studio">
            {t('fs.back')}
          </Link>
        }
      />
      <TemplateWorkspace template={template} campaigns={campaignsFor(store, member.fanId)} quotaLeft={quotaLeft(store, member.fanId, new Date())} {...(demo ? { demoSrc: DEMO_WIDE } : {})} />
    </Page>
  )
}

export default function TemplatePage(props: PageProps<'/frontrow/studio/[template]'>) {
  return (
    <Suspense fallback={null}>
      <Content {...props} />
    </Suspense>
  )
}
