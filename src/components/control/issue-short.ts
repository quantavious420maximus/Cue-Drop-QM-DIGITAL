import type { ControlView, IssueCard } from '../../domain/control/view'
import type { Key, TFn } from '../../lib/i18n'

/** The short title of an issue card: the place, and its condition in a few words. The whole sentence stays in the card's detail. */
export interface ShortIssue {
  title: string
  /** Null when the kind has no short condition: the card then keeps its sentence. */
  condition: string | null
}

type Figures = Pick<ControlView, 'sectors' | 'gates' | 'stock'>

const REPORT: Partial<Record<IssueCard['kind'], Key>> = {
  raport_incident: 'iss.s.report.incident',
  raport_coada: 'iss.s.report.queue',
  raport_stoc: 'iss.s.report.stock',
  raport_ajutor: 'iss.s.report.help',
  intarziere_artist: 'iss.s.late',
  bloc_sanitar: 'iss.s.sanitary',
}

/**
 * „Zona Nibiru Arena · 91% plin”: the place and the figure the issue is about, read from the same telemetry the boards show (never cut out of
 * the sentence). A kind with no figure of its own (the accounts, a forecast) gives no condition. Pure.
 */
export function shortIssue(card: Pick<IssueCard, 'kind' | 'work_point_id' | 'place' | 'progress'>, view: Figures, t: TFn, num: (n: number) => string): ShortIssue {
  const title = card.place
  if (card.progress?.stage === 'rezolvat') return { title, condition: t('iss.s.resolved') }
  const pct = (n: number): number => Math.round(n * 100)
  switch (card.kind) {
    case 'sector_aglomerat': {
      const s = view.sectors.find((x) => x.id === card.work_point_id)
      return { title, condition: s ? t('iss.s.sector', { p: pct(s.fill) }) : null }
    }
    case 'coada_inainte_de_scena':
    case 'coada_poarta': {
      const g = view.gates.find((x) => x.id === card.work_point_id)
      return { title, condition: g ? t('iss.s.gate', { n: num(g.queue) }) : null }
    }
    case 'stoc_scazut': {
      const b = view.stock.find((x) => x.id === card.work_point_id)
      return { title, condition: b ? (b.minutes_left !== null && b.minutes_left < 999 ? t('iss.s.stockLeft', { p: pct(b.stock), m: b.minutes_left }) : t('iss.s.stock', { p: pct(b.stock) })) : null }
    }
    default: {
      const key = REPORT[card.kind]
      return { title, condition: key ? t(key) : null }
    }
  }
}
