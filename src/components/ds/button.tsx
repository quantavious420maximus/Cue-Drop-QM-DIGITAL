import Link from 'next/link'
import type { ButtonHTMLAttributes, ComponentProps } from 'react'

export type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'destructive'
export type ButtonSize = 'sm' | 'md' | 'lg'

interface Look {
  variant?: ButtonVariant
  size?: ButtonSize
  /** Translucent material instead of a solid fill: for a button that floats over the map. */
  glass?: boolean
}

/** Primary (brand, white text), secondary (white, hairline), quiet (text only), destructive (scarlet). Press scales to 0.97; 44 px on touch screens. */
export function Button({ variant = 'primary', size = 'md', glass, className = '', type = 'button', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & Look) {
  return <button type={type} {...rest} className={`ds-btn ${className}`} data-variant={variant} data-size={size} data-glass={glass ? 'true' : undefined} />
}

/** A link that looks like a Button. */
export function ButtonLink({ variant = 'primary', size = 'md', glass, className = '', ...rest }: ComponentProps<typeof Link> & Look) {
  return <Link {...rest} className={`ds-btn ${className}`} data-variant={variant} data-size={size} data-glass={glass ? 'true' : undefined} />
}

/** A round icon button; `label` is its accessible name and its tooltip. */
export function IconButton({ label, className = '', type = 'button', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return <button type={type} aria-label={label} title={label} {...rest} className={`ds-icon-btn ${className}`} />
}
