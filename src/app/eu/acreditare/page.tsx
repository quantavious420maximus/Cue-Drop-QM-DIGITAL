import Link from 'next/link'
import { ButtonLink } from '../../../components/ds/button'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { Badge } from '../../../components/ui/badge'
import { Card } from '../../../components/ui/card'
import { DefList, Notice, Page, PageHeader } from '../../../components/ds/page'
import { LangSwitch } from '../../../components/lang-switch'
import { accreditationPage } from '../../../domain/acreditari/view'
import type { AccreditationState } from '../../../domain/acreditari/types'
import { formatDate, formatTime, type Lang } from '../../../lib/i18n/lang'
import { getT } from '../../../lib/i18n/server'
import { pageTitle } from '../../../lib/i18n/titles'
import { qrSvg } from '../../../lib/qr'
import { currentAccess, mayView } from '../../../lib/session'
import { readStore } from '../../../twin/request'

export async function generateMetadata() {
  return pageTitle('Acreditarea mea')
}

const TONE: Record<AccreditationState, 'success' | 'error' | 'neutral' | 'warn'> = { activa: 'success', retrasa: 'error', expirata: 'neutral', inca_nevalabila: 'warn' }
const when = (lang: Lang, iso: string): string => `${formatDate(lang, iso)}, ${formatTime(lang, iso)}`

/** The accreditation of this phone: the badge that came with the invitation whose link opened the session. Phone width first. */
async function Content() {
  await connection() // the state of a badge follows the clock and the gate
  const store = await readStore()
  const { lang, t } = await getT()
  const access = await currentAccess()
  const now = new Date()
  const page = access?.kind === 'role' && (await mayView(store, { page: 'eu' }, now)) ? accreditationPage(store, access.claim, now) : null
  if (!page) {
    return (
      <Page width="form" flush>
        <Card data-testid="acr-me-none">
          <h1 className="ds-title">{t('acr.me.title')}</h1>
          <p className="ds-subtitle mt-2">{t('acr.me.none')}</p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <ButtonLink href="/eu">{t('acr.me.back')}</ButtonLink>
            <LangSwitch />
          </div>
        </Card>
      </Page>
    )
  }
  const svg = await qrSvg(page.code)
  const usable = page.state === 'activa'
  return (
    <Page width="form" flush className="grid gap-4" data-testid="acr-me">
      <PageHeader title={t('acr.me.title')} subtitle={t('acr.me.sub')} action={<LangSwitch />} />
      <Notice tone="neutral">{t('acr.demo')}</Notice>
      <Card className="grid justify-items-center gap-3 text-center" data-state={page.state}>
        <div role="img" aria-label={t('acr.me.qr')} className="w-full max-w-[16rem] rounded-xl bg-white p-3 [&>svg]:h-auto [&>svg]:w-full" data-dimmed={usable ? undefined : 'true'} style={usable ? undefined : { opacity: 0.35 }} dangerouslySetInnerHTML={{ __html: svg }} />
        <p className="ds-title" data-testid="acr-me-code">
          {page.code}
        </p>
        <Badge tone={TONE[page.state]} data-testid="acr-me-state">
          {t(`acr.st.${page.state}`)}
        </Badge>
      </Card>
      <Card>
        <DefList
          items={[
            { term: t('acr.me.name'), value: page.name },
            { term: t('acr.me.post'), value: `${page.post.title}, ${page.post.department}` },
            { term: t('acr.me.type'), value: t(`acr.type.${page.type}`) },
            { term: t('acr.me.zones'), value: page.zones.map((z) => z.name).join(', ') },
            { term: t('acr.me.valid'), value: t('acr.me.valid.range', { from: when(lang, page.valid_from), to: when(lang, page.valid_until) }) },
            { term: t('acr.me.inside'), value: t(page.inside ? 'acr.me.inside.yes' : 'acr.me.inside.no') },
          ]}
        />
      </Card>
      <p>
        <Link className="ds-link" href="/eu">
          {t('acr.me.back')}
        </Link>
      </p>
    </Page>
  )
}

export default function AcreditareaMea() {
  return (
    <Suspense fallback={null}>
      <Content />
    </Suspense>
  )
}
