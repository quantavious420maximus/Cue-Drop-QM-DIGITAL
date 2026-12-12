import type { ButtonHTMLAttributes, HTMLAttributes } from 'react'

/** A row of a list: a button when it takes a click (`onClick`), a plain row otherwise. Three text levels go inside it. */
export function ListRow({ active, className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return <button type="button" {...rest} className={`ds-row ${className}`} data-active={active ? 'true' : undefined} />
}

export function StaticRow({ className = '', ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div {...rest} className={`ds-row ${className}`} />
}
