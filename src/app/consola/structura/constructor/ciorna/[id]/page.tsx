import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { ApplyDraft, RevertApply } from '../../../../../../components/console/apply-draft'
import { OrgBuilder } from '../../../../../../components/console/org-builder'
import { Badge } from '../../../../../../components/ui/badge'
import { Button } from '../../../../../../components/ui/button'
import { Card } from '../../../../../../components/ui/card'
import { compareStructures } from '../../../../../../domain/structura/builder/compare'
import { materialize } from '../../../../../../domain/structura/builder/draft'
import { editorFor } from '../../../../../../domain/structura/builder/rights'
import { TEMPLATES } from '../../../../../../domain/structura/builder/templates'
import { builderData, issuesFor } from '../../../../../../domain/structura/builder/view'
import { currentAccess } from '../../../../../../lib/session'
import { readStore } from '../../../../../../twin/request'
import { deleteDraftAction } from '../../actions'
import { PageHeader, Breadcrumb } from '../../../../../../components/ds/page'
import { PageSkeleton } from '../../../../../../components/ds/skeleton'
import { pageTitle } from '../../../../../../lib/i18n/titles'
import { getT } from '../../../../../../lib/i18n/server'
import { DICT, type Key } from '../../../../../../lib/i18n'
import { tr } from '../../../../../../lib/i18n/glossary-pages'
import { trBuilder } from '../../../../../../lib/i18n/glossary-builder'

export async function generateMetadata() {
  return pageTitle('Ciornă de structură')
}

async function Content({ params }: { params: PageProps<'/consola/structura/constructor/ciorna/[id]'>['params'] }) {
  await connection()
  const { id } = await params
  const store = await readStore()
  const ed = editorFor(store, await currentAccess())
  if (!ed || ed.scope !== 'all') notFound()
  const draft = store.structureDrafts.get(id)
  if (!draft) notFound()
  const { model, skipped } = materialize(draft, new Date())
  const cmp = compareStructures(store, model, { firms: store.firms.values(), contracts: store.contracts.values() })
  const template = TEMPLATES.find((t) => t.id === draft.template)
  const snapshot = store.structureSnapshots.get('latest')
  const data = builderData(model, ed)
  const issues = issuesFor(model, ed)
  const { lang, t } = await getT()
  const num = new Intl.NumberFormat(lang === 'en' ? 'en-GB' : 'ro-RO')
  const changes = draft.ops.length === 1 ? t('org.changes.one') : t('org.changes.many', { n: draft.ops.length })
  return (
    <div className="grid gap-6">
      <div role="note" className="ds-notice" data-tone="warn" data-testid="draft-banner">
        <strong>{t('org.d.banner.strong')}</strong> {t('org.d.banner.text', { name: draft.name, template: tr(lang, template?.name ?? draft.template), changes })}
      </div>
      {skipped.length > 0 && <p role="alert" className="text-sm text-scarlet-ink">{t('org.d.skipped', { n: skipped.length, example: trBuilder(lang, skipped[0].message) })}</p>}

      <Card aria-label={t('org.d.cmp.label')} data-testid="compare">
        <h2 className="ds-section-title">{t('org.d.cmp.title')}</h2>
        <table className="mt-3 w-full table-fixed text-left text-sm">
          <colgroup><col /><col className="w-[28%]" /><col className="w-[28%]" /></colgroup>
          <thead>
            <tr className="text-ink-3">
              <th scope="col" className="py-1 font-medium">{t('org.d.cmp.what')}</th>
              <th scope="col" className="py-1 text-right font-medium">{t('org.d.cmp.active')}</th>
              <th scope="col" className="py-1 text-right font-medium">{t('org.d.cmp.draft')}</th>
            </tr>
          </thead>
          <tbody>
            {cmp.totals.map((row) => (
              <tr key={row.label} className="border-t border-edge">
                <th scope="row" className="py-1 font-normal">{tr(lang, row.label)}</th>
                <td className="py-1 text-right tabular-nums">{num.format(row.active)}</td>
                <td className="py-1 text-right tabular-nums">{num.format(row.draft)}</td>
              </tr>
            ))}
            <tr className="border-t border-edge align-top" data-testid="affected-row">
              <th scope="row" className="py-1 font-normal">{t('org.d.affected')}</th>
              <td className="py-1 text-right tabular-nums">0</td>
              <td className="py-1 text-right">
                <span className="tabular-nums">{cmp.affected.contracts.count === 1 ? t('org.d.contract.one') : t('org.d.contract.many', { n: cmp.affected.contracts.count })} · {cmp.affected.firms.count === 1 ? t('org.d.firm.one') : t('org.d.firm.many', { n: cmp.affected.firms.count })}</span>
                {(cmp.affected.contracts.count > 0 || cmp.affected.firms.count > 0) && (
                  <details className="mt-1 text-xs text-ink-3">
                    <summary className="cursor-pointer">{t('org.d.affected.who')}</summary>
                    {cmp.affected.firms.names.length > 0 && <p className="mt-1">{t('org.d.affected.firms', { list: cmp.affected.firms.names.join(', ') })}</p>}
                    {cmp.affected.contracts.names.length > 0 && <p className="mt-1">{t('org.d.affected.contracts', { list: cmp.affected.contracts.names.join('; ') })}</p>}
                  </details>
                )}
              </td>
            </tr>
          </tbody>
        </table>
        <h3 className="mt-4 font-semibold">{t('org.d.byDirection')}</h3>
        <table className="mt-1 w-full table-fixed text-left text-sm">
          <colgroup><col /><col className="w-[28%]" /><col className="w-[28%]" /></colgroup>
          <tbody>
            {cmp.directions.map((d) => (
              <tr key={d.id} className="border-t border-edge">
                <th scope="row" className="py-1 font-normal">{d.name}</th>
                <td className="py-1 text-right tabular-nums">{d.active.departments} · {num.format(d.active.posts)}</td>
                <td className="py-1 text-right tabular-nums">{d.draft ? `${d.draft.departments} · ${num.format(d.draft.posts)}` : <Badge tone="neutral">{t('org.d.absent')}</Badge>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div>
            <h3 className="font-semibold">{t('org.d.onlyActive')}</h3>
            <p className="text-xs text-ink-3">{cmp.departments.only_active.length === 0 ? t('org.d.onlyActive.none') : t('org.d.onlyActive.some')}</p>
            <ul className="mt-1 grid gap-0.5 text-sm">{cmp.departments.only_active.map((n) => <li key={n}>{n}</li>)}</ul>
          </div>
          <div>
            <h3 className="font-semibold">{t('org.d.onlyDraft')}</h3>
            <ul className="mt-1 grid gap-0.5 text-sm">
              {cmp.departments.only_draft.length === 0 && cmp.departments.renamed.length === 0 && <li className="text-ink-3">{t('org.d.onlyDraft.none')}</li>}
              {cmp.departments.only_draft.map((n) => <li key={n}>{t('org.d.new', { name: n })}</li>)}
              {cmp.departments.renamed.map((r) => <li key={r.id}>{r.from} → {r.to}</li>)}
            </ul>
          </div>
        </div>
        <p className="mt-3 text-xs text-ink-3">
          {t('org.d.posts', { active: num.format(cmp.posts.only_active), draft: num.format(cmp.posts.only_draft), retitled: cmp.posts.retitled, moved: cmp.posts.moved, places: cmp.places.map((p) => `${`punct.kind.${p.kind}` in DICT.ro ? t(`punct.kind.${p.kind}` as Key).toLowerCase() : p.kind} ${p.active} → ${p.draft}`).join(' · ') })}
        </p>
      </Card>

      <Card aria-label={t('org.apply')}>
        <h2 className="ds-section-title">{t('org.apply')}</h2>
        <p className="mt-1 mb-3 text-sm text-ink-3">{t('org.d.apply.text')}</p>
        <ApplyDraft draftId={draft.id} />
        {snapshot && (
          <div className="mt-4 border-t border-edge pt-3">
            <RevertApply draftName={snapshot.draft_name} appliedAt={snapshot.applied_at} byLabel={snapshot.by_label} />
          </div>
        )}
      </Card>

      <Card aria-label={t('org.d.edit')}>
        <h2 className="ds-section-title">{t('org.d.edit')}</h2>
        <p className="mt-1 text-sm text-ink-3">{t('org.d.edit.text')}</p>
        <div className="mt-3">
          <OrgBuilder data={data} draftId={draft.id} history={{ can_undo: draft.ops.length > 0, can_redo: false, log: [], draft_ops: draft.ops.length }} issues={issues} canAddScene />
        </div>
      </Card>

      <form action={deleteDraftAction}>
        <input type="hidden" name="id" value={draft.id} />
        <Button type="submit" variant="ghost" aria-label={t('org.d.delete.aria', { name: draft.name })}>{t('org.d.delete')}</Button>
      </form>
    </div>
  )
}

export default async function Draft({ params }: PageProps<'/consola/structura/constructor/ciorna/[id]'>) {
  const { t } = await getT()
  return (
    <div>
      <PageHeader breadcrumb={<Breadcrumb items={[{ label: t('org.crumb'), href: '/consola/structura' }, { label: t('org.b.label'), href: '/consola/structura/constructor' }, { label: t('org.d.cmp.draft') }]} />} title={t('org.d.title')} />
      <div>
        <Suspense fallback={<PageSkeleton />}>
          <Content params={params} />
        </Suspense>
      </div>
    </div>
  )
}
