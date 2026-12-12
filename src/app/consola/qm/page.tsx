import { connection } from 'next/server'
import { Suspense } from 'react'
import { Badge } from '../../../components/ds/badge'
import { Intro, LinkTabs, PageHeader, StatRow } from '../../../components/ds/page'
import { Panel, PageNote } from '../../../components/ds/panel'
import { getT } from '../../../lib/i18n/server'
import type { Key } from '../../../lib/i18n'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { Table, Td, Th } from '../../../components/ds/table'
import { ButtonLink } from '../../../components/ui/button'
import { LOG_MAX, NO_ANSWER, readLog } from '../../../domain/qm/log'
import { requireView } from '../../../lib/session'
import { readStore } from '../../../twin/request'
import { pageTitle } from '../../../lib/i18n/titles'


export async function generateMetadata() {
  return pageTitle('Jurnal QM')
}

async function Content({ searchParams }: { searchParams: Promise<{ filtru?: string }> }) {
  await connection()
  const store = await readStore()
  await requireView(store, { page: 'harta' })
  const { filtru } = await searchParams
  const log = readLog(store)
  const noAnswer = filtru === 'fara-raspuns'
  const rows = [...log.entries].reverse().filter((e) => !noAnswer || NO_ANSWER(e))
  const { t } = await getT()
  return (
    <div className="ds-tpage" data-testid="qm-log">
      <PageHeader title={t('qml.title')} subtitle={<Intro text={t('qml.subtitle')} more={t('calm.about')}><p>{t('td.qml.k.kept')}: {LOG_MAX}. {t('td.qml.k.kept.d')}</p></Intro>} action={<ButtonLink href="/consola/qm/export" variant="ghost">{t('qml.csv')}</ButtonLink>} />
      <StatRow
        kpi
        stats={[
          { art: 'chat', label: t('td.qml.k.questions'), value: log.entries.length },
          { art: 'report', label: t('qml.noAnswer'), value: log.entries.filter((e) => NO_ANSWER(e)).length },
          { art: 'people', label: t('qml.personal'), value: log.entries.filter((e) => e.personal).length },
        ]}
      />
      {/* what is kept and for how long stays in view, as one quiet line */}
      <PageNote>{t('qml.notice', { max: LOG_MAX })}{log.dropped > 0 ? ` ${t('qml.dropped', { n: log.dropped })}` : ''}</PageNote>
      <Panel
        title={t('qml.title')}
        subtitle={<span data-testid="qm-log-count">{t('qml.count', { n: rows.length, total: log.entries.length })}</span>}
        action={<LinkTabs label={t('qml.filter')} items={[{ href: '/consola/qm', label: t('qml.all'), current: !noAnswer }, { href: '/consola/qm?filtru=fara-raspuns', label: t('qml.noAnswer'), current: noAnswer }]} />}
      >
      {rows.length === 0 ? (
        <p className="ds-body">{t('qml.none')}</p>
      ) : (
        <Table bare phoneLimit={20}>
          <thead>
            <tr><Th>{t('qml.col.at')}</Th><Th>{t('jrn.col.who')}</Th><Th>{t('qml.col.question')}</Th><Th>{t('jrn.col.answer')}</Th><Th>{t('qml.col.outcome')}</Th></tr>
          </thead>
          <tbody>
            {rows.slice(0, 200).map((e) => (
              <tr key={e.id}>
                <Td role="meta" className="whitespace-nowrap">{e.at.slice(0, 16).replace('T', ' ')}</Td>
                <Td role="meta">{e.who}</Td>
                <Td role="primary">{e.question}</Td>
                <Td role="meta">{e.answer}{e.reason ? t('qml.reason', { reason: e.reason }) : ''}</Td>
                <Td role="meta"><span className="flex flex-wrap gap-1">{e.outcomes.map((o, i) => <Badge key={`${e.id}-${i}`} tone={o === 'answered' || o === 'acted' ? 'ok' : 'warn'}>{t(`qml.out.${o}` as Key)}</Badge>)}{e.personal ? <Badge tone="warn" data-testid="qm-log-personal">{t('qml.personal')}</Badge> : null}</span></Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      </Panel>
    </div>
  )
}

export default function Page(props: { searchParams: Promise<{ filtru?: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content searchParams={props.searchParams} />
    </Suspense>
  )
}
