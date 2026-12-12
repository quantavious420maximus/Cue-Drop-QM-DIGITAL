import Link from 'next/link'
import type { HTMLAttributes, ReactNode } from 'react'
import { ScrollToCurrent } from './auto-submit'
import { CrumbSlot } from './crumb-slot'
import { cx } from './cx'
import { MetricBody, type Metric } from './metric'

export type PageWidth = 'wide' | 'page' | 'narrow' | 'form' | 'full'

/**
 * The container of a page: one gutter, one bottom margin, a max-width from the token scale.
 * `as="div"` where a shell already provides the <main> (the console); the default is the <main> of a stand-alone page.
 */
export function Page({ width = 'wide', as = 'main', flush, stagger, className = '', ...rest }: HTMLAttributes<HTMLElement> & { width?: PageWidth; as?: 'main' | 'div'; flush?: boolean; /** Cards enter one after the other on the first load only. */ stagger?: boolean }) {
  const Tag = as
  return <Tag {...rest} className={cx('ds-container', stagger && 'ds-stagger', className)} data-width={width} data-flush={flush ? 'true' : undefined} />
}

/** The head of every page: the title, one line that says what the page is, and the main action on the right. */
export function PageHeader({ title, section, subtitle, action, breadcrumb, className = '' }: { section?: boolean; title: ReactNode; subtitle?: ReactNode; action?: ReactNode; breadcrumb?: ReactNode; className?: string }) {
  return (
    <header className={cx('ds-pagehead', className)} data-section={section || undefined}>
      <div className="ds-pagehead-text">
        {breadcrumb}
        <h1 className="ds-pagehead-title">{title}</h1>
        {/* a <div>, not a <p>: pages pass block content here (<details>, paragraphs) and a <p> cannot hold it, which broke hydration */}
        {subtitle && <div className="ds-pagehead-sub">{subtitle}</div>}
      </div>
      {action && <div className="ds-pagehead-action">{action}</div>}
    </header>
  )
}

export interface Crumb {
  label: string
  href?: string
}

/** Where am I: the last item is the current page. Inside the console the top bar shows it (one breadcrumb on a page). */
export function Breadcrumb({ items }: { items: Crumb[] }) {
  return (
    <CrumbSlot>
      <nav aria-label="Pagina" className="ds-crumbs">
        {items.map((c, i) => (
          <span key={`${i}-${c.label}`} className="inline-flex items-center gap-1">
            {i > 0 && <span className="ds-crumbs-sep" aria-hidden="true">/</span>}
            {c.href && i < items.length - 1 ? <Link href={c.href}>{c.label}</Link> : <span aria-current={i === items.length - 1 ? 'page' : undefined}>{c.label}</span>}
          </span>
        ))}
      </nav>
    </CrumbSlot>
  )
}

/** A section heading inside a page. */
export const SectionTitle = ({ className = '', ...rest }: HTMLAttributes<HTMLHeadingElement>) => <h2 {...rest} className={cx('ds-section-title', className)} />

export interface Stat extends Metric {
  detail?: string
  /** The card is a link to the part of the page (or the page) the number counts. */
  href?: string
  /** What the number counts, said on hover and to a screen reader instead of a line under the value: a calm tile is a number and its label. */
  hint?: string
}

/** A row of numbers: each a card with the label, the value (tabular figures) and one line of detail. */
export function StatRow({ stats, className = '', compact, kpi }: { stats: Stat[]; className?: string; /** On a phone: three small cards to a line, without the detail line. For a long row of counts. */ compact?: boolean; /** The row of numbers under the header of a Titanium Dark page: taller cards, the value at 31 px. */ kpi?: boolean }) {
  return (
    <div className={cx('ds-stats', className)} data-compact={compact ? '' : undefined} data-kpi={kpi ? '' : undefined}>
      {stats.map((s) => {
        const inner = (
          <>
            <MetricBody {...s} />
            {s.detail && <p className="ds-body">{s.detail}</p>}
          </>
        )
        return s.href ? <Link key={s.label} href={s.href} className="ds-card ds-stat" data-interactive="true" title={s.hint}>{inner}</Link> : <div key={s.label} className="ds-card ds-stat" title={s.hint}>{inner}</div>
      })}
    </div>
  )
}

/** Term and value pairs, the value in the primary level and the term in the tertiary one. */
export function DefList({ items, className = '', pairs }: { items: { term: ReactNode; value: ReactNode }[]; className?: string; /** Short values: on a phone the term stays on the left and the value on the right, one line each. */ pairs?: boolean }) {
  return (
    <dl className={cx('ds-deflist', className)} data-pairs={pairs ? '' : undefined}>
      {items.map((it, i) => (
        <div key={i} className="contents">
          <dt>{it.term}</dt>
          <dd>{it.value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Steps of a flow (cart, payment, confirmation): the done ones tinted, the current one filled. */
export function Stepper({ steps, current, label = 'Pași' }: { steps: string[]; current: number; label?: string }) {
  return (
    <ol className="ds-steps" aria-label={label}>
      {steps.map((s, i) => (
        <li key={s} className="ds-step" data-state={i < current ? 'done' : i === current ? 'current' : 'todo'} aria-current={i === current ? 'step' : undefined}>
          <span className="ds-step-dot" aria-hidden="true">{i + 1}</span>
          {s}
        </li>
      ))}
    </ol>
  )
}

export interface TimelineItem {
  title: ReactNode
  detail?: ReactNode
  time?: ReactNode
  tone?: 'brand' | 'ok' | 'scarlet' | 'neutral'
}

/** Events in order: a line, a dot in the tone of the event, the title level, the detail, the time. */
export function Timeline({ items, className = '' }: { items: TimelineItem[]; className?: string }) {
  return (
    <ol className={cx('ds-timeline', className)}>
      {items.map((it, i) => (
        <li key={i} data-tone={it.tone ?? 'brand'}>
          <p className="ds-title">{it.title}</p>
          {it.detail && <p className="ds-subtitle">{it.detail}</p>}
          {it.time && <p className="ds-body">{it.time}</p>}
        </li>
      ))}
    </ol>
  )
}

/** A short message in a tinted strip: a status, a warning, an error. */
export function Notice({ tone = 'neutral', className = '', ...rest }: HTMLAttributes<HTMLDivElement> & { tone?: 'neutral' | 'brand' | 'ok' | 'warn' | 'scarlet' }) {
  return <div {...rest} className={cx('ds-notice', className)} data-tone={tone} />
}

/** Filters that are links (the address carries the choice): pill tabs, the current one tinted. */
export function LinkTabs({ items, label, scroll }: { items: { href: string; label: ReactNode; current?: boolean }[]; label: string; /** On a phone the tabs stay on one row that scrolls sideways, the current one in view. */ scroll?: boolean }) {
  return (
    <nav aria-label={label} className="ds-linktabs" data-scroll={scroll ? '' : undefined}>
      {scroll && <ScrollToCurrent />}
      {items.map((t, i) => (
        <Link key={i} href={t.href} className="ds-linktab" aria-current={t.current ? 'page' : undefined}>{t.label}</Link>
      ))}
    </nav>
  )
}

/** A place to drop a file: the drop target and a label, the input is the child. */
export function FileDrop({ title, hint, children }: { title: ReactNode; hint?: ReactNode; children?: ReactNode }) {
  return (
    <div className="ds-dropzone">
      <p className="ds-title">{title}</p>
      {hint && <p className="ds-body">{hint}</p>}
      {children}
    </div>
  )
}

/** How a page is read: the explanation folded under one quiet heading, so the content starts on the first screen. */
export function How({ label, children, className = '', ...rest }: { label: ReactNode; children: ReactNode; className?: string } & Omit<HTMLAttributes<HTMLDetailsElement>, 'children'>) {
  return (
    <details {...rest} className={cx('ds-how', className)}>
      <summary>{label}</summary>
      <div className="ds-how-body">{children}</div>
    </details>
  )
}

/**
 * The opening words of a page: the first sentence stays in view, the rest folds under one quiet heading (with anything else the page
 * wants to say there), so a long explanation never pushes the content off the first screen.
 */
export function Intro({ text, more, children, className = '' }: { text: string; /** The heading of the folded part. */ more: ReactNode; children?: ReactNode; className?: string }) {
  const cut = text.indexOf('. ')
  const lead = cut === -1 ? text : text.slice(0, cut + 1)
  const rest = cut === -1 ? '' : text.slice(cut + 2)
  return (
    <div className={cx('grid gap-1', className)}>
      <p className="ds-pagehead-sub">{lead}</p>
      {(rest || children) && (
        <How label={more}>
          {rest && <p>{rest}</p>}
          {children}
        </How>
      )}
    </div>
  )
}
