import type { ReactNode } from 'react'
import { visualKindOf, type VisualKind } from '../../lib/shop-visual'

/**
 * The picture on a product card: an object cut out of any background that carries its own soft shadow (the card gives it, `--ds-object-shadow`).
 * Drawn here in SVG from the design tokens, one per kind of ticket and place to stay. Nothing is copied from the organisers' site.
 */
const SKY = 'url(#pv-sky)'
const GOLD = 'url(#pv-gold)'
const INK = 'url(#pv-ink)'

const DEFS = (
  <defs>
    <linearGradient id="pv-sky" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="var(--ds-sky-100)" />
      <stop offset="1" stopColor="var(--ds-brand)" />
    </linearGradient>
    <linearGradient id="pv-gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="var(--ds-warn-tint)" />
      <stop offset="1" stopColor="var(--ds-warn)" />
    </linearGradient>
    <linearGradient id="pv-ink" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="var(--ds-slate-700)" />
      <stop offset="1" stopColor="var(--ds-slate-950)" />
    </linearGradient>
    <linearGradient id="pv-wall" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="var(--ds-slate-0)" />
      <stop offset="1" stopColor="var(--ds-slate-100)" />
    </linearGradient>
  </defs>
)

const TICKET = 'M10 6h76a4 4 0 0 1 4 4v12a8 8 0 0 0 0 20v12a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4V42a8 8 0 0 0 0-20V10a4 4 0 0 1 4-4Z'
const STAR = 'm34 20 3.5 7.2 7.9 1.1-5.7 5.6 1.4 7.9L34 38l-7.1 3.8 1.4-7.9-5.7-5.6 7.9-1.100L34 20Z'

function Ticket({ fill, mark, edge = 'var(--ds-slate-0)' }: { fill: string; mark: ReactNode; edge?: string }) {
  return (
    <>
      <path d={TICKET} fill={fill} />
      <path d="M62 10v44" stroke={edge} strokeWidth="2" strokeDasharray="3 4" strokeLinecap="round" opacity="0.9" />
      {mark}
    </>
  )
}

const ring = (c = 'var(--ds-slate-0)') => <circle cx="34" cy="32" r="9" fill="none" stroke={c} strokeWidth="2.5" opacity="0.95" />
const plus = <path d="M34 22v20M24 32h20" stroke="var(--ds-slate-0)" strokeWidth="3" strokeLinecap="round" />
const star = (c: string) => <path d={STAR} fill={c} />

const SCENES: Record<VisualKind, ReactNode> = {
  general: <Ticket fill={SKY} mark={ring()} />,
  plus: <Ticket fill={SKY} mark={plus} />,
  golden: <Ticket fill={GOLD} mark={ring('var(--ds-slate-0)')} edge="var(--ds-warn-ink)" />,
  vip: <Ticket fill={INK} mark={star('var(--ds-warn-tint)')} edge="var(--ds-slate-100)" />,
  ultra: (
    <>
      <Ticket fill={INK} mark={star(GOLD)} edge="var(--ds-slate-100)" />
      <path d="M10 6h76a4 4 0 0 1 4 4" fill="none" stroke="var(--ds-warn)" strokeWidth="2" strokeLinecap="round" />
    </>
  ),
  'ultra-golden': (
    <>
      <g transform="translate(5 4) scale(0.88)"><Ticket fill={GOLD} mark={ring()} edge="var(--ds-warn-ink)" /></g>
      <g transform="translate(-1 -3) scale(0.88)"><Ticket fill={INK} mark={star(GOLD)} edge="var(--ds-slate-100)" /></g>
    </>
  ),
  party: (
    <>
      <path d="M48 8c-20 0-34 10-34 24s14 24 34 24 34-10 34-24S68 8 48 8Zm0 10c12 0 22 6 22 14s-10 14-22 14-22-6-22-14 10-14 22-14Z" fill={SKY} fillRule="evenodd" />
      <rect x="40" y="48" width="16" height="9" rx="2.500" fill="var(--ds-slate-0)" stroke="var(--ds-brand)" strokeWidth="1.500" />
    </>
  ),
  camping: (
    <>
      <path d="M48 8 8 54h80L48 8Z" fill={SKY} />
      <path d="M48 8 33 54h30L48 8Z" fill="var(--ds-brand-strong)" opacity="0.45" />
      <path d="M48 28 40 54h16l-8-26Z" fill="var(--ds-slate-0)" />
    </>
  ),
  prepitched: (
    <>
      <path d="M44 14 6 54h76L44 14Z" fill={SKY} />
      <path d="M44 32 36 54h16l-8-22Z" fill="var(--ds-slate-0)" />
      <path d="M44 14V4" stroke="var(--ds-slate-700)" strokeWidth="2" strokeLinecap="round" />
      <path d="M44 4h14l-4 4 4 4H44" fill="var(--ds-warn)" />
      <path d="M2 56h92" stroke="var(--ds-slate-100)" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  glamping: (
    <>
      <path d="M48 6 14 34h68L48 6Z" fill={SKY} />
      <path d="M14 34h68v22H14V34Z" fill="url(#pv-wall)" />
      <path d="M40 56V40a8 8 0 0 1 16 0v16H40Z" fill={SKY} opacity="0.85" />
      <path d="M8 22c10 8 24 10 40 8 18-2 30-8 40-18" fill="none" stroke="var(--ds-slate-700)" strokeWidth="1.200" strokeLinecap="round" />
      {[16, 30, 44, 58, 72].map((x, i) => <circle key={x} cx={x} cy={[22, 26, 28, 26, 20][i]} r="2.200" fill="var(--ds-warn)" />)}
    </>
  ),
  cabin: (
    <>
      <path d="M6 30 48 6l42 24v4H6v-4Z" fill={INK} />
      <path d="M12 34h72v22H12V34Z" fill={SKY} />
      <path d="M12 42h72M12 50h72" stroke="var(--ds-brand-strong)" strokeWidth="1.200" opacity="0.5" />
      <rect x="22" y="40" width="14" height="16" rx="1.500" fill="var(--ds-slate-0)" />
      <rect x="54" y="40" width="22" height="11" rx="1.500" fill="var(--ds-slate-0)" />
    </>
  ),
  tiny: (
    <>
      <path d="M18 8h8v10h-8z" fill="var(--ds-slate-700)" />
      <path d="M8 30 48 8l40 22v3H8v-3Z" fill={INK} />
      <path d="M14 33h68v23H14V33Z" fill="url(#pv-wall)" />
      <rect x="20" y="38" width="30" height="18" rx="2" fill={SKY} />
      <path d="M35 38v18" stroke="var(--ds-slate-0)" strokeWidth="1.500" />
      <rect x="60" y="40" width="14" height="16" rx="1.500" fill={GOLD} />
    </>
  ),
  container: (
    <>
      <rect x="6" y="14" width="84" height="40" rx="3" fill={SKY} />
      {[16, 26, 36, 46, 56, 66, 76].map((x) => <path key={x} d={`M${x} 16v36`} stroke="var(--ds-brand-strong)" strokeWidth="2" opacity="0.4" />)}
      <rect x="64" y="26" width="20" height="28" rx="1.500" fill="var(--ds-slate-0)" />
      <rect x="12" y="24" width="30" height="14" rx="1.500" fill="var(--ds-slate-0)" opacity="0.92" />
      <path d="M2 56h92" stroke="var(--ds-slate-100)" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  campervan: (
    <>
      <path d="M8 46V22a6 6 0 0 1 6-6h42c4 0 7 2 9 5l12 15c1 1.500 2 3 2 5v5H8Z" fill={SKY} />
      <path d="M58 22h6l10 13H58V22Z" fill="var(--ds-slate-0)" opacity="0.92" />
      <rect x="16" y="23" width="12" height="12" rx="2" fill="var(--ds-slate-0)" opacity="0.92" />
      <rect x="32" y="23" width="12" height="12" rx="2" fill="var(--ds-slate-0)" opacity="0.92" />
      <circle cx="26" cy="48" r="7" fill={INK} />
      <circle cx="26" cy="48" r="2.500" fill="var(--ds-slate-0)" />
      <circle cx="68" cy="48" r="7" fill={INK} />
      <circle cx="68" cy="48" r="2.500" fill="var(--ds-slate-0)" />
    </>
  ),
}

/** The cut-out picture of a product; the card gives it its soft shadow. Decorative: the name next to it says what it is. */
export function ProductVisual({ name, group, kind }: { name: string; group: 'tickets' | 'accommodation'; kind?: VisualKind }) {
  const k = kind ?? visualKindOf(name, group)
  return (
    <svg viewBox="0 0 96 64" aria-hidden="true" focusable="false" data-visual={k}>
      {DEFS}
      {SCENES[k]}
    </svg>
  )
}
