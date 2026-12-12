import Link from 'next/link'
import type { HTMLAttributes, ReactNode } from 'react'
import { CardIllustration, type CardArt } from './card-art'
import { cx } from './cx'

/**
 * The frame of a Titanium Dark page under its header and its row of numbers: the main column and, on a wide screen, a context panel on the
 * right (it stands under the main column on anything narrower). A page with nothing real for the right side leaves `aside` out.
 */
export function Split({ aside, asideFirst, children, className = '', ...rest }: Omit<HTMLAttributes<HTMLDivElement>, 'children'> & { aside?: ReactNode; /** Where the two stand one under the other, the context panel comes first: for a page whose main control lives there. */ asideFirst?: boolean; children: ReactNode }) {
  return (
    <div {...rest} className={cx('ds-split', className)} data-aside={aside ? '' : undefined} data-aside-first={asideFirst ? '' : undefined}>
      <div className="ds-split-main">{children}</div>
      {aside && <div className="ds-split-aside">{aside}</div>}
    </div>
  )
}

interface PanelProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  /** The heading of the panel (an <h2> unless `level` says otherwise); `titleId` goes on it, for `aria-labelledby` and for `#links`. */
  art?: CardArt
  title?: ReactNode
  titleId?: string
  subtitle?: ReactNode
  /** What stands at the right of the heading: a count, a state, one small action. */
  action?: ReactNode
  level?: 2 | 3
  /** No padding around the body: for a table that reaches the edges of the panel. */
  flush?: boolean
  tone?: 'urgent'
}

/** A graphite card with its own heading: the title, one quiet line under it, and the content. The unit every Titanium Dark page is made of. */
export function Panel({ art, title, titleId, subtitle, action, level = 2, flush, tone, className = '', children, ...rest }: PanelProps) {
  const H = level === 2 ? 'h2' : 'h3'
  return (
    <section {...rest} aria-labelledby={rest['aria-labelledby'] ?? (title && titleId ? titleId : undefined)} className={cx('ds-card ds-panel', className)} data-flush={flush ? '' : undefined} data-tone={tone}>
      {(title || action) && (
        <header className="ds-panel-head">
          {art && <span className="orbit-visual" aria-hidden="true"><CardIllustration art={art} /></span>}
          <div className="ds-panel-headtext">
            {title && <H id={titleId} className="ds-panel-title">{title}</H>}
            {subtitle && <div className="ds-panel-sub">{subtitle}</div>}
          </div>
          {action && <div className="ds-panel-action">{action}</div>}
        </header>
      )}
      {children !== undefined && children !== null && children !== false && <div className="ds-panel-body">{children}</div>}
    </section>
  )
}

/** A numbered row of a panel: the number in a cyan-tinted square, the name, one line about it, and what the row says or does on the right. */
export function NumRow({ n, title, sub, end, children, className = '', ...rest }: Omit<HTMLAttributes<HTMLDivElement>, 'title'> & { n?: ReactNode; title: ReactNode; sub?: ReactNode; end?: ReactNode }) {
  return (
    <div {...rest} className={cx('ds-numrow', className)}>
      {n !== undefined && <span className="ds-numrow-n" aria-hidden="true">{n}</span>}
      <div className="ds-numrow-text">
        <div className="ds-numrow-title">{title}</div>
        {sub && <div className="ds-numrow-sub">{sub}</div>}
        {children}
      </div>
      {end && <div className="ds-numrow-end">{end}</div>}
    </div>
  )
}

/** Two digits, as the numbered rows of the design write them: 01, 02 ... */
export const two = (i: number): string => String(i).padStart(2, '0')

/** A link card of the context panel: where it goes, one line about it, and a chevron. */
export function AsideLink({ href, title, sub, prefetch, ...rest }: { href: string; title: ReactNode; sub?: ReactNode; prefetch?: boolean; 'data-testid'?: string }) {
  return (
    <Link {...rest} href={href} prefetch={prefetch} className="ds-asidelink">
      <span className="ds-asidelink-text">
        <span className="ds-asidelink-title">{title}</span>
        {sub && <span className="ds-asidelink-sub">{sub}</span>}
      </span>
      <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="ds-asidelink-chev"><path d="M6 3.5 10.500 8 6 12.500" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </Link>
  )
}

/** A block of the context panel under a hairline: its small heading and what belongs to it (the quick actions, a note). */
export function AsideBlock({ title, children, className = '', ...rest }: Omit<HTMLAttributes<HTMLDivElement>, 'title'> & { title?: ReactNode }) {
  return (
    <div {...rest} className={cx('ds-asideblock', className)}>
      {title && <p className="ds-asideblock-title">{title}</p>}
      {children}
    </div>
  )
}

/** The quiet line at the foot of a page: what is simulated, where the numbers come from. */
export const PageNote = ({ className = '', ...rest }: HTMLAttributes<HTMLParagraphElement>) => <p {...rest} className={cx('ds-pagenote', className)} />
