import { connection } from 'next/server'
import { Suspense } from 'react'
import { Badge } from '../../../components/ui/badge'
import { Button } from '../../../components/ui/button'
import { Table, Td, Th } from '../../../components/ui/table'
import { detectConflicts } from '../../../domain/juridic/conflicts'
import { pendingRules } from '../../../domain/juridic/ingest'
import { listRules } from '../../../domain/spine/rules'
import { readStore } from '../../../twin/request'
import { confirmRuleAction, rejectRuleAction } from './actions'
import { ChangeValue, UploadForm } from './forms'
import { How, PageHeader, StatRow } from '../../../components/ds/page'
import { Panel } from '../../../components/ds/panel'
import { ActionRow, ActionRows, Fold } from '../../../components/ds/calm'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { HashOpen } from '../../../components/harta/hash-open'
import { getT } from '../../../lib/i18n/server'
import { ruleName } from '../../../lib/i18n/rule-name'
import { pageTitle } from '../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Juridic')
}

async function Content() {
  await connection() // rules change at runtime
  const store = await readStore()
  const { t } = await getT()
  const datasetOf = new Map([...store.documents.values()].map((d) => [d.name, d.dataset]))
  const pending = pendingRules(store)
  const confirmed = listRules(store).filter((r) => r.confirmed_by !== null)
  const conflicts = detectConflicts(store, { dataset: 'inventat' })

  return (
    <>
      <StatRow
        kpi
        stats={[
          { art: 'refund', label: t('jur.k.pending'), value: pending.length, hint: t('jur.k.pending.d'), href: '#pend' },
          { art: 'shield', label: t('jur.k.conflicts'), value: conflicts.length, hint: t('jur.k.conflicts.d'), href: '#conf' },
          { art: 'check', label: t('jur.k.confirmed'), value: confirmed.length, hint: t('jur.k.confirmed.d') },
          { art: 'report', label: t('jur.k.docs'), value: store.documents.size, hint: t('jur.k.docs.d') },
        ]}
      />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      {/* what needs a person: the rules that wait, each with its sentence and one decision */}
      <Panel titleId="pend" title={<>{t('jur.pending')} <Badge tone="warn">{pending.length}</Badge></>}>
        {pending.length === 0 ? (
          <p className="ds-body">{t('jur.pending.none')}</p>
        ) : (
          <ActionRows>
            {pending.map((r) => (
              <ActionRow
                key={r.id}
                tone="warn"
                title={<>{r.statement} <Badge tone="accent">{r.value}</Badge></>}
                sub={
                  <span className="flex flex-wrap items-center gap-2">
                    <span title={r.key}>{ruleName(t, r.key)}</span>
                    <span>· {t('jur.from')}: {r.document}</span>
                    <Badge>{datasetOf.get(r.document) ?? t('jur.unknown')}</Badge>
                  </span>
                }
                action={
                  <>
                    <form action={confirmRuleAction}>
                      <input type="hidden" name="id" value={r.id} />
                      <Button type="submit">{t('jur.confirm')}</Button>
                    </form>
                    <form action={rejectRuleAction}>
                      <input type="hidden" name="id" value={r.id} />
                      <Button type="submit" variant="ghost">{t('jur.reject')}</Button>
                    </form>
                  </>
                }
              >
                <blockquote className="ds-quote mt-1">„{r.source_sentence}”</blockquote>
              </ActionRow>
            ))}
          </ActionRows>
        )}
      </Panel>

      <Panel titleId="conf" title={<>{t('jur.conflicts')} <Badge tone={conflicts.length > 0 ? 'error' : 'success'}>{conflicts.length}</Badge></>} subtitle={t('jur.conflicts.note')}>
        {conflicts.length === 0 ? (
          <p className="ds-body">{t('jur.conflicts.none')}</p>
        ) : (
          <ActionRows>
            {conflicts.map((c) => (
              <ActionRow
                key={c.id}
                id={`conflict-${c.id}`}
                className="scroll-mt-8 target:bg-white/5 has-[[data-target=true]]:bg-white/5"
                tone="urgent"
                title={<><span title={c.key}>{ruleName(t, c.key)}</span> <span className="ds-subtitle font-normal">{t('jur.differ')}</span></>}
                sub={
                  <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    {c.rules.map((r) => (
                      <span key={r.id}><Badge tone="accent">{r.value}</Badge> {t('jur.in', { doc: r.document })}</span>
                    ))}
                  </span>
                }
              >
                <details className="ds-how mt-1 scroll-mt-44">
                  <summary>{t('calm.jur.sentences')}</summary>
                  <HashOpen id={`conflict-${c.id}`} />
                  <ul className="ds-how-body">
                    {c.rules.map((r) => (
                      <li key={r.id}>
                        <span className="text-ink-3">{r.document}</span>
                        <blockquote className="ds-quote mt-1">„{r.source_sentence}”</blockquote>
                      </li>
                    ))}
                  </ul>
                </details>
              </ActionRow>
            ))}
          </ActionRows>
        )}
      </Panel>

      <Fold titleId="ok" title={t('jur.confirmed')} meta={confirmed.length}>
        {confirmed.length === 0 ? (
          <p className="ds-body">{t('jur.confirmed.none')}</p>
        ) : (
          <Table bare>
            <thead>
              <tr>
                <Th>{t('jur.th.key')}</Th>
                <Th>{t('jur.th.value')}</Th>
                <Th>{t('jur.th.source')}</Th>
                <Th>{t('jur.th.by')}</Th>
                <Th>{t('jur.th.action')}</Th>
              </tr>
            </thead>
            <tbody>
              {confirmed.map((r) => (
                <tr key={r.id}>
                  <Td role="primary"><span title={r.key}>{ruleName(t, r.key)}</span></Td>
                  <Td role="value" className="whitespace-nowrap font-semibold">{r.value}</Td>
                  <Td role="meta">
                    <span className="text-ink-3">{r.document}</span>
                    <br />
                    <span className="italic">„{r.source_sentence}”</span>
                    {r.original_value !== undefined && <span className="block text-xs text-ink-3">{t('jur.changed', { v: r.original_value })}</span>}
                  </Td>
                  <Td role="detail">{r.confirmed_by}</Td>
                  <Td role="action" className="min-w-48"><ChangeValue ruleId={r.id} current={r.value} /></Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Fold>

      <Fold titleId="up" title={t('jur.upload')}>
        <UploadForm />
      </Fold>
      </div>
    </>
  )
}

async function Header() {
  const { t } = await getT()
  return (
    <PageHeader
      title={t('nav.juridic')}
      subtitle={
        <>
          {t('jur.sub')}
          <How label={t('calm.about')} className="mt-1"><p>{t('jur.detail')}</p></How>
        </>
      }
    />
  )
}

export default function Juridic() {
  return (
    <div className="ds-tpage">
      <Suspense fallback={null}>
        <Header />
      </Suspense>
      <Suspense fallback={<PageSkeleton />}>
        <Content />
      </Suspense>
    </div>
  )
}
