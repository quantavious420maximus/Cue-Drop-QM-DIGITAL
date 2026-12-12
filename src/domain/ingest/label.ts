import type { DataInfo } from '../control/types'

export type ChipTone = 'warn' | 'ok' | 'scarlet'

export interface Chip {
  text: string
  tone: ChipTone
  /** The longer line for the tooltip. */
  title: string
  /** A sentence for the screen when the numbers cannot be taken as they are, or null. */
  notice: string | null
}

const ago = (seconds: number): string => (seconds < 60 ? `${Math.max(0, Math.round(seconds))} s` : `${Math.floor(seconds / 60)} min`)

/**
 * What the quiet chip in the top bar of Event Control says about the numbers: „Simulare”, „Live · acum 4 s”, or, in scarlet, „Live · fără date de 2 min”.
 * `elapsed` is the time that passed on this screen since the answer arrived, so the chip keeps counting between two polls.
 */
export function chipOf(data: DataInfo, elapsedSeconds = 0): Chip {
  if (data.source === 'simulator') return { text: 'Simulare', tone: 'warn', title: 'Toate numerele de pe acest ecran sunt inventate pentru demonstrație (date simulate).', notice: null }
  const mixed = data.source === 'mixed' ? ' (mixt)' : ''
  const parts = data.live ? Object.entries(data.live.channels).filter(([, on]) => !on).map(([name]) => ({ gates: 'porți', payments: 'plăți', stock: 'stoc', pings: 'locație' })[name as 'gates']) : []
  const detail = data.source === 'mixed' ? ` Nu au trimis nimic în ultimele minute: ${parts.join(', ')}. Cifrele lor sunt estimate sau din ora de început.` : ''
  if (data.no_data || data.freshness_seconds === null) {
    return { text: 'Live · fără date', tone: 'scarlet', title: 'Sursa live nu a primit încă niciun eveniment.', notice: 'Sursa live nu a primit încă niciun eveniment, deci nu e nimic de arătat. Pornește emițătorul din Regie sau conectează porțile, cashless-ul și aplicația.' }
  }
  const seconds = data.freshness_seconds + elapsedSeconds
  if (seconds > data.stale_after_seconds) {
    return { text: `Live · fără date de ${ago(seconds)}`, tone: 'scarlet', title: `Ultimul eveniment a sosit acum ${ago(seconds)}.${detail}`, notice: `Nu au mai sosit evenimente de ${ago(seconds)}. Cifrele de mai jos sunt ultimele primite, nu cele de acum.` }
  }
  return { text: `Live${mixed} · acum ${ago(seconds)}`, tone: 'ok', title: `Numerele vin din evenimentele primite.${detail}`, notice: null }
}
