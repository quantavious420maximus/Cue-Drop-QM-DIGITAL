import Link from 'next/link'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { RecordRows, mayKnow } from '../../../../components/dosar/record-rows'
import { Badge } from '../../../../components/ui/badge'
import { Card } from '../../../../components/ui/card'
import { How, PageHeader } from '../../../../components/ds/page'
import { PageSkeleton } from '../../../../components/ds/skeleton'
import { inScope } from '../../../../domain/dosar/access'
import { employeeOf } from '../../../../domain/dosar/employee'
import { NOT_HELD } from '../../../../domain/dosar/registry'
import { dosarSession } from '../../../../lib/dosar-page'
import { getT } from '../../../../lib/i18n/server'
import { pageTitle } from '../../../../lib/i18n/titles'
import { readStore } from '../../../../twin/request'

export async function generateMetadata() {
  return pageTitle('Dosar persoană')
}

async function Content({ params }: { params: PageProps<'/consola/oameni/[id]'>['params'] }) {
  await connection()
  const store = await readStore()
  const session = await dosarSession(store, 'oameni')
  if (!session) notFound()
  const { id } = await params
  const rec = employeeOf(store, decodeURIComponent(id))
  const record = rec as unknown as Record<string, unknown> | undefined
  // a person out of the session's reach does not exist for it
  if (!rec || !record || !inScope(store, session.scope, 'person', record)) notFound()
  const { scope, lang, now } = session
  const T = (ro: string, en: string): string => (lang === 'en' ? en : ro)
  const common = { entity: 'person' as const, record, store, scope, now, lang }
  const sections: { id: string; title: string; classes: ('public' | 'work' | 'contract' | 'personal' | 'pay')[] }[] = [
    { id: 'post', title: T('Post și loc de muncă', 'Post and workplace'), classes: ['public'] },
    { id: 'angajare', title: T('Angajare și contract', 'Employment and contract'), classes: ['work', 'contract'] },
    { id: 'personal', title: T('Date personale', 'Personal data'), classes: ['personal'] },
    { id: 'plata', title: T('Plată', 'Pay'), classes: ['pay'] },
  ]
  return (
    <div className="grid gap-6" data-testid="dosar-persoana">
      <PageHeader
        className="!mb-0"
        title={rec.name}
        subtitle={
          <span className="inline-flex flex-wrap items-center gap-2">
            <Badge tone="accent">{rec.post_title}</Badge>
            <Badge>{T('Date de demo, inventate', 'Demo data, invented')}</Badge>
            <span>{T('Post', 'Post')} {rec.post_id}</span>
          </span>
        }
      />
      {sections.map((s) => {
        const any = s.classes.some((c) => mayKnow(store, scope, 'person', record, c))
        if (!any) return null
        return (
          <Card key={s.id} data-testid={`dosar-sectiune-${s.id}`}>
            <h2 className="ds-section-title">{s.title}</h2>
            <div className="mt-2">
              <RecordRows {...common} classes={s.classes} />
            </div>
          </Card>
        )
      })}
      <How label={T('Ce nu se ține în aplicație', 'What the app does not hold')}>
        <p>{NOT_HELD[lang]}</p>
      </How>
      {session.console ? <p className="text-sm"><Link className="ds-link" href={`/consola/post/${encodeURIComponent(rec.post_id)}`}>{T('Postul acestei persoane', 'The post of this person')}</Link></p> : null}
    </div>
  )
}

export default async function Persoana({ params }: PageProps<'/consola/oameni/[id]'>) {
  const { t } = await getT()
  return (
    <div>
      <p className="mb-3 text-sm"><Link className="ds-link" href="/consola/oameni">{t('post.back.people')}</Link></p>
      <Suspense fallback={<PageSkeleton />}>
        <Content params={params} />
      </Suspense>
    </div>
  )
}
