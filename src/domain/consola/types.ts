export const SOURCES = ['juridic', 'suport', 'clipuri', 'recomandari', 'antifrauda', 'logistica', 'lansare'] as const
export type Source = (typeof SOURCES)[number]

export const SOURCE_LABEL: Record<Source, string> = {
  juridic: 'Juridic',
  suport: 'Suport',
  clipuri: 'Clipuri',
  recomandari: 'Recomandări',
  antifrauda: 'Anti-fraudă',
  logistica: 'Logistică',
  lansare: 'Lansare',
}

/** 3 is the most urgent. */
export type Severity = 1 | 2 | 3

/** One thing an organiser should look at today. Never stored: it is worked out from the other features each time. */
export interface Signal {
  /** Stable for the same cause, so a signal that is still there keeps its id. */
  id: string
  source: Source
  severity: Severity
  title: string
  detail: string
  /** Number of items behind an aggregate alert, independent of its translated title. */
  count?: number
  /** A date (`YYYY-MM-DD`) or a local time (`YYYY-MM-DDTHH:MM`), or null when nothing has a deadline. */
  due_at: string | null
  /** The page that resolves it. */
  href: string
  /** Comes before every other signal of the same severity: an artist is waiting for an answer. */
  pinned?: boolean
  /** The work point it is about, when it is about one. */
  work_point_id?: string
  /** A contradiction of the regulations: the key of the rule (`checkin.fee`), so the page can name it the way a person reads it. */
  rule_key?: string
}
