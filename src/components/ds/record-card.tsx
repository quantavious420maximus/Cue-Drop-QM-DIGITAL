import type { ReactNode } from 'react'
import { Badge, type BadgeTone } from './badge'
import { CardIllustration, type CardArt } from './card-art'

/** A work item: state and owner, a single title and an optional row of actions. */
export function RecordCard({ title, meta, tag, tone, art, children, footer }: {
  title: ReactNode
  meta?: ReactNode
  tag?: ReactNode
  tone?: BadgeTone
  art?: CardArt
  children?: ReactNode
  footer?: ReactNode
}) {
  return <article className="orbit-record">
    {art && <span className="orbit-visual" aria-hidden="true"><CardIllustration art={art} /></span>}
    {(tag || meta) && <div className="orbit-meta">
      {tag && <Badge tone={tone} pill>{tag}</Badge>}
      {meta && <span>{meta}</span>}
    </div>}
    <h3>{title}</h3>
    {children}
    {footer && <footer>{footer}</footer>}
  </article>
}
