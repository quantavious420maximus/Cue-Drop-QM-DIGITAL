import type { HTMLAttributes } from 'react'
import { Badge as DsBadge, type BadgeTone } from '../ds/badge'

type Tone = 'neutral' | 'accent' | 'success' | 'error' | 'warn'

const ds: Record<Tone, BadgeTone> = { neutral: 'neutral', accent: 'brand', success: 'ok', error: 'scarlet', warn: 'warn' }

/** The older names of the tones (accent, success, error) kept for the pages that use them; drawn by the design system badge. */
export function Badge({ tone = 'neutral', ...rest }: HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return <DsBadge {...rest} tone={ds[tone]} />
}
