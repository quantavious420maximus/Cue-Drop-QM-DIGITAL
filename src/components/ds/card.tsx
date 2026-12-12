import type { HTMLAttributes } from 'react'

/** A white card on the light page: 18 px radius, a hairline a touch darker than the card, a low diffuse shadow. */
export function Card({ interactive, selected, tone, className = '', ...rest }: HTMLAttributes<HTMLDivElement> & { interactive?: boolean; selected?: boolean; tone?: 'urgent' }) {
  return <div {...rest} className={`ds-card ${className}`} data-interactive={interactive ? 'true' : undefined} data-selected={selected ? 'true' : undefined} data-tone={tone} />
}

/** The three text levels of a card. Anything that does not fit these moves to the detail view. */
export const Title = ({ className = '', ...rest }: HTMLAttributes<HTMLParagraphElement>) => <p {...rest} className={`ds-title ${className}`} />
export const Subtitle = ({ className = '', ...rest }: HTMLAttributes<HTMLParagraphElement>) => <p {...rest} className={`ds-subtitle ${className}`} />
export const Body = ({ className = '', ...rest }: HTMLAttributes<HTMLParagraphElement>) => <p {...rest} className={`ds-body ${className}`} />
