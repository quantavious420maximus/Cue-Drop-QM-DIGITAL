/** Which illustration a product gets: worked out from its name, so a new store with other names still gets a fitting one. Pure. */
export const VISUAL_KINDS = ['general', 'plus', 'golden', 'vip', 'ultra', 'ultra-golden', 'party', 'camping', 'prepitched', 'glamping', 'cabin', 'tiny', 'container', 'campervan'] as const
export type VisualKind = (typeof VISUAL_KINDS)[number]

export function visualKindOf(name: string, group: 'tickets' | 'accommodation'): VisualKind {
  const n = name.toLowerCase()
  if (/ultra vip/.test(n) && /golden/.test(n)) return 'ultra-golden'
  if (/ultra vip/.test(n)) return 'ultra'
  if (/golden circle/.test(n)) return 'golden'
  if (/\bvip\b/.test(n)) return 'vip'
  if (/campervan|camper van/.test(n)) return 'campervan'
  if (/container/.test(n)) return 'container'
  if (/tiny house/.test(n)) return 'tiny'
  if (/cabin/.test(n)) return 'cabin'
  if (/glamping/.test(n)) return 'glamping'
  if (/pre-?pitched/.test(n)) return 'prepitched'
  if (/camping/.test(n)) return 'camping'
  if (/access plus/.test(n)) return 'plus'
  if (/party/.test(n)) return 'party'
  return group === 'accommodation' ? 'camping' : 'general'
}

/** How a ticket card is tinted, after the organisers' page: the Golden Circle ones green, the VIP ones purple, the rest plain. Pure. */
export type CardTone = 'plain' | 'golden' | 'premium'

export function toneOf(kind: VisualKind): CardTone {
  if (kind === 'golden') return 'golden'
  if (kind === 'vip' || kind === 'ultra' || kind === 'ultra-golden') return 'premium'
  return 'plain'
}

/**
 * The name a card shows in big letters: the catalogue name without the festival and year in front and the "5 Days Pass" behind
 * (the card says the number of days on its own line). A dash left inside the name becomes a middle dot. The full name stays on the card
 * for screen readers and in the cart. Pure.
 */
export function shortName(name: string): string {
  const short = name
    .replace(/^BEACH,?\s*PLEASE!?\s*\d{4}\s*:\s*/i, '')
    .replace(/\s*[–—-]\s*\d+\s*Days?\s*Pass\s*$/i, '')
    .replace(/\s*[–—]\s*/g, ' · ')
    .trim()
  return short || name
}
