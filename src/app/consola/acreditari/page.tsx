import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { Notice, PageHeader } from '../../../components/ds/page'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { Figures, Lead, SeeAlso } from '../../../components/console/calm'
import { Frame, Panel } from '../../../components/console/titanium'
import { Badge } from '../../../components/ui/badge'
import { Button } from '../../../components/ui/button'
import { ButtonLink } from '../../../components/ds/button'
import { field } from '../../../components/ui/field'
import { Table, Td, Th } from '../../../components/ui/table'
import { missingAccreditations } from '../../../domain/acreditari/backfill'
import { ruleRows } from '../../../domain/acreditari/rules'
import { MAX_ACCREDITATION_HOURS } from '../../../domain/acreditari/types'
import { zoneChoices } from '../../../domain/acreditari/zones'
import { accreditationRows } from '../../../domain/acreditari/view'
import type { AccreditationState } from '../../../domain/acreditari/types'
import { peopleScope } from '../../../domain/oameni/scope'
import { LangProvider } from '../../../lib/i18n/client'
import { formatDate, formatTime, type Lang } from '../../../lib/i18n/lang'
import { getT } from '../../../lib/i18n/server'
import { pageTitle } from '../../../lib/i18n/titles'
import { currentAccess, mayView, requireView } from '../../../lib/session'
import { pageStore } from '../../../twin/active'
import { issueMissingAction, resetRuleAction, revokeFrontrowAction, saveRuleAction } from './actions'
import { readStore } from '../../../twin/request'

export async function generateMetadata() {
  return pageTitle('Acreditări')
}

const TONE: Record<AccreditationState, 'success' | 'error' | 'neutral' | 'warn'> = { activa: 'success', retrasa: 'error', expirata: 'neutral', inca_nevalabila: 'warn' }
const when = (lang: Lang, iso: string): string => `${formatDate(lang, iso)}, ${formatTime(lang, iso)}`

const one = (v: string | string[] | undefined): string => (typeof v === 'string' ? v : '')
/** The codes of the actions that have a sentence; any other is the general one. */
const KNOWN = new Set(['NOT_ALLOWED', 'BAD_TYPE', 'BAD_HOURS', 'BAD_ZONE', 'NO_ZONES'])

async function Content({ searchParams }: { searchParams: PageProps<'/consola/acreditari'>['searchParams'] }) {
  await connection() // accreditations change with every invitation, revocation and scan
  const { store, event } = await pageStore(await readStore())
  await requireView(store, { page: 'oameni' })
  const now = new Date()
  const access = await currentAccess()
  const scope = peopleScope(store, access, now)
  if (!scope) notFound()
  const { lang, t } = await getT()
  const all = accreditationRows(store, scope, now)
  // the demo badges of Frontrow are in the list, labelled, but they are not staff: the four figures below count the staff badges only
  const rows = all.filter((r) => !r.frontrow)
  const fanRows = all.length - rows.length
  const active = rows.filter((r) => r.state === 'activa').length
  const inside = rows.filter((r) => r.inside).length
  // the gate reader scans the demo event's gates: a prepared event has none yet
  const canGate = event === null && (await mayView(store, { page: 'poarta' }, now))
  const query = await searchParams
  const ok = one(query.ok)
  const error = one(query.e)
  const organiser = scope.all
  const missing = organiser ? missingAccreditations(store).length : 0
  const zones = zoneChoices(store)
  const issued = /^issued:(\d+):(\d+)$/.exec(ok)

  return (
    <LangProvider lang={lang}>
      <Frame>
        {event && (
          <Notice tone="brand" data-testid="acr-event-note">
            {t('ev.acr.note', { name: event.name })}
          </Notice>
        )}
        {issued && (
          <Notice tone="ok" role="status" data-testid="acr-issued">
            {t('acr.missing.done', { n: issued[1] })} {Number(issued[2]) > 0 && t('acr.missing.skipped', { n: issued[2] })}
          </Notice>
        )}
        {ok === 'frontrow-revoked' && (
          <Notice tone="ok" role="status" data-testid="acr-frontrow-revoked">
            {t('acr.frontrow.revoked')}
          </Notice>
        )}
        {(ok === 'rule' || ok === 'reset' || ok === 'same') && (
          <Notice tone="ok" role="status" data-testid="acr-rule-done">
            {t(`acr.rules.done.${ok}` as 'acr.rules.done.rule')}
          </Notice>
        )}
        {error !== '' && (
          <Notice tone="scarlet" role="alert" data-testid="acr-error">
            {t(`acr.rules.e.${KNOWN.has(error) ? error : 'UNKNOWN'}` as 'acr.rules.e.UNKNOWN')}
          </Notice>
        )}
        {organiser && missing > 0 && (
          <Panel
            data-testid="acr-missing"
            title={t('acr.missing.title')}
            sub={t('acr.missing.body', { n: missing })}
            action={
              <form action={issueMissingAction}>
                <input type="hidden" name="eveniment" value={event?.id ?? ''} />
                <Button type="submit" data-testid="acr-issue-missing">
                  {t('acr.missing.go')}
                </Button>
              </form>
            }
          />
        )}
        <Figures
          kpi className="tb-kpis"
          stats={[
            { art: 'badge', label: t('acr.k.total'), value: rows.length, detail: t('acr.k.total.d') },
            { art: 'check', label: t('acr.k.active'), value: active, detail: t('acr.k.active.d') },
            { art: 'gate', label: t('acr.k.inside'), value: inside, detail: t('acr.k.inside.d') },
            { art: 'shield', label: t('acr.k.stopped'), value: rows.length - active, detail: t('acr.k.stopped.d') },
          ]}
        />
        <Panel
          titleId="lista-acreditari"
          title={t('tb.acr.list')}
          sub={
            <>
          {scope.all ? t('acr.scope.all') : t('acr.scope.dept')}{' '}
          <a className="ds-link" href={`/consola/export/oameni/acreditari${event ? `?eveniment=${event.id}` : ''}`} download data-testid="acr-csv" title={t('acr.export.note')}>
            {t('acr.export')}
          </a>
              {fanRows > 0 && (
                <span className="block" data-testid="acr-frontrow-count">
                  {t('acr.frontrow.count', { n: fanRows })}
                </span>
              )}
            </>
          }
        >
        {all.length === 0 ? (
          <div className="tb-item text-center justify-items-center !gap-3 !py-6" data-testid="acr-empty">
            <p className="ds-title">{t('acr.empty')}</p>
            <p className="ds-subtitle">{t('acr.empty.sub')}</p>
            {organiser && <ButtonLink href="/consola/oameni" variant="secondary">{t('nav.oameni')}</ButtonLink>}
          </div>
        ) : (
          <Table bare search className="orbit-records" aria-label={t('acr.title')} data-testid="acr-table">
            <thead>
              <tr>
                <Th>{t('acr.th.person')}</Th>
                <Th>{t('acr.th.type')}</Th>
                <Th>{t('acr.th.post')}</Th>
                <Th>{t('acr.th.zones')}</Th>
                <Th>{t('acr.th.valid')}</Th>
                <Th>{t('acr.th.state')}</Th>
                <Th>{t('acr.th.inside')}</Th>
                <Th>{t('acr.th.code')}</Th>
              </tr>
            </thead>
            <tbody>
              {all.map((r) => (
                <tr key={r.id} data-state={r.state} data-type={r.type} data-source={r.frontrow ? 'frontrow' : undefined}>
                  <Td role="primary">
                    <span aria-hidden="true" className="orbit-avatar">{r.person.trim().slice(0, 1)}</span><span className="ds-title">{r.person}</span>
                    {r.frontrow && (
                      <span className="block">
                        <Badge tone="accent" data-testid="acr-frontrow-tag" title={t('acr.frontrow.note')}>
                          {t('acr.frontrow.tag')}
                        </Badge>
                      </span>
                    )}
                  </Td>
                  <Td role="meta">{t(`acr.type.${r.type}`)}</Td>
                  <Td role="meta">
                    {r.post}
                    <span className="ds-subtitle block">{r.post_id}</span>
                  </Td>
                  <Td role="detail">
                    <details>
                      <summary>{t('acr.th.zones')} ({r.zones.length})</summary>
                      {r.zones.map(z => z.name).join(', ')}
                    </details>
                  </Td>
                  <Td role="meta" labelled>{when(lang, r.valid_until)}</Td>
                  <Td role="value">
                    <Badge tone={TONE[r.state]}>{t(`acr.st.${r.state}`)}</Badge>
                  </Td>
                  <Td role="meta" labelled>
                    {r.inside ? t('acr.inside.yes') : t('acr.inside.no')}
                    {r.last_gate && <span className="ds-subtitle block">{r.last_gate}</span>}
                  </Td>
                  <Td role="action">
                    <span className="ds-subtitle">...{r.code_tail}</span>
                    {r.frontrow && organiser && r.state !== 'retrasa' && (
                      <form action={revokeFrontrowAction}>
                        <input type="hidden" name="acreditare" value={r.id} />
                        <Button type="submit" variant="ghost" data-testid={`acr-frontrow-revoke-${r.frontrow.request_id}`}>
                          {t('acr.frontrow.revoke')}
                        </Button>
                      </form>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        </Panel>
        {organiser && (
          <details id="reguli" className="ds-card tb-panel tb-fold scroll-mt-4" data-testid="acr-rules" open={(ok !== '' && ok !== 'frontrow-revoked') || error !== ''}>
            <summary>{t('acr.rules.title')}</summary>
            <div className="tb-panel-body">
            <p className="tb-quiet">{t('acr.rules.sub')}</p>
            <div className="grid gap-4 lg:grid-cols-2">
              {ruleRows(store).map((r) => (
                <div key={r.type} className="tb-item content-start !gap-3" data-testid={`acr-rule-${r.type}`} data-implicit={r.implicit ? 'yes' : 'no'}>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="ds-title">{t(`acr.type.${r.type}`)}</h3>
                    {r.implicit && <Badge tone="neutral">{t('acr.rules.implicit')}</Badge>}
                  </div>
                  <form action={saveRuleAction} className="grid gap-3">
                    <input type="hidden" name="eveniment" value={event?.id ?? ''} />
                    <input type="hidden" name="tip" value={r.type} />
                    <fieldset className="grid gap-1">
                      <legend className="ds-subtitle">{t('acr.rules.zones')}</legend>
                      <div className="flex flex-wrap gap-x-4 gap-y-1">
                        {zones.map((z) => (
                          <label key={z.id} className="inline-flex items-center gap-2 ds-body [@media(pointer:coarse)]:min-h-11">
                            <input type="checkbox" className="size-5 shrink-0" name="zona" value={z.id} defaultChecked={r.rule.zones.includes(z.id)} />
                            {z.name}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    <label className="inline-flex items-center gap-2 ds-body [@media(pointer:coarse)]:min-h-11">
                      <input type="checkbox" className="size-5 shrink-0" name="locul" defaultChecked={r.rule.own_zone} />
                      {t('acr.rules.own')}
                    </label>
                    <label className="grid gap-1">
                      <span className="ds-subtitle">{t('acr.rules.hours')}</span>
                      <input type="number" name="ore" min={1} max={MAX_ACCREDITATION_HOURS} step={1} defaultValue={r.rule.hours} required className={field} />
                    </label>
                    <div className="flex flex-wrap items-center gap-3">
                      <Button type="submit" data-testid={`acr-rule-save-${r.type}`}>
                        {t('acr.rules.save')}
                      </Button>
                    </div>
                  </form>
                  {!r.implicit && (
                    <form action={resetRuleAction}>
                      <input type="hidden" name="eveniment" value={event?.id ?? ''} />
                      <input type="hidden" name="tip" value={r.type} />
                      <Button type="submit" variant="ghost" data-testid={`acr-rule-reset-${r.type}`}>
                        {t('acr.rules.reset')}
                      </Button>
                    </form>
                  )}
                </div>
              ))}
            </div>
            </div>
          </details>
        )}
        <SeeAlso store={store} pages={['oameni', ...(canGate ? (['poarta'] as const) : []), 'structura']} />
      </Frame>
    </LangProvider>
  )
}

async function Header() {
  const { t } = await getT()
  return <PageHeader section title={t('acr.title')} subtitle={<Lead text={t('acr.sub')}><p>{t('acr.demo')}</p></Lead>} />
}

export default function Acreditari({ searchParams }: PageProps<'/consola/acreditari'>) {
  return (
    <div>
      <Suspense fallback={null}>
        <Header />
      </Suspense>
      <Suspense fallback={<PageSkeleton />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </div>
  )
}
