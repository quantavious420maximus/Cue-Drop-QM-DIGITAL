import './titanium-b.css'
import Link from 'next/link'
import type { ReactNode } from 'react'
import type { Store } from '../../domain/store'
import { Badge } from '../ds/badge'
import { Intro, type Stat } from '../ds/page'
import { MetricBody } from '../ds/metric'
import { getT } from '../../lib/i18n/server'
import type { ContextItem } from './titanium'
import { relatedPages, type RelatedPage } from './related'

/**
 * The calm pieces the pages of „Oameni și acces” and „Bani” share: a row of at most four figures (number and label, the explanation on
 * hover or focus), the one-sentence opening of a page with the rest folded, and the quiet line of pages a page leads to.
 */

/** The most figures a page shows in its row. */
export const MAX_FIGURES = 4

/** The row of figures: number and label. The detail waits for a pointer or the keyboard focus. Never more than four. */
export function Figures({ stats, className = '' }: { stats: Stat[]; className?: string; /** Kept so the call reads as the shared row of numbers does. */ kpi?: boolean }) {
  return (
    <div className={`ds-stats ${className}`} data-kpi="" data-calm="">
      {stats.slice(0, MAX_FIGURES).map((s) => {
        const inner = (
          <>
            <MetricBody {...s} />
            {s.detail && <p className="ds-body tb-hint">{s.detail}</p>}
          </>
        )
        if (s.href?.startsWith('#')) return <a key={s.label} href={s.href} className="ds-card ds-stat" data-interactive="true" data-hint={s.detail ? '' : undefined}>{inner}</a>
        return s.href ? (
          <Link key={s.label} href={s.href} className="ds-card ds-stat" data-interactive="true" data-hint={s.detail ? '' : undefined}>{inner}</Link>
        ) : (
          <div key={s.label} className="ds-card ds-stat" data-hint={s.detail ? '' : undefined} tabIndex={s.detail ? 0 : undefined}>{inner}</div>
        )
      })}
    </div>
  )
}

/** The opening words of a page: the first sentence in view, the rest (and anything else the page wants to say) under „Despre această pagină”. */
export async function Lead({ text, more, children, compact }: { text: string; compact?: boolean; /** The heading of the folded part, when it is not about the whole page. */ more?: string; children?: ReactNode }) {
  const { t } = await getT()
  if (compact) return <div className="orbit-context">
    <Badge tone="warn">{text}</Badge>
    {children && <details><summary>{more ?? t('tb.about')}</summary>{children}</details>}
  </div>
  return <Intro text={text} more={more ?? t('tb.about')}>{children}</Intro>
}

/** Where this page leads: one quiet line of links at its end. Each says the page it opens; a page the session cannot see is left out. */
export async function SeeAlso({ store, pages, first = [] }: { store: Store; pages: RelatedPage[]; first?: ContextItem[] }) {
  const { t } = await getT()
  const items = [...first, ...(await relatedPages(store, t, pages))].filter((it) => it.href)
  if (items.length === 0) return null
  return (
    <nav className="tb-also" aria-label={t('calm.also')} data-testid="tb-context">
      <span className="tb-also-label">{t('calm.also')}</span>
      {items.map((it) =>
        it.download ? (
          <a key={`${it.title}-${it.href}`} href={it.href} download title={it.detail} data-testid={it.testId}>{it.title}</a>
        ) : (
          <Link key={`${it.title}-${it.href}`} href={it.href as string} title={it.detail} data-testid={it.testId}>{it.title}</Link>
        ),
      )}
    </nav>
  )
}
