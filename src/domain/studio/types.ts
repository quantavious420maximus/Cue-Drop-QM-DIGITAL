import type { Result } from '../structura/types'
import type { JackpotData, MontageData } from '../jackpot/types'

export type { Result }

/** The mark every clip and every screen of Studio carries: it is a mock-up, and it is made by a program. */
export const DEMO_MARK = 'machetă de demo · conținut generat cu AI'
export const AI_LABEL = 'conținut generat cu AI'
/** Shown on the consent screen: the text is a demo, nobody had it checked by a lawyer. */
export const CONSENT_NOTE = 'text de demo, neverificat juridic'

/** One file of a scan, as the store keeps it: a name, a size and a hash. Never the bytes (the image stays in the browser, or in the project). */
export interface ScanFile {
  name: string
  size: number
  /** SHA-256 in hex, 64 characters. */
  hash: string
}

/**
 * What the artist agreed to, in a record of its own: the purpose, the exact text that was on the screen, its version and the dates.
 * Withdrawing writes `withdrawn_at`; the record itself is never changed or deleted.
 */
export interface StudioConsent {
  id: string
  act: string
  /** The scan this consent was used for; null while the artist has consented and not yet sent the files. Written once. */
  scan_id: string | null
  purpose: string
  /** The text as it was shown, word for word. */
  text: string
  version: string
  given_at: string
  withdrawn_at: string | null
}

/**
 * What is kept in the store: `primita` until the organiser decides, then `aprobata` or `respinsa`. „În antrenare” and „gata” are worked out from
 * the time since the approval (`scanStatus`), so nothing writes while the model „trains”. A withdrawn consent shows as `retrasa`.
 */
export type ScanStored = 'primita' | 'aprobata' | 'respinsa'
export type ScanStatus = ScanStored | 'in_antrenare' | 'gata' | 'retrasa'

export const SCAN_STATUS_LABEL: Record<ScanStatus, string> = {
  primita: 'Primită, așteaptă organizatorul',
  aprobata: 'Aprobată de organizator',
  in_antrenare: 'În antrenare (simulat)',
  gata: 'Gata',
  respinsa: 'Respinsă',
  retrasa: 'Consimțământ retras',
}

export interface Scan {
  id: string
  act: string
  artist_name: string
  status: ScanStored
  files: ScanFile[]
  consent_id: string
  submitted_at: string
  decided_at: string | null
  decided_by_post_id: string | null
  /** Who decided, as written on the screen („Organizator”, or the name of the post). */
  decided_by_label: string | null
  reject_reason: string | null
  decision_id: string | null
  model_id: string | null
}

/**
 * The model of an artist: an identifier and a name. `path` is where the engine keeps it; it is internal and never leaves the domain
 * (the views below do not have the field, and a test reads every GraphQL answer for it).
 */
export interface ArtistModel {
  id: string
  act: string
  artist_name: string
  scan_id: string
  consent_id: string
  created_at: string
  withdrawn_at: string | null
  path: string
}

export const CLIP_FORMATS = ['tiktok', 'instagram'] as const
export type ClipFormat = (typeof CLIP_FORMATS)[number]
export const FORMAT_LABEL: Record<ClipFormat, string> = { tiktok: 'TikTok (9:16)', instagram: 'Instagram (4:5)' }

export const CLIP_STYLES = ['ugc', 'live', 'lyric', 'minimal'] as const
export type ClipStyle = (typeof CLIP_STYLES)[number]
export const STYLE_LABEL: Record<ClipStyle, string> = { ugc: 'În stil UGC, de la un fan', live: 'Energie de concert', lyric: 'Versuri pe ecran', minimal: 'Minimal' }

/** What the simulated engine draws: abstract motion, the artist's name as text, never a face. */
export interface ClipSpec {
  seed: number
  palette: [string, string, string]
  motion: 'pulse' | 'wave' | 'orbit' | 'grid'
  seconds: number
  aspect: '9:16' | '4:5'
  headline: string
  track: string
  caption: string
}

export type ClipStatus = 'ciorna' | 'trimis' | 'aprobat' | 'respins' | 'programat' | 'oprit' | 'publicat'

export const CLIP_STATUS_LABEL: Record<ClipStatus, string> = {
  ciorna: 'Ciornă',
  trimis: 'Trimis la aprobare',
  aprobat: 'Aprobat',
  respins: 'Respins',
  programat: 'Programat (simulat)',
  oprit: 'Oprit',
  publicat: 'Publicat (simulat)',
}

/** Kept in the store; `publicat` is not: it is a scheduled clip whose moment has passed, worked out on reading. */
export type ClipStored = Exclude<ClipStatus, 'publicat'>

export interface Clip {
  id: string
  model_id: string
  act: string
  artist_name: string
  track: string
  format: ClipFormat
  style: ClipStyle
  text: string
  spec: ClipSpec
  status: ClipStored
  requested_by_post_id: string
  requested_by_label: string
  requested_at: string
  handoff_id: string | null
  sent_at: string | null
  decided_by_post_id: string | null
  decided_by_label: string | null
  decided_at: string | null
  decision_id: string | null
  reject_reason: string | null
  scheduled_for: string | null
  scheduled_by_label: string | null
  stopped_reason: string | null
  /** The consent the clip rests on, and its version, for the trail. */
  consent_id: string
  consent_version: string
  /** A campaign it was attached to as official source material: a link between records, nothing else. */
  campaign_id: string | null
  attached_at: string | null
  /** `jackpot` for a clip made by Jackpot UGC (the concept and the style id are in `jackpot`); absent for the others. */
  kind?: 'jackpot' | 'montage'
  jackpot?: JackpotData
  /** A clip of kind `montage`: the plan and the file's facts. The video itself is never kept here. */
  montage?: MontageData
}
