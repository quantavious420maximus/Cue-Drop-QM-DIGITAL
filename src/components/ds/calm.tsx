import type { HTMLAttributes, ReactNode } from 'react'
import { cx } from './cx'

/**
 * A secondary section of a calm page: one row with its name (and a count or a state at the right), closed until somebody wants it.
 * The content stays in the page (a search or a test still finds its words), it only does not take the first screen.
 */
export function Fold({ title, titleId, meta, open, className = '', children, ...rest }: Omit<HTMLAttributes<HTMLDetailsElement>, 'title'> & { title: ReactNode; /** The id of the name, for `#links`. */ titleId?: string; /** A count or a state at the right of the name. */ meta?: ReactNode; open?: boolean }) {
  return (
    <details {...rest} open={open} className={cx('ds-card ds-panel ds-foldrow', className)}>
      <summary>
        <span id={titleId} className="ds-foldrow-title">{title}</span>
        {meta !== undefined && meta !== null && <span className="ds-foldrow-meta">{meta}</span>}
      </summary>
      <div className="ds-panel-body">{children}</div>
    </details>
  )
}

/** The optional fields of a form, closed under one quiet line („Mai multe opțiuni”), so only what is required is open. */
export function MoreOptions({ label, className = '', children, ...rest }: Omit<HTMLAttributes<HTMLDetailsElement>, 'children'> & { label: ReactNode; children: ReactNode }) {
  return (
    <details {...rest} className={cx('ds-how ds-moreopts', className)}>
      <summary>{label}</summary>
      <div className="ds-moreopts-body">{children}</div>
    </details>
  )
}

/** A list where each row says one thing and has ONE action at its right: the name, one quiet line, the action. */
export function ActionRows({ className = '', ...rest }: HTMLAttributes<HTMLUListElement>) {
  return <ul {...rest} className={cx('ds-actrows', className)} />
}

export function ActionRow({ title, sub, action, tone, className = '', children, ...rest }: Omit<HTMLAttributes<HTMLLIElement>, 'title'> & { title: ReactNode; sub?: ReactNode; /** The one action of the row. */ action?: ReactNode; tone?: 'urgent' | 'warn' }) {
  return (
    <li {...rest} className={cx('ds-actrow', className)} data-tone={tone}>
      <div className="ds-actrow-text">
        <div className="ds-actrow-title">{title}</div>
        {sub && <div className="ds-actrow-sub">{sub}</div>}
        {children}
      </div>
      {action && <div className="ds-actrow-act">{action}</div>}
    </li>
  )
}
