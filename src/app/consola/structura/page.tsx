import Link from 'next/link'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { OrgExplorer } from '../../../components/control/org-explorer'
import { TeamTreeView } from '../../../components/echipa-arbore/team-tree'
import { ViewSwitch } from '../../../components/echipa-arbore/view-switch'
import { Badge } from '../../../components/ui/badge'
import { Button } from '../../../components/ui/button'
import { Figures, Lead, SeeAlso } from '../../../components/console/calm'
import { Frame, Panel } from '../../../components/console/titanium'
import { field } from '../../../components/ui/field'
import { scopeForAccess } from '../../../domain/control/scope'
import { search } from '../../../domain/structura/search'
import { teamTree } from '../../../domain/structura/team-tree'
import { viewOf } from '../../../domain/structura/team-tree-view'
import { tree } from '../../../domain/structura/tree'
import { currentAccess, requireView } from '../../../lib/session'
import { readStore } from '../../../twin/request'
import { setDepartmentEnabledAction } from './actions'
import { PageHeader } from '../../../components/ds/page'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { pageTitle } from '../../../lib/i18n/titles'
import { getT } from '../../../lib/i18n/server'
import { ButtonLink } from '../../../components/ds/button'

export async function generateMetadata() {
  return pageTitle('Structura')
}

async function Content({ searchParams }: { searchParams: PageProps<'/consola/structura'>['searchParams'] }) {
  await connection() // a department can be switched on or off at any time
  const store = await readStore()
  await requireView(store, { page: 'harta' })
  const { q, vedere, nod } = await searchParams
  const text = typeof q === 'string' ? q : ''
  if (viewOf(vedere) === 'arbore') {
    // the tree is cut on the server to what this session may open: the same scope Event Control's explorer uses, never wider than the page's own check above
    const now = new Date()
    const scope = scopeForAccess(store, await currentAccess(), now)
    return (
      <Frame>
        <ViewSwitch value="arbore" />
        <TeamTreeView tree={teamTree(store, scope, now)} initialOpen={typeof nod === 'string' ? nod : null} initialQuery={text} />
      </Frame>
    )
  }
  const found = text.trim() === '' ? null : search(store, text)
  const directions = tree(store)
  const departments = directions.flatMap((d) => d.departments)
  const on = departments.filter((d) => d.enabled).length
  const { lang, t } = await getT()
  const n = (v: number): string => new Intl.NumberFormat(lang === 'en' ? 'en-GB' : 'ro-RO').format(v)
  return (
    <Frame>
      <ViewSwitch value="lista" />
      <Figures
        kpi className="tb-kpis"
        stats={[
          { art: 'building', label: t('org.stat.directions'), value: n(directions.length) },
          { art: 'report', label: t('org.stat.departments'), value: n(departments.length), detail: t('calm.org.departments.d', { on, subs: n(departments.reduce((sum, d) => sum + d.subdepartments, 0)) }) },
          { art: 'people', label: t('org.stat.posts'), value: n(store.posts.size) },
          { art: 'pin', label: t('org.stat.places'), value: n(store.workPoints.size) },
        ]}
      />
      <Panel title={t('org.tree.title')} sub={t('org.tree.help')} aria-label={t('org.tree.label')}>
        <form method="get" className="tb-tools" role="search">
          <label className="flex-1">
            <span>{t('org.search.label')}</span>
            <input type="hidden" name="vedere" value="lista" />
            <input name="q" defaultValue={text} className={field} placeholder={t('org.search.ph')} />
          </label>
          <Button type="submit" variant="ghost">{t('org.search.go')}</Button>
        </form>
        <OrgExplorer start={{ kind: 'root', id: '' }} linkPosts />
      </Panel>

      {found && (
        <Panel aria-label={t('org.results.label')} title={t('org.results.title', { q: text.trim() })}>
          {found.text.length < 2 && <p className="mt-2 text-sm text-ink-3">{t('org.results.short')}</p>}
          {found.departments.length > 0 && (
            <ul className="mt-3 grid gap-1 text-sm">
              {found.departments.map((d) => (
                <li key={d.id}>
                  {t('org.results.department')} <Link className="ds-link" href={`/consola/departament/${encodeURIComponent(d.id)}`}>{d.code} · {d.name}</Link>
                </li>
              ))}
            </ul>
          )}
          {found.posts.length > 0 && (
            <ul className="mt-3 grid gap-1 text-sm" data-testid="rezultate-posturi">
              {found.posts.map((p) => (
                <li key={p.id} className="flex flex-wrap items-baseline gap-x-2">
                  <Link className="ds-link" href={`/consola/post/${encodeURIComponent(p.id)}`}>{p.title}</Link>
                  <span>{p.holder}</span>
                  <span className="text-ink-3">{store.workPoints.get(p.work_point_id)?.display_name}</span>
                </li>
              ))}
            </ul>
          )}
          {found.truncated && <p className="mt-2 text-sm text-ink-3">{t('org.results.more')}</p>}
          {found.text.length >= 2 && found.posts.length === 0 && found.departments.length === 0 && <p className="mt-2 text-sm text-ink-3">{t('org.results.none')}</p>}
        </Panel>
      )}

      <details className="ds-card tb-panel tb-fold">
        <summary>{t('org.toggle.title')}</summary>
        <div className="tb-panel-body">
          {directions.map((direction) => (
            <section key={direction.id} aria-labelledby={direction.id}>
              <h2 id={direction.id} className="text-sm font-semibold">{direction.nr}. {direction.name}</h2>
              <ul className="mt-1 grid gap-1">
                {direction.departments.map((d) => (
                  <li key={d.id} className={`flex flex-wrap items-center gap-3 text-sm ${d.enabled ? '' : 'opacity-60'}`}>
                    {d.enabled ? <Link className="ds-link" href={`/consola/departament/${encodeURIComponent(d.id)}`}>{d.code} · {d.name}</Link> : <span>{d.code} · {d.name}</span>}
                    <Badge tone={d.enabled ? 'success' : 'neutral'}>{d.enabled ? t('org.on') : t('org.off')}</Badge>
                    <span className="text-xs text-ink-3">{t('org.toggle.size', { subs: d.subdepartments, posts: d.posts })}</span>
                    <form action={setDepartmentEnabledAction} className="ml-auto">
                      <input type="hidden" name="id" value={d.id} />
                      <input type="hidden" name="enabled" value={d.enabled ? 'nu' : 'da'} />
                      <Button type="submit" variant="ghost" aria-label={t(d.enabled ? 'org.toggle.stop.aria' : 'org.toggle.start.aria', { name: d.name })}>{d.enabled ? t('org.toggle.stop') : t('org.toggle.start')}</Button>
                    </form>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </details>
      <SeeAlso store={store} pages={['oameni', 'acreditari', 'firme', 'control']} />
    </Frame>
  )
}

export default async function Structura({ searchParams }: PageProps<'/consola/structura'>) {
  const { t } = await getT()
  return (
    <div>
      <PageHeader section title={t('org.title')} subtitle={<Lead text={t('org.subtitle')}><p>{t('org.note')}</p></Lead>} action={<ButtonLink href="/consola/structura/constructor" variant="secondary">{t('org.builder')}</ButtonLink>} />
      <div>
        <Suspense fallback={<PageSkeleton />}>
          <Content searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  )
}
