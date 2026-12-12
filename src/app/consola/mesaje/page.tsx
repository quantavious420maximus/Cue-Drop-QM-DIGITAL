import { connection } from 'next/server'
import { Suspense } from 'react'
import { Mailbox } from '../../../components/mesaje/mailbox'
import { Badge } from '../../../components/ui/badge'
import { Button } from '../../../components/ui/button'
import { AutoSubmitSelect } from '../../../components/ds/auto-submit'
import { messageTargets } from '../../../domain/mesaje/views'
import { requireView } from '../../../lib/session'
import { readStore } from '../../../twin/request'
import { PageHeader } from '../../../components/ds/page'
import { ButtonLink } from '../../../components/ds/button'
import '../../../components/control/acum.css'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { pageTitle } from '../../../lib/i18n/titles'
import { getT } from '../../../lib/i18n/server'

export async function generateMetadata() {
  return pageTitle('Mesaje')
}

/** `?cutie=department:dep-46`, `?cutie=post:F47` or nothing (everything). */
function parseBox(value: string | string[] | undefined): { box: 'department' | 'post' | null; id: string } {
  const [kind, ...rest] = (typeof value === 'string' ? value : '').split(':')
  const id = rest.join(':')
  return (kind === 'department' || kind === 'post') && id ? { box: kind, id } : { box: null, id: '' }
}

async function Content({ searchParams }: { searchParams: PageProps<'/consola/mesaje'>['searchParams'] }) {
  await connection()
  const store = await readStore()
  await requireView(store, { page: 'harta' })
  const q = await searchParams
  const picked = parseBox(q.cutie)
  const departments = messageTargets(store)
  const { t } = await getT()
  const posts = [...store.posts.values()].filter((p) => p.level === 'sef_departament' || p.level === 'director_directie').sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))
  const label = picked.box === 'department' ? (departments.find((d) => d.id === picked.id)?.name ?? picked.id) : picked.box === 'post' ? (store.posts.get(picked.id)?.title ?? picked.id) : t('msg.all')
  const filter = (
    <form method="get" role="search">
      <label className="grid gap-1 text-sm">
        <span className="text-ink-3">{t('msg.box')}</span>
        <AutoSubmitSelect name="cutie" defaultValue={picked.box ? `${picked.box}:${picked.id}` : ''} data-testid="msg-box">
          <option value="">{t('msg.all')}</option>
          <optgroup label={t('msg.departments')}>
            {departments.map((d) => (
              <option key={d.id} value={`department:${d.id}`}>{d.name}</option>
            ))}
          </optgroup>
          <optgroup label={t('msg.heads')}>
            {posts.map((p) => (
              <option key={p.id} value={`post:${p.id}`}>{p.title}, {p.holder}</option>
            ))}
          </optgroup>
        </AutoSubmitSelect>
      </label>
      {/* the choice sends the form by itself; without scripts the button is the way */}
      <noscript><Button type="submit" variant="ghost">{t('msg.open')}</Button></noscript>
    </form>
  )
  return (
    <div className="ac-page">
      <PageHeader section
        title={t('msg.title')}
        subtitle={<span className="inline-flex flex-wrap items-center gap-2"><Badge tone="warn">{t('fin.demo')}</Badge>
          <span>{t('msg.subtitle')}</span></span>}
        action={<ButtonLink variant="secondary" href="/control">{t('ctl.title')}</ButtonLink>}
      />
      <Mailbox key={`${picked.box}:${picked.id}`} box={{ box: picked.box, boxId: picked.id || null }} label={label} filter={filter} />
    </div>
  )
}

export default function Mesaje({ searchParams }: PageProps<'/consola/mesaje'>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  )
}
