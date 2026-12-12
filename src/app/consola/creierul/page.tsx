import type { CardArt } from '../../../components/ds/card-art'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { Badge } from '../../../components/ds/badge'
import { Intro, PageHeader, StatRow } from '../../../components/ds/page'
import { Panel } from '../../../components/ds/panel'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { Table, Td, Th } from '../../../components/ds/table'
import { Button } from '../../../components/ds/button'
import { ButtonLink } from '../../../components/ui/button'
import { brainOf, factLabel, linksOf, NODE_TYPES, sayerIn, searchBrain, type BrainNode, type NodeType } from '../../../domain/brain'
import { currentAccess, requireView } from '../../../lib/session'
import { readStore } from '../../../twin/request'
import { pageTitle } from '../../../lib/i18n/titles'
import { tr } from '../../../lib/i18n/glossary-pages'
import { getT } from '../../../lib/i18n/server'
import { formatNumber } from '../../../lib/i18n/lang'
import type { Key } from '../../../lib/i18n'

export async function generateMetadata() {
  return pageTitle('Creierul')
}

async function Content({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await connection()
  const store = await readStore()
  // the organiser and the owner only: the index holds names, contract numbers and pay of everybody
  await requireView(store, { page: 'harta' })
  const { q } = await searchParams
  // personal data and pay are for the owner's session only: the organiser sees the index without them
  const owner = (await currentAccess())?.kind === 'owner'
  const brain = brainOf(store)
  const hits = q ? searchBrain(brain, q, 12) : []
  const { lang, t } = await getT()
  const typeName = (type: string): string => t(`brain.type.${type}` as Key)
  // a short fact of the index has its own name; a field of the catalogue is called what the catalogue calls it (the label QM says too)
  const factName = (type: NodeType, key: string): string => factLabel(type, key, lang) ?? key
  // the index is written in Romanian; an English reader gets a field of the catalogue as the catalogue says it in English (as QM does), and the index's own words from the glossary
  const sayEn = lang === 'en' ? sayerIn(store, 'en') : null
  const valueOf = (n: BrainNode, en: Record<string, string> | null, k: string, v: string | number | boolean): string | number | boolean => {
    if (typeof v !== 'string') return v
    const field = k.endsWith('_dosar') ? k.slice(0, -6) : k
    // a plain key that has a `_dosar` twin is the index's own fact; when the twin said the same thing it was dropped, and the catalogue's English stands for both
    const own = field === k && `${k}_dosar` in n.facts && String(n.facts[`${k}_dosar`]) !== v
    return (!own && en?.[field]) || tr(lang, v)
  }
  // a field the catalogue placed beside the same fact of the index is said once
  const said = (facts: Record<string, string | number | boolean>): [string, string | number | boolean][] => Object.entries(facts).filter(([k, v]) => !(k.endsWith('_dosar') && String(facts[k.slice(0, -6)]) === String(v)))
  // the four kinds the index holds most of, as the numbers of the page; the line under the search names every kind
  const icons: Record<NodeType, CardArt> = {
    person: 'people', post: 'badge', department: 'building', direction: 'chart', team: 'people', shift: 'refund',
    place: 'pin', zone: 'gate', firm: 'building', contract: 'report', invoice: 'payment', budget: 'chart',
    document: 'report', case: 'tasks', stock: 'box', transport: 'truck', supplier: 'building', act: 'mic',
  }
  const biggest = NODE_TYPES.filter((type) => brain.counts[type] > 0).sort((a, b) => brain.counts[b] - brain.counts[a]).slice(0, 4)
  return (
    <div className="ds-tpage" data-testid="creierul">
      <PageHeader title={t('brain.title')} subtitle={<Intro text={t('brain.subtitle')} more={t('calm.about')}><p>{t('brain.notice')}</p></Intro>} action={<ButtonLink href="/consola/creierul/export" variant="ghost">{t('brain.export')}</ButtonLink>} />
      <StatRow kpi stats={biggest.map((type) => ({ art: icons[type], label: typeName(type), value: formatNumber(lang, brain.counts[type]) }))} />
      <Panel>
        <form className="flex flex-wrap items-center gap-2" action="/consola/creierul" method="get">
          <input type="search" name="q" defaultValue={q ?? ''} placeholder={t('brain.ph')} className="ds-field min-w-0 flex-1 basis-56" aria-label={t('brain.q.aria')} data-testid="creierul-q" />
          <Button type="submit">{t('org.search.go')}</Button>
        </form>
        <p className="ds-body" data-testid="creierul-counts"><Badge tone="warn">{t('fin.demo')}</Badge> {t('brain.counts')} {NODE_TYPES.filter((type) => brain.counts[type] > 0).map((type) => `${typeName(type)} ${formatNumber(lang, brain.counts[type])}`).join(' · ')}</p>
        {!q && <p className="ds-body">{t('brain.hint')}</p>}
        {q && hits.length === 0 ? <p className="ds-subtitle">{t('brain.none', { q })}</p> : null}
      </Panel>
      {hits.map((n) => {
        const l = linksOf(brain, n.id)
        const en = sayEn ? sayEn(n) : null
        return (
          <Panel
            key={n.id}
            data-testid="creierul-hit"
            title={<>{n.name} <Badge tone="neutral">{t(`brain.one.${n.type}` as Key)}</Badge></>}
            subtitle={said(n.facts).map(([k, v]) => `${factName(n.type, k)}: ${valueOf(n, en, k, v)}`).join(' · ')}
          >
            {owner && n.personal ? <p className="ds-body text-sm" data-testid="creierul-personal"><Badge tone="warn">{t('brain.personal')}</Badge> {Object.entries(n.personal).map(([k, v]) => `${factName(n.type, k)}: ${en?.[k] ?? v}`).join(' · ')}</p> : null}
            <Table bare>
              <thead><tr><Th>{t('brain.col.link')}</Th><Th>{t('brain.col.with')}</Th></tr></thead>
              <tbody>
                {l.out.slice(0, 12).map((e) => <tr key={`o-${e.rel}-${e.to}`}><Td role="meta">{tr(lang, e.rel)}</Td><Td role="primary">{brain.nodes.get(e.to)?.name}</Td></tr>)}
                {l.in.slice(0, 12).map((e) => <tr key={`i-${e.rel}-${e.to}`}><Td role="primary">{brain.nodes.get(e.to)?.name}</Td><Td role="meta">{t('brain.toward', { rel: tr(lang, e.rel), name: n.name })}</Td></tr>)}
              </tbody>
            </Table>
          </Panel>
        )
      })}
    </div>
  )
}

export default function Page(props: { searchParams: Promise<{ q?: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content searchParams={props.searchParams} />
    </Suspense>
  )
}
