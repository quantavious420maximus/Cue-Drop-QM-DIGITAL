import Link from 'next/link'
import type { HTMLAttributes, ReactNode } from 'react'
import { MetricBody, type Metric } from '../ds/metric'
import { cx } from '../ds/cx'

/**
 * The page language of the "Fani și conținut" screens (Studio, Clipuri, Bucla, Frontrow, Mesajul artistului, Recomandări, Suport): a row of
 * figures, a main column of panels and a context panel on the right. Built only from the tokens and the public classes of the design system,
 * so nothing of the shared layer changes. A page puts in it only what it really has: no figure and no link is made up to fill a place.
 */

/** The actions of a page header: „Event Control” (the way back to the map) and, where the page has one, its main action. */
export function HeadActions({ children }: { children?: ReactNode }) {
  return (
    <>
      <Link href="/control" className="ds-btn" data-variant="secondary" data-size="md" data-testid="head-control">Event Control</Link>
      {children}
    </>
  )
}

export interface Figure extends Metric {
  detail?: ReactNode
  /** The tile is a link to the part of the page (or the page) the number counts. */
  href?: string
  testId?: string
}

/** The row of figures under the header, in the shared row of numbers (`ds-stats` with `data-kpi`): two to a line on a phone. Every one is a number the page already computes. */
export function FigureRow({ figures, className = '' }: { figures: Figure[]; className?: string }) {
  if (figures.length === 0) return null
  return (
    <div className={cx('ds-stats', className)} data-kpi="" data-testid="figure-row">
      {figures.map((f) => {
        const inner = (
          <>
            <MetricBody {...f} />
            {/* the calm tile is a number and its label: what the number counts is said on hover and to a screen reader */}
            {f.detail && <span className="sr-only">{f.detail}</span>}
          </>
        )
        const hint = typeof f.detail === 'string' ? f.detail : undefined
        return f.href ? (
          <Link key={f.label} href={f.href} className="ds-card ds-stat" data-interactive="true" data-testid={f.testId} title={hint}>{inner}</Link>
        ) : (
          <div key={f.label} className="ds-card ds-stat" data-testid={f.testId} title={hint}>{inner}</div>
        )
      })}
    </div>
  )
}

/** The main column and the context panel beside it, in the shared frame (`ds-split`): one column under 1360 px, the context panel after the content. */
export function Workspace({ children, aside, className = '' }: { children: ReactNode; aside?: ReactNode; className?: string }) {
  return (
    <div className={cx('ds-split', className)} data-aside={aside ? '' : undefined}>
      <div className="ds-split-main">{children}</div>
      {aside}
    </div>
  )
}

/** A panel of the main column: a card with its title, one quiet line under it and an action on the right. */
export function Panel({ title, sub, action, titleId, children, className = '', flush, ...rest }: Omit<HTMLAttributes<HTMLElement>, 'title'> & { title?: ReactNode; sub?: ReactNode; action?: ReactNode; /** The id of the heading, for `aria-labelledby` and for links to this part of the page. */ titleId?: string; /** The body touches the edges of the card (a table). */ flush?: boolean }) {
  return (
    <section {...rest} aria-labelledby={rest['aria-labelledby'] ?? (rest['aria-label'] ? undefined : titleId)} className={cx('ds-card ds-panel', className)} data-flush={flush ? '' : undefined}>
      {(title || action) && (
        <div className="ds-panel-head">
          <div className="ds-panel-headtext">
            {title && <h2 id={titleId} className="ds-panel-title">{title}</h2>}
            {sub && <div className="ds-panel-sub">{sub}</div>}
          </div>
          {action && <div className="ds-panel-action">{action}</div>}
        </div>
      )}
      {children}
    </section>
  )
}

/** The context panel on the right: what the page is about and the ways on from here. */
export function Aside({ title, sub, children, className = '', ...rest }: Omit<HTMLAttributes<HTMLElement>, 'title'> & { title: ReactNode; sub?: ReactNode }) {
  return (
    <aside {...rest} className={cx('ds-card ds-panel', className)}>
      <div className="ds-panel-headtext">
        <h2 className="ds-panel-title">{title}</h2>
        {sub && <p className="ds-panel-sub">{sub}</p>}
      </div>
      {children}
    </aside>
  )
}

/** One way on from the context panel: a title, one line, a chevron. A link to a page or to a part of this one. */
export function AsideTile({ href, title, sub, count, ...rest }: { href: string; title: ReactNode; sub?: ReactNode; /** A count shown before the chevron. */ count?: ReactNode; 'data-testid'?: string; download?: boolean }) {
  const inner = (
    <>
      <span className="ds-asidelink-text">
        <span className="ds-asidelink-title">{title}</span>
        {sub && <span className="ds-asidelink-sub">{sub}</span>}
      </span>
      {count !== undefined && <span className="ds-num text-caption font-semibold text-ink-2">{count}</span>}
      <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="ds-asidelink-chev"><path d="M6 3.5 10.500 8 6 12.500" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </>
  )
  const cls = 'ds-asidelink'
  return href.startsWith('#') || rest.download ? <a href={href} className={cls} {...rest}>{inner}</a> : <Link href={href} className={cls} {...rest}>{inner}</Link>
}

/** A block of the context panel that is not a link: a heading in the quiet level and whatever the page has to say there. */
export function AsideBlock({ title, children, className = '', ...rest }: Omit<HTMLAttributes<HTMLDivElement>, 'title'> & { title?: ReactNode }) {
  return (
    <div {...rest} className={cx('ds-asideblock', className)}>
      {title && <h3 className="ds-asideblock-title">{title}</h3>}
      {children}
    </div>
  )
}

/** The first sentence of a long explanation (what stays in view) and the rest (what folds under „Cum funcționează”). */
export function leadAndRest(text: string): { lead: string; rest: string } {
  const cut = text.indexOf('. ')
  return cut === -1 ? { lead: text, rest: '' } : { lead: text.slice(0, cut + 1), rest: text.slice(cut + 2) }
}
