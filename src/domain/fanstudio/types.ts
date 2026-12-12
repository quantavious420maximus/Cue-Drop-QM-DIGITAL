import type { Result } from '../types'

export type { Result }

export const TEMPLATE_IDS = ['montaj-ritm', 'clip-campanie', 'vertical', 'mesaj-artist'] as const
export type TemplateId = (typeof TEMPLATE_IDS)[number]
export const isTemplateId = (v: unknown): v is TemplateId => (TEMPLATE_IDS as readonly unknown[]).includes(v)

export type Audience = 'fan' | 'echipa'
export type Engine = 'montage' | 'reframe' | 'mesaj-artist'
export type Field = 'materiale' | 'piesa' | 'text' | 'durata'

export interface StudioTemplate {
  id: TemplateId
  audience: Audience
  engine: Engine
  /** A clip made with our own engine, played muted in the grid; null when the card shows its poster only (the artist's message: no real face in an example). */
  example: string | null
  poster: string
  /** True when the result went through an AI tool: it then carries the "auto-generated content" label. */
  ai: boolean
  requiresModel: boolean
  fields: readonly Field[]
}

export type SubmissionStatus = 'asteapta' | 'aprobat' | 'respins' | 'postat'
export type Mime = 'video/mp4' | 'video/webm'
export const MIMES: readonly Mime[] = ['video/mp4', 'video/webm']

export interface StudioSubmission {
  id: string
  /** The Frontrow fan (`f-3`). */
  fanId: string
  campaignId: string
  templateId: TemplateId
  blobKey: string
  bytes: number
  seconds: number
  mime: Mime
  aiLabel: boolean
  status: SubmissionStatus
  reason?: string
  reviewedBy?: string
  reviewedAt?: string
  postUrl?: string
  clipId?: string
  createdAt: string
  requestId: string
  /** The file was deleted after its campaign ended (see `expiredKeys`); the record stays. */
  fileRemoved?: true
}

export interface StudioSettings {
  dailyQuota: number
  fanTemplates: TemplateId[]
}

/** One row of the `studio` collection: keyed `sub:<id>`, `quota:<fanId>:<yyyy-mm-dd>` or `settings`. */
export type StudioRecord =
  | { kind: 'sub'; value: StudioSubmission }
  | { kind: 'quota'; value: { fanId: string; day: string; count: number } }
  | { kind: 'settings'; value: StudioSettings }
