import Link from 'next/link'
import '../../../../components/console/titanium-b.css'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { CalmTabs } from '../../../../components/console/calm-tabs'
import { Suspense } from 'react'
import { RevertApply } from '../../../../components/console/apply-draft'
import { OrgBuilder } from '../../../../components/console/org-builder'
import { Card } from '../../../../components/ui/card'
import { Button } from '../../../../components/ui/button'
import { field } from '../../../../components/ui/field'
import { editorFor } from '../../../../domain/structura/builder/rights'
import { builderScreen } from '../../../../domain/structura/builder/screen'
import { reduced, sizeOf, TEMPLATES } from '../../../../domain/structura/builder/templates'
import { currentAccess } from '../../../../lib/session'
import { readStore } from '../../../../twin/request'
import { createDraftAction } from './actions'
import { How, PageHeader, Breadcrumb } from '../../../../components/ds/page'
import { PageSkeleton } from '../../../../components/ds/skeleton'
import { pageTitle } from '../../../../lib/i18n/titles'
import { getT } from '../../../../lib/i18n/server'
import { tr } from '../../../../lib/i18n/glossary-pages'

export async function generateMetadata() {
  return pageTitle('Constructor de organigramă')
}

async function Content({ searchParams }: { searchParams: PageProps<'/consola/structura/constructor'>['searchParams'] }) {
  await connection() // the structure changes with every edit
  const store = await readStore()
  const ed = editorFor(store, await currentAccess())
  if (!ed) notFound()
  const screen = builderScreen(store, ed)
  const all = ed.scope === 'all'
  const scope = ed.scope === 'all' ? null : store.departments.get(ed.scope.department_id)
  const drafts = [...store.structureDrafts.values()].sort((a, b) => b.created_at.localeCompare(a.created_at))
  const failed = (await searchParams).eroare === 'ciorna'
  const snapshot = all ? store.structureSnapshots.get('latest') : undefined
  const { lang, t } = await getT()
  return (
    <div className="grid gap-4">
      <How label={t('org.b.how')}>
        <p>
          {all ? t('org.b.scope.all') : t('org.b.scope.dep', { name: scope?.name ?? '' })} {t('org.b.how.text')}
        </p>
      </How>
      {snapshot && (
        <Card aria-label={t('org.b.prev')} data-testid="previous-structure">
          <h2 className="ds-section-title">{t('org.b.prev')}</h2>
          <div className="mt-2"><RevertApply draftName={snapshot.draft_name} appliedAt={snapshot.applied_at} byLabel={snapshot.by_label} /></div>
        </Card>
      )}
      <CalmTabs
        label={t('calm.builder.tabs')}
        initial={failed ? 'sablon' : undefined}
        tabs={[
          { id: 'structura', label: t('calm.builder.tab.now'), body: (
      <Card aria-label={t('org.b.label')}>
        <OrgBuilder data={screen.data} history={screen.history} issues={screen.issues} canAddScene={all} />
      </Card>
          ) },
          ...(all
            ? [{ id: 'sablon', label: t('org.b.tpl.title'), count: drafts.length, body: (
        <Card aria-label={t('org.b.tpl.label')} data-testid="templates">
          <h2 className="ds-section-title">{t('org.b.tpl.title')}</h2>
          <p className="mt-1 text-sm text-ink-3">{t('org.b.tpl.text')}</p>
          {failed && <p role="alert" className="mt-2 text-sm text-scarlet-ink">{t('org.b.tpl.failed')}</p>}
          {/* one form: the kind of event is a group of radio cards, then one name and one button */}
          <form action={createDraftAction} className="mt-4 grid gap-4" data-testid="template-form">
            <fieldset className="grid gap-2">
              <legend className="ds-subtitle mb-2">{t('org.b.tpl.pick')}</legend>
              <div className="ds-choices md:grid-cols-2">
                {TEMPLATES.map((tpl, i) => {
                  const size = sizeOf(reduced(tpl))
                  return (
                    <label key={tpl.id} className="ds-choice ds-choice-card" data-template={tpl.id}>
                      <input type="radio" name="template" value={tpl.id} defaultChecked={i === 0} required />
                      <span className="grid min-w-0 gap-0.5">
                        <span className="ds-title">{tr(lang, tpl.name)}</span>
                        <span className="ds-subtitle">{tr(lang, tpl.blurb)}</span>
                        <span className="text-xs text-ink-3">{t('org.b.tpl.size', { directions: size.directions, departments: size.departments, subs: size.subdepartments, posts: size.posts, places: size.workPoints })}</span>
                      </span>
                    </label>
                  )
                })}
              </div>
            </fieldset>
            <div className="flex flex-wrap items-end gap-2">
              <label className="grid min-w-0 flex-1 gap-1 sm:max-w-sm">
                <span className="ds-subtitle">{t('org.b.tpl.name')}</span>
                <input name="name" required maxLength={80} className={field} autoComplete="off" />
              </label>
              <Button type="submit">{t('org.b.tpl.make')}</Button>
            </div>
          </form>
          {drafts.length > 0 && (
            <div className="mt-5">
              <h3 className="font-semibold">{t('org.b.drafts')}</h3>
              <ul className="mt-2 grid gap-1 text-sm" data-testid="drafts">
                {drafts.map((d) => (
                  <li key={d.id}>
                    <Link className="ds-link" href={`/consola/structura/constructor/ciorna/${encodeURIComponent(d.id)}`}>{d.name}</Link>{' '}
                    <span className="text-ink-3">· {t('org.b.draft.tpl', { name: tr(lang, TEMPLATES.find((x) => x.id === d.template)?.name ?? d.template) })} · {d.ops.length === 1 ? t('org.changes.one') : t('org.changes.many', { n: d.ops.length })}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
            ) }]
            : []),
        ]}
      />
    </div>
  )
}

export default async function Constructor({ searchParams }: PageProps<'/consola/structura/constructor'>) {
  const { t } = await getT()
  return (
    <div>
      <PageHeader breadcrumb={<Breadcrumb items={[{ label: t('org.crumb'), href: '/consola/structura' }, { label: t('org.b.label') }]} />} title={t('org.builder')} />
      <div>
        <Suspense fallback={<PageSkeleton />}>
          <Content searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  )
}
