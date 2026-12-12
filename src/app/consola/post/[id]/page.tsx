import Link from 'next/link'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { CalmTabs } from '../../../../components/console/calm-tabs'
import { Suspense } from 'react'
import { Badge } from '../../../../components/ui/badge'
import { Card } from '../../../../components/ui/card'
import { holderName } from '../../../../domain/oameni/holder'
import { decisionRow } from '../../../../domain/structura/decision-view'
import { isOn } from '../../../../domain/structura/synthetic'
import { postView } from '../../../../domain/structura/post-view'
import { getT } from '../../../../lib/i18n/server'
import type { Key } from '../../../../lib/i18n'
import { requireView } from '../../../../lib/session'
import { readStore } from '../../../../twin/request'
import { ButtonLink } from '../../../../components/ds/button'
import { PageHeader } from '../../../../components/ds/page'
import { PageSkeleton } from '../../../../components/ds/skeleton'
import { pageTitle } from '../../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Post')
}

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="grid gap-0.5 sm:grid-cols-[11rem_1fr] sm:gap-3">
    <dt className="text-ink-3">{label}</dt>
    <dd>{children}</dd>
  </div>
)

async function Content({ params }: { params: PageProps<'/consola/post/[id]'>['params'] }) {
  await connection() // whether the post is on duty depends on the hour
  const store = await readStore()
  await requireView(store, { page: 'harta' })
  const { id } = await params
  const r = postView(store, decodeURIComponent(id))
  if (!r.ok) notFound()
  const v = r.value
  const p = v.post
  const holder = holderName(store, p.id)
  const onDuty = isOn(p.shift, new Date()) && (v.department?.enabled ?? true)
  const { t } = await getT()
  return (
      <div className="grid max-w-4xl content-start gap-5">
        <PageHeader
          className="!mb-0"
          title={p.title}
          subtitle={
            <span className="inline-flex flex-wrap items-center gap-2">
              <Badge tone="accent">{t(`post.level.${p.level}` as Key)}</Badge>
              <Badge tone={onDuty ? 'success' : 'neutral'}>{onDuty ? t('post.onDuty') : t('post.offDuty')}</Badge>
              <Badge>{t('post.test')}</Badge>
              <span className="ds-subtitle">ID {p.id}</span>
            </span>
          }
        />

        <Card>
          <dl className="grid gap-2 text-sm">
            <Row label={t('post.holder')}>{holder.name}{holder.real ? null : <span className="text-ink-3"> {t('post.invented')}</span>} · <Link className="ds-link" href={`/consola/oameni/${encodeURIComponent(p.id)}`} data-testid="dosar-link">{t('post.file')}</Link></Row>
            <Row label={t('post.substitute')}>{p.substitute ?? <span className="text-ink-3">{t('post.substitute.none')}</span>}</Row>
            <Row label={t('post.employer')}>{p.employer}</Row>
            <Row label={t('post.shift')}>{t(`post.shift.${p.shift}` as Key)}</Row>
            <Row label={t('post.place')}>{v.work_point ? <Link className="ds-link" href={`/consola/punct/${encodeURIComponent(v.work_point.id)}`}>{v.work_point.display_name}</Link> : p.work_point_id}</Row>
            <Row label={t('post.direction')}>{v.direction?.name ?? p.direction_id}</Row>
            <Row label={t('post.department')}>{v.department ? <Link className="ds-link" href={`/consola/departament/${encodeURIComponent(v.department.id)}`}>{v.department.code} · {v.department.name}</Link> : t('post.department.none')}</Row>
            <Row label={t('post.sub')}>{v.subdepartment?.name ?? t('post.sub.none')}</Row>
            <Row label={t('post.responsibility')}>{p.responsibility}</Row>
          </dl>
        </Card>

        <CalmTabs
          label={t('calm.post.tabs')}
          tabs={[
            { id: 'raportare', label: t('post.report.title'), body: (
        <Card>
          <h2 className="ds-section-title">{t('post.report.title')}</h2>
          <dl className="mt-2 grid gap-2 text-sm">
            <Row label={t('post.report.to')}>{p.reports_to}</Row>
            <Row label={t('post.report.when')}>{v.escalation.reports_when}</Row>
            <Row label={t('post.report.situation')}>{v.escalation.situation}</Row>
            <Row label={t('post.report.escalate')}>{v.escalation.to}</Row>
          </dl>
        </Card>
            ) },
            { id: 'lant', label: t('post.chain'), body: (
        <Card>
          <h2 className="ds-section-title">{t('post.chain')}</h2>
          {v.chain.length === 0 ? (
            <p className="mt-2 text-sm text-ink-3">{t('post.chain.top')}</p>
          ) : (
            <ol className="mt-2 grid gap-1 text-sm" data-testid="lant">
              {v.chain.map((b) => (
                <li key={b.id}>
                  <Link className="ds-link" href={`/consola/post/${encodeURIComponent(b.id)}`}>{b.title}</Link>
                  <span className="text-ink-3">, {holderName(store, b.id).name}</span>
                </li>
              ))}
            </ol>
          )}
        </Card>
            ) },
            { id: 'subordonati', label: t('calm.post.tab.reports'), count: v.reports.length, body: (
        <Card>
          <h2 className="ds-section-title">{t('post.reports', { n: v.reports.length })}</h2>
          {v.reports.length === 0 ? (
            <p className="mt-2 text-sm text-ink-3">{t('post.reports.none')}</p>
          ) : (
            <ul className="mt-2 grid gap-1 text-sm" data-testid="subordonati">
              {v.reports.map((b) => (
                <li key={b.id}>
                  <Link className="ds-link" href={`/consola/post/${encodeURIComponent(b.id)}`}>{b.title}</Link>
                  <span className="text-ink-3">, {holderName(store, b.id).name}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
            ) },
            { id: 'decizii', label: t('post.decisions'), count: v.decisions.length, body: (
        <Card>
          <h2 className="ds-section-title">{t('post.decisions')}</h2>
          {v.decisions.length === 0 ? (
            <p className="mt-2 text-sm text-ink-3">{t('post.decisions.none')}</p>
          ) : (
            <ul className="mt-2 grid gap-1 text-sm">
              {v.decisions.map((d) => (
                <li key={d.id}>
                  <Link className="ds-link" href={`/consola/decizii?post=${encodeURIComponent(p.id)}#${d.id}`}>{d.what}</Link>
                  <span className="text-ink-3">, {decisionRow(store, d).where}{d.chosen ? t('dec.chosen.inline', { chosen: d.chosen }) : t('dec.open.inline')}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3"><ButtonLink variant="secondary" size="sm" href={`/consola/decizii?post=${encodeURIComponent(p.id)}`}>{t('post.propose')}</ButtonLink></p>
        </Card>
            ) },
          ]}
        />
      </div>
  )
}

export default async function Post({ params }: PageProps<'/consola/post/[id]'>) {
  const { t } = await getT()
  return (
    <div>
      <p className="mb-3 text-sm"><Link className="ds-link" href="/consola/structura">{t('post.back')}</Link></p>
      <Suspense fallback={<PageSkeleton />}>
        <Content params={params} />
      </Suspense>
    </div>
  )
}
