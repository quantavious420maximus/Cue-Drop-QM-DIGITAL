import Link from 'next/link'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { Notice, PageHeader } from '../../../../../components/ds/page'
import { PageSkeleton } from '../../../../../components/ds/skeleton'
import { Button, ButtonLink } from '../../../../../components/ui/button'
import { Card } from '../../../../../components/ui/card'
import { field } from '../../../../../components/ui/field'
import { mayManageEvents } from '../../../../../domain/evenimente/events'
import { eventStore } from '../../../../../domain/evenimente/scoped'
import { isEditAct, MAX_EVENT_EDITS, opFromForm, previewEventEdit, type EditAct } from '../../../../../domain/evenimente/structure'
import { LangProvider } from '../../../../../lib/i18n/client'
import { getT } from '../../../../../lib/i18n/server'
import { pageTitle } from '../../../../../lib/i18n/titles'
import { currentAccess } from '../../../../../lib/session'
import { readStore } from '../../../../../twin/request'
import { applyEditAction, undoEditAction } from './actions'

export async function generateMetadata() {
  return pageTitle('Structura evenimentului')
}

const one = (v: string | string[] | undefined): string => (typeof v === 'string' ? v : '')
const LIST_ID = 'ev-structure-nodes'
const ACTS: readonly EditAct[] = ['rename', 'remove', 'add']
/** The codes the screen has a sentence for; any other is shown as the general one. */
const KNOWN = new Set(['NOT_ALLOWED', 'EVENT_NOT_FOUND', 'NO_TEMPLATE', 'OP_NOT_ALLOWED', 'EDIT_LIMIT', 'EDIT_STALE', 'NOTHING', 'NOT_FOUND', 'BAD_NAME', 'HAS_CHILDREN', 'BAD_PARENT', 'NO_HEAD', 'INVALID', 'ID_TAKEN', 'REFUSED', 'BLOCKED_holder', 'BLOCKED_history', 'BLOCKED_dispatch_request'])
const word = (code: string): string => `ev.se.e.${KNOWN.has(code) ? code : 'UNKNOWN'}`

async function Content({ params, searchParams }: { params: PageProps<'/consola/evenimente/[id]/structura'>['params']; searchParams: PageProps<'/consola/evenimente/[id]/structura'>['searchParams'] }) {
  await connection() // the structure changes with every edit
  const real = await readStore()
  const access = await currentAccess()
  if (!mayManageEvents(access)) notFound()
  const { id } = await params
  const event = real.evenimente.get(id)
  const view = event ? eventStore(real, id) : null
  if (!event || !view) notFound()
  const query = await searchParams
  const { t, lang } = await getT()
  const now = new Date()
  const base = `/consola/evenimente/${id}`
  const act = one(query.act)
  const code = one(query.cod).trim()
  const name = one(query.nume).trim()
  const codes = one(query.e) === '' ? [] : one(query.e).split(',').slice(0, 5)
  const edits = event.edits ?? []
  const op = isEditAct(act) && code !== '' ? opFromForm(view, act, code, name) : null
  const preview = isEditAct(act) && code !== '' ? (op ? previewEventEdit(real, access, id, op, now) : null) : null
  const history = real.journal.all().filter((e) => e.type === 'evenimente.structure_edited' && e.subject === id).slice(-8).reverse()
  const nodes = [
    ...[...view.subdepartments.values()].map((x) => ({ id: x.id, name: x.name })),
    ...[...view.departments.values()].map((x) => ({ id: x.id, name: x.name })),
    ...[...view.posts.values()].map((x) => ({ id: x.id, name: x.title })),
  ]

  return (
    <LangProvider lang={lang}>
      <div className="grid gap-6">
        <PageHeader
          title={t('ev.se.title')}
          subtitle={`${event.name} · ${t('ev.se.sub', { posts: view.posts.size, teams: view.subdepartments.size })}`}
          breadcrumb={
            <Link className="ds-link" href={base}>
              {event.name}
            </Link>
          }
        />
        {event.template === null ? (
          <div className="grid justify-items-start gap-3">
            <Notice tone="warn">{t('ev.e.NO_TEMPLATE')}</Notice>
            <ButtonLink href={`${base}?pas=2`} data-testid="se-pick-template">{t('ev.se.pick')}</ButtonLink>
          </div>
        ) : (
          <>
            <Notice tone="neutral" data-testid="se-scope">
              {t('ev.se.scope')}
            </Notice>
            {one(query.ok) === '1' && (
              <Notice tone="ok" role="status" data-testid="se-done">
                {t('ev.se.done')}
              </Notice>
            )}
            {one(query.ok) === '2' && (
              <Notice tone="ok" role="status" data-testid="se-undone">
                {t('ev.se.undone')}
              </Notice>
            )}
            {codes.length > 0 && (
              <Notice tone="scarlet" role="alert" data-testid="se-errors">
                {codes.map((c) => (
                  <p key={c}>{t(word(c) as 'ev.se.e.UNKNOWN')}</p>
                ))}
              </Notice>
            )}

            <Card className="grid gap-4" data-testid="se-form">
              <h2 className="ds-section-title">{t('ev.se.form.title')}</h2>
              <form method="get" className="grid gap-3 md:grid-cols-[12rem_1fr_1fr_auto] md:items-end">
                <label className="grid gap-1">
                  <span className="ds-subtitle">{t('ev.se.f.act')}</span>
                  <select name="act" defaultValue={isEditAct(act) ? act : 'rename'} className={field}>
                    {ACTS.map((a) => (
                      <option key={a} value={a}>
                        {t(`ev.se.act.${a}` as 'ev.se.act.rename')}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-1">
                  <span className="ds-subtitle">{t('ev.se.f.code')}</span>
                  <input name="cod" defaultValue={code} list={LIST_ID} required className={field} autoComplete="off" />
                </label>
                <label className="grid gap-1">
                  <span className="ds-subtitle">{t('ev.se.f.name')}</span>
                  <input name="nume" defaultValue={name} maxLength={80} className={field} autoComplete="off" />
                </label>
                <Button type="submit" data-testid="se-preview">
                  {t('ev.se.preview')}
                </Button>
              </form>
              <p className="ds-subtitle">{t('ev.se.f.hint')}</p>
              <datalist id={LIST_ID}>
                {nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name}
                  </option>
                ))}
              </datalist>
            </Card>

            {isEditAct(act) && code !== '' && (
              <Card className="grid gap-3" data-testid="se-preview-card">
                <h2 className="ds-section-title">{t('ev.se.preview.title')}</h2>
                {!op && <Notice tone="warn">{t('ev.se.nocode', { code })}</Notice>}
                {preview && !preview.ok && (
                  <Notice tone="warn" role="status" data-testid="se-refused">
                    {t(word(preview.errors[0].code) as 'ev.se.e.UNKNOWN')}
                  </Notice>
                )}
                {preview && preview.ok && (
                  <>
                    <p className="ds-body" data-testid="se-label">
                      {t(`ev.se.what.${act}` as 'ev.se.what.rename', { code, name })}
                    </p>
                    <p className="ds-subtitle">{t('ev.se.counts', { added: preview.value.added, removed: preview.value.removed_posts, teams: preview.value.removed_teams, renamed: preview.value.renamed })}</p>
                    {preview.value.blockers.length > 0 ? (
                      <Notice tone="scarlet" role="alert" data-testid="se-blockers">
                        <p className="ds-title">{t('ev.se.blocked')}</p>
                        <ul className="grid gap-1">
                          {preview.value.blockers.map((b) => (
                            <li key={b.code}>{KNOWN.has(`BLOCKED_${b.code}`) && b.code !== 'dispatch_request' ? t(`ev.se.b.${b.code}` as 'ev.se.b.holder', { n: b.count }) : b.message}</li>
                          ))}
                        </ul>
                      </Notice>
                    ) : (
                      <form action={applyEditAction} className="flex flex-wrap items-center gap-3">
                        <input type="hidden" name="id" value={id} />
                        <input type="hidden" name="act" value={act} />
                        <input type="hidden" name="cod" value={code} />
                        <input type="hidden" name="nume" value={name} />
                        <input type="hidden" name="fp" value={preview.value.fingerprint} />
                        <Button type="submit" data-testid="se-apply">
                          {t('ev.se.apply')}
                        </Button>
                        <Link className="ds-link" href={`${base}/structura`}>
                          {t('ev.se.cancel')}
                        </Link>
                      </form>
                    )}
                  </>
                )}
              </Card>
            )}

            <Card className="grid gap-3" data-testid="se-history">
              <h2 className="ds-section-title">{t('ev.se.history.title')}</h2>
              <p className="ds-subtitle">{t('ev.se.history.count', { n: edits.length, max: MAX_EVENT_EDITS })}</p>
              {history.length === 0 ? (
                <p className="ds-body">{t('ev.se.history.none')}</p>
              ) : (
                <ul className="grid gap-1">
                  {history.map((h) => (
                    <li key={h.id} className="ds-body">
                      {h.data.op === 'rename' || h.data.op === 'delete' || h.data.op === 'add' || h.data.op === 'undo' ? t(`ev.se.hist.${h.data.op}` as 'ev.se.hist.rename', { code: String(h.data.code ?? ''), name: String(h.data.name ?? '') }) : String(h.data.label ?? '')}
                    </li>
                  ))}
                </ul>
              )}
              {edits.length > 0 && (
                <form action={undoEditAction}>
                  <input type="hidden" name="id" value={id} />
                  <Button type="submit" variant="ghost" data-testid="se-undo">
                    {t('ev.se.undo')}
                  </Button>
                </form>
              )}
            </Card>
          </>
        )}
      </div>
    </LangProvider>
  )
}

export default function Structura({ params, searchParams }: PageProps<'/consola/evenimente/[id]/structura'>) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  )
}
