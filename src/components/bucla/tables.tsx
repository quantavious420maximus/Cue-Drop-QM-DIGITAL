import { Badge } from '../ui/badge'
import { StatRow } from '../ds/page'
import { Table, Td, Th } from '../ui/table'
import type { Block, ClipFigures, GroupFigures, Series } from '../../domain/bucla/figures'
import type { Key, TFn } from '../../lib/i18n'
import { formatMoney, formatNumber, type Lang } from '../../lib/i18n/lang'

export const pct = (lang: Lang, rate: number | null, none: string): string => (rate === null ? none : `${formatNumber(lang, Math.round(rate * 1000) / 10)}%`)

/** The tag a figure carries on the page: where it comes from, said on the figure itself. */
export function Origin({ origin, t }: { origin: Series | 'in_aplicatie' | 'calc'; t: TFn }) {
  return (
    <Badge tone={origin === 'urmarit' ? 'success' : origin === 'seed' ? 'warn' : 'neutral'} data-origin={origin}>
      {t(`bu.tag.${origin}` as Key)}
    </Badge>
  )
}

/** The row of figures from the ticket holder down to the order, each with its tag. */
export function Funnel({ block, t, lang, calm, before }: { block: Block; t: TFn; lang: Lang; /** The calm page: the four figures of the tracked link in view (the tag of each on hover), the steps before the link folded under `before`. */ calm?: boolean; before?: string }) {
  const tag = (o: Series | 'in_aplicatie') => t(`bu.tag.${o}` as Key)
  const own: Series | 'in_aplicatie' = block.origin === 'seed' ? 'seed' : 'in_aplicatie'
  const top = block.top
  const tracked: Series = block.origin
  const steps = [
    { label: t('bu.k.holders'), value: formatNumber(lang, top.holders), detail: tag(own) },
    { label: t('bu.k.joined'), value: formatNumber(lang, top.joined), detail: tag(own) },
    { label: t('bu.k.campaignClips'), value: formatNumber(lang, top.campaign_clips), detail: tag(own) },
    { label: t('bu.k.made'), value: formatNumber(lang, top.clips_made), detail: tag(own) },
    { label: t('bu.k.approved'), value: formatNumber(lang, top.clips_approved), detail: `${t('bu.k.approved.d', { live: top.clips_live })} · ${tag(own)}` },
  ]
  const link = [
    { art: 'chart' as const, label: t('bu.k.opens'), value: formatNumber(lang, block.totals.opens), detail: tag(tracked) },
    { art: 'box' as const, label: t('bu.k.carts'), value: formatNumber(lang, block.totals.carts), detail: tag(tracked) },
    { art: 'ticket' as const, label: t('bu.k.orders'), value: formatNumber(lang, block.totals.orders), detail: tag(tracked) },
    { art: 'payment' as const, label: t('bu.k.value'), value: formatMoney(lang, block.totals.value), detail: `${t('bu.k.value.d')} · ${tag(tracked)}` },
  ]
  if (!calm) return <StatRow className="sm:!grid-cols-3" stats={[...steps, ...link]} />
  return (
    <div className="grid gap-3">
      <StatRow kpi stats={link.map(({ detail, ...x }) => ({ ...x, hint: detail }))} />
      <details className="ds-how">
        <summary>{before}</summary>
        <div className="mt-2">
          <StatRow compact className="sm:!grid-cols-5" stats={steps} />
        </div>
      </details>
    </div>
  )
}

export function Conversions({ block, t, lang }: { block: Block; t: TFn; lang: Lang }) {
  return (
    <ul className="grid gap-2" data-testid={`bucla-conversions-${block.origin}`}>
      {block.conversions.map((c) => (
        <li key={c.key} className="flex flex-wrap items-center justify-between gap-2 rounded-ctl bg-sunken/50 px-3 py-2.5" data-step={c.key}>
          <span className="ds-title">{t(`bu.cv.${c.key}` as Key)}</span>
          <span className="ds-body">
            {t('bu.cv.line', { from: formatNumber(lang, c.from), to: formatNumber(lang, c.to) })} · <strong>{pct(lang, c.rate, t('bu.cv.none'))}</strong> <Origin origin="calc" t={t} />
          </span>
        </li>
      ))}
    </ul>
  )
}

function Counts({ r, t, lang }: { r: Pick<GroupFigures, 'opens' | 'carts' | 'orders' | 'value' | 'origin'> & { open_to_cart?: number | null; cart_to_order?: number | null }; t: TFn; lang: Lang }) {
  const none = t('bu.cv.none')
  const o2c = r.open_to_cart !== undefined ? r.open_to_cart : r.opens > 0 ? r.carts / r.opens : null
  const c2o = r.cart_to_order !== undefined ? r.cart_to_order : r.carts > 0 ? r.orders / r.carts : null
  return (
    <>
      <Td className="tabular-nums">{formatNumber(lang, r.opens)}</Td>
      <Td className="tabular-nums">{formatNumber(lang, r.carts)}</Td>
      <Td className="tabular-nums">{formatNumber(lang, r.orders)}</Td>
      <Td className="tabular-nums">{formatMoney(lang, r.value)}</Td>
      <Td className="tabular-nums">{pct(lang, o2c, none)}</Td>
      <Td className="tabular-nums">{pct(lang, c2o, none)}</Td>
      <Td>
        <Origin origin={r.origin} t={t} />
      </Td>
    </>
  )
}

const HEADS = ['bu.th.opens', 'bu.th.carts', 'bu.th.orders', 'bu.th.value', 'bu.th.openCart', 'bu.th.cartOrder', 'bu.th.source'] as const

function CountHeads({ t }: { t: TFn }) {
  return (
    <>
      {HEADS.map((k) => (
        <Th key={k}>{t(k)}</Th>
      ))}
    </>
  )
}

export function ByClip({ rows, t, lang, id }: { rows: ClipFigures[]; t: TFn; lang: Lang; id: string }) {
  return (
    <div className="overflow-x-auto">
    <Table bare className="min-[40.0625rem]:min-w-[58rem]" aria-label={t('bu.by.clip')} data-testid={id}>
      <thead>
        <tr>
          <Th>{t('bu.th.clip')}</Th>
          <Th>{t('bu.th.artist')}</Th>
          <Th>{t('bu.th.campaign')}</Th>
          <Th>{t('bu.th.live')}</Th>
          <CountHeads t={t} />
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.clip_id} data-clip={r.clip_id}>
            <Td>{r.song}</Td>
            <Td>{r.artist}</Td>
            <Td>{r.campaign ?? t('bu.no.campaign')}</Td>
            <Td>{r.live ? t('bu.live.yes') : t('bu.live.no')}</Td>
            <Counts r={r} t={t} lang={lang} />
          </tr>
        ))}
      </tbody>
    </Table>
    </div>
  )
}

export function ByGroup({ rows, kind, t, lang, id }: { rows: GroupFigures[]; kind: 'song' | 'artist' | 'campaign'; t: TFn; lang: Lang; id: string }) {
  return (
    <div className="overflow-x-auto">
    <Table bare className="min-[40.0625rem]:min-w-[58rem]" aria-label={t(`bu.by.${kind}` as Key)} data-testid={id}>
      <thead>
        <tr>
          <Th>{t(kind === 'song' ? 'bu.th.song' : kind === 'artist' ? 'bu.th.artist' : 'bu.th.campaign')}</Th>
          {kind === 'song' && <Th>{t('bu.th.artist')}</Th>}
          {kind === 'campaign' && <Th>{t('bu.th.participants')}</Th>}
          <Th>{t('bu.th.clips')}</Th>
          <CountHeads t={t} />
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.key} data-key={r.key}>
            <Td>{r.label ?? t('bu.no.campaign')}</Td>
            {kind === 'song' && <Td>{r.sub}</Td>}
            {kind === 'campaign' && <Td className="tabular-nums">{r.participants === null ? '-' : formatNumber(lang, r.participants)}</Td>}
            <Td className="tabular-nums">{formatNumber(lang, r.clips)}</Td>
            <Counts r={r} t={t} lang={lang} />
          </tr>
        ))}
      </tbody>
    </Table>
    </div>
  )
}
