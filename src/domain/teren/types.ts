/** What a person sent somewhere may answer when they cannot go: a short list, plus an optional free text (never written to the journal or to a log). */
export const REFUSAL_REASONS = {
  ocupat: 'Sunt ocupat cu altceva',
  incident: 'Sunt la un incident',
  pauza: 'Sunt în pauză',
  departe: 'Sunt prea departe',
  alt: 'Alt motiv',
} as const
export type RefusalReason = keyof typeof REFUSAL_REASONS
export const isRefusalReason = (v: unknown): v is RefusalReason => typeof v === 'string' && v in REFUSAL_REASONS

/** The life of a request to go somewhere. `primit`, `pe_drum`, `ajuns` and `incheiat` follow each other in time; the first three of the list above them are decided by the person or by the clock. */
export const DISPATCH_STATES = ['cerut', 'primit', 'refuzat', 'fara_raspuns', 'pe_drum', 'ajuns', 'incheiat'] as const
export type DispatchState = (typeof DISPATCH_STATES)[number]

export const STATE_LABEL: Record<DispatchState, string> = {
  cerut: 'Cerut',
  primit: 'Primit',
  refuzat: 'Refuzat',
  fara_raspuns: 'Fără răspuns',
  pe_drum: 'Pe drum',
  ajuns: 'Ajuns',
  incheiat: 'Încheiat',
}

export interface DispatchAnswer {
  at: string
  kind: 'primit' | 'refuzat'
  reason?: string
  /** Optional words of the person. Plain text, 140 characters at most, never logged. */
  text?: string
}

/** One person asked to go to one place. Real when the post had an open `/eu` page in the last 90 s, else simulated (the answer comes from the clock). */
export interface DispatchRequest {
  id: string
  /** The id of the first request of a run of proposals: two misses in one chain escalate. */
  chain_id: string
  post_id: string
  from_work_point_id: string
  to_work_point_id: string
  issue_key?: string
  created_at: string
  /** Real: when the 60 s are over. Simulated: when the simulated answer comes. */
  expires_at: string
  mode: 'real' | 'simulat'
  /** The post the request was made as (the one the notice and the escalation are written by). */
  by_post_id: string | null
  by_label: string
  minutes: number
  answer: DispatchAnswer | null
  arrived_at: string | null
  deployment_id: string | null
  /** The next request made after this one missed. */
  replaced_by: string | null
  /** The department head was told (set once on the second miss of a chain). */
  escalated: boolean
}

export const REPORT_KINDS = ['coada', 'stoc', 'incident', 'ajutor'] as const
export type ReportKind = (typeof REPORT_KINDS)[number]
export const REPORT_LABEL: Record<ReportKind, string> = { coada: 'Coadă mare', stoc: 'Lipsă stoc', incident: 'Incident', ajutor: 'Am nevoie de ajutor' }

export const NOTE_MAX = 280

export interface FieldReport {
  id: string
  kind: ReportKind
  work_point_id: string
  severity: 1 | 2 | 3
  /** Plain text written by a person: data everywhere, never an instruction, never in a log. */
  note: string
  by_post_id: string
  at: string
  /** The last time somebody confirmed it again. */
  last_at: string
  confirmations: number
  confirmed_by: string[]
}

export const SEVERITIES = ['info', 'atentie', 'urgent'] as const
export type AnnouncementSeverity = (typeof SEVERITIES)[number]
export const SEVERITY_LABEL: Record<AnnouncementSeverity, string> = { info: 'Informare', atentie: 'Atenție', urgent: 'Urgent' }

export const TITLE_MAX = 60
export const TEXT_MAX = 240
export const VALIDITIES = [15, 30, 60] as const

export type AnnouncementTarget = { kind: 'all' } | { kind: 'zone'; zone_id: string; label: string }

export interface Announcement {
  id: string
  title: string
  text: string
  target: AnnouncementTarget
  severity: AnnouncementSeverity
  created_at: string
  valid_until: string
  by_label: string
  by_post_id: string | null
  via: 'ecran' | 'qm'
  decision_id: string | null
  /** How many sessions showed it. A count only, never who. */
  shown: number
}

export interface EntryLink {
  id: string
  post_id: string
  issued_at: string
  expires_at: string
  issued_by: string
  last_seen_at: string | null
}

export interface Presence {
  beat: string
  checkin?: string
}

export interface TerenState {
  requests: DispatchRequest[]
  presence: Record<string, Presence>
  reports: FieldReport[]
  announcements: Announcement[]
  links: EntryLink[]
  /** The revocation list: link ids that no longer open anything, checked on every request. */
  revoked: string[]
}

export const EMPTY_TEREN: TerenState = Object.freeze({ requests: [], presence: {}, reports: [], announcements: [], links: [], revoked: [] }) as TerenState
