import './titanium-b.css'
import Link from 'next/link'
import type { HTMLAttributes, ReactNode } from 'react'

/**
 * The page frame of the Titanium Dark screens of „Oameni și acces” and „Bani”: figures, a main column of panels and, where the page has
 * something real to put there, a context panel on the right (under the main column on a narrower screen). Server components, no state.
 */

const cx = (...parts: (string | false | null | undefined)[]): string => parts.filter(Boolean).join(' ')

/** The body of a page under its header: one column, one gap. */
export function Frame({ className = '', ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div {...rest} className={cx('tb-page', className)} />
}

/** The main column and, beside it on a wide screen, the context panel. */
export function Workspace({ aside, stack, children, className = '' }: { aside?: ReactNode; /** The context panel stays under the main column at every width: for a page whose table needs the whole row. */ stack?: boolean; children: ReactNode; className?: string }) {
  return (
    <div className={cx('tb-work', className)} data-aside={aside ? (stack ? 'below' : 'side') : undefined}>
      <div className="tb-main">{children}</div>
      {aside}
    </div>
  )
}

type PanelProps = Omit<HTMLAttributes<HTMLElement>, 'title'> & {
  /** The title of the panel; `titleId` puts an id on it (an anchor, `aria-labelledby`). */
  title?: ReactNode
  titleId?: string
  sub?: ReactNode
  action?: ReactNode
  /** The level of the title: h2 for a section of the page, h3 inside one. */
  level?: 2 | 3
  /** A hairline between the title line and the content. */
  ruled?: boolean
  as?: 'section' | 'div'
}

/** One card with its own title line: what it is, one quiet line about it, its action on the right, then the content. */
export function Panel({ title, titleId, sub, action, level = 2, ruled, as = 'section', className = '', children, ...rest }: PanelProps) {
  const Tag = as
  const H = level === 2 ? 'h2' : 'h3'
  return (
    <Tag {...rest} className={cx('ds-card tb-panel', className)} aria-labelledby={rest['aria-labelledby'] ?? (titleId && !rest['aria-label'] ? titleId : undefined)}>
      {(title || sub || action) && (
        <div className="tb-panel-head">
          <div>
            {title && <H id={titleId} className="tb-panel-title scroll-mt-4">{title}</H>}
            {sub && <div className="tb-panel-sub">{sub}</div>}
          </div>
          {action && <div className="tb-panel-action">{action}</div>}
        </div>
      )}
      {children !== undefined && children !== null && children !== false && <div className="tb-panel-body" data-ruled={ruled ? '' : undefined}>{children}</div>}
    </Tag>
  )
}

export interface ContextItem {
  title: string
  detail: string
  /** With an address the card is a link; without one it is a fact of the page. */
  href?: string
  download?: boolean
  testId?: string
}

const Chevron = () => (
  <svg width="7" height="12" viewBox="0 0 7 12" aria-hidden="true">
    <path d="M1 1l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

/** The right-hand panel: where this page leads and what can be done from it. Every card is a real address or a real fact. */
export function ContextPanel({ title, sub, items, actionsTitle, actions, note, label }: { title: string; sub?: string; items: ContextItem[]; actionsTitle?: string; actions?: ReactNode; note?: ReactNode; label?: string }) {
  if (items.length === 0 && !actions) return null
  return (
    <aside className="ds-card tb-aside" aria-label={label ?? title} data-testid="tb-context">
      <div className="tb-aside-head">
        <h2 className="tb-panel-title">{title}</h2>
        {sub && <p className="tb-panel-sub">{sub}</p>}
      </div>
      {items.length > 0 && (
        <ul className="tb-ctx">
          {items.map((it) => (
            <li key={`${it.title}-${it.href ?? ''}`}>
              {it.href ? (
                it.download ? (
                  <a className="tb-ctx-link" href={it.href} download data-testid={it.testId}>
                    <strong>{it.title}</strong>
                    <Chevron />
                    <span>{it.detail}</span>
                  </a>
                ) : (
                  <Link className="tb-ctx-link" href={it.href} data-testid={it.testId}>
                    <strong>{it.title}</strong>
                    <Chevron />
                    <span>{it.detail}</span>
                  </Link>
                )
              ) : (
                <div className="tb-ctx-fact" data-testid={it.testId}>
                  <strong>{it.title}</strong>
                  <span>{it.detail}</span>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {actions && (
        <div className="tb-aside-actions">
          {actionsTitle && <h3>{actionsTitle}</h3>}
          {actions}
        </div>
      )}
      {note && <div className="tb-quiet">{note}</div>}
    </aside>
  )
}
