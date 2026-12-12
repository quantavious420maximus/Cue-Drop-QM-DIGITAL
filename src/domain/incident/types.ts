import type { Result } from '../types'

export type { Result }

export type ReportKind = 'intarziere' | 'anulare'
export type ReportStatus = 'nou' | 'in_lucru' | 'rezolvat'

export const REPORT_REASONS = ['transport', 'sanatate', 'tehnic', 'altul'] as const
export type ReportReason = (typeof REPORT_REASONS)[number]
export const REASON_LABEL: Record<ReportReason, string> = {
  transport: 'transport',
  sanatate: 'sănătate',
  tehnic: 'motive tehnice',
  altul: 'alt motiv',
}

export const TEAMS = ['transport', 'tehnic', 'comunicare', 'suport'] as const
export type Team = (typeof TEAMS)[number]
export const TEAM_LABEL: Record<Team, string> = { transport: 'Transport', tehnic: 'Tehnic', comunicare: 'Comunicare', suport: 'Suport' }

export const FAN_CHOICES = ['alta_zi', 'beneficiu', 'rambursare'] as const
export type FanChoiceKind = (typeof FAN_CHOICES)[number]
export const CHOICE_LABEL: Record<FanChoiceKind, string> = {
  alta_zi: 'Biletul valabil într-o altă zi',
  beneficiu: 'Un beneficiu din partea festivalului',
  rambursare: 'O cerere de rambursare',
}

export type OptionKind = 'muta' | 'alt_interval' | 'inlocuieste' | 'anuleaza'

/** What the organiser decided, kept on the report. */
export interface Decision {
  option: string
  option_kind: OptionKind
  option_label: string
  fan_choices: FanChoiceKind[]
  by: string
  at: string
  tickets_notified: number
}

export interface ArtistReport {
  id: string
  /** The act's id in links (`trupa-nisipul-canta`). */
  act: string
  act_name: string
  slot_id: string
  kind: ReportKind
  minutes: number | null
  reason: ReportReason | null
  note: string
  created_at: string
  status: ReportStatus
  decision: Decision | null
}

export type TeamTaskStatus = 'de_facut' | 'preluat' | 'gata'

export interface TeamTask {
  id: string
  report_id: string
  team: Team
  title: string
  status: TeamTaskStatus
  taken_by: string | null
  created_at: string
  done_at: string | null
}

/** One ticket's answer to a notice. One per ticket and report. */
export interface FanChoice {
  report_id: string
  barcode: string
  choice: FanChoiceKind
  /** The day (`YYYY-MM-DD`), the benefit id, or the fan's own words for a refund request. */
  detail: string
  at: string
  /** The support case a refund request opened. */
  case_id: string | null
}

/** `1 minut`, `5 minute`, `30 de minute`: the way Romanian counts them. */
export function minutesText(n: number): string {
  if (n === 1) return '1 minut'
  const last = n % 100
  return `${n}${last === 0 || last >= 20 ? ' de' : ''} minute`
}
