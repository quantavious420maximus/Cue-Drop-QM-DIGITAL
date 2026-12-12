import Link from 'next/link'
import type { ButtonHTMLAttributes, ComponentProps } from 'react'

type Variant = 'primary' | 'ghost' | 'danger'

/** The older names of the variants, drawn by the design system button (ds.css .ui-btn shares its rules with .ds-btn). */
const mapped: Record<Variant, string> = { primary: 'primary', ghost: 'secondary', danger: 'destructive' }

export function Button({ variant = 'primary', size = 'md', className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'md' | 'lg' }) {
  return <button {...rest} data-variant={mapped[variant]} data-size={size} className={`ds-btn ui-btn ${className}`} />
}

/** A link that looks like a Button. */
export function ButtonLink({ variant = 'primary', size = 'md', className = '', ...rest }: ComponentProps<typeof Link> & { variant?: Variant; size?: 'md' | 'lg' }) {
  return <Link {...rest} data-variant={mapped[variant]} data-size={size} className={`ds-btn ui-btn ${className}`} />
}
