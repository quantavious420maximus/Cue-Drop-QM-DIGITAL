/**
 * Creație's own records, next to the RunPod pod: the runs we saw start (the pod keeps them on its disk only), what was saved
 * of them into the gallery, the requests to start the GPU, and who in a department may start it besides its head.
 * Kept in `store.creatie`, read and written only through `domain/creatie/store.ts`.
 */

/** Where a run's files go and who sees them: `personal:<who>` (a fan), `dept:<id>`, `marketing`, `organizare` (owner, organiser). */
export type GalleryId = string

export const RUN_STATES = ['activ', 'reusit', 'esuat'] as const
export type RunState = (typeof RUN_STATES)[number]

export interface RunOutput {
  file: string
  type: string
  name: string
}

export interface CreatieRun {
  /** the pod's own id for the run (its history entry) */
  id: string
  /** the person, for the pod (`ff_vid` is derived from it) */
  who: string
  /** who made it, stable across links: `post:<id>` for a department post, else `who` */
  author: string
  gallery: GalleryId
  tool: string
  gpuId: string
  podId: string
  startedAt: string
  state: RunState
  finishedAt: string | null
  /** time on the GPU, as the pod measured it */
  seconds: number | null
  /** from pressing Generate to the result, loading and queue included */
  total: number | null
  /** the same tool already ran on this pod before: its models were loaded */
  warm: boolean
  pricePerHour: number
  outputs: RunOutput[]
  savedAt: string | null
  saveFails: number
  saveError: string | null
}

export type ItemKind = 'image' | 'video' | 'audio' | 'other'

export interface GalleryItem {
  id: string
  runId: string
  gallery: GalleryId
  author: string
  tool: string
  name: string
  kind: ItemKind
  mime: string
  bytes: number
  blobKey: string
  createdAt: string
}

export interface StartRequest {
  id: string
  /** the author who asked */
  by: string
  byLabel: string
  departmentId: string | null
  tool: string | null
  createdAt: string
  state: 'trimisa' | 'pornita'
  doneAt: string | null
}

/** The post a department head chose to start the GPU besides them. */
export interface GpuDelegate {
  departmentId: string
  postId: string
  at: string
}

export type CreatieRecord =
  | { kind: 'run'; value: CreatieRun }
  | { kind: 'item'; value: GalleryItem }
  | { kind: 'request'; value: StartRequest }
  | { kind: 'delegate'; value: GpuDelegate }

/** Who is asking, as Creație sees them. */
export interface CreatieViewer {
  who: string
  author: string
  label: string
  /** where their runs go; null: they may look but not generate */
  gallery: GalleryId | null
  /** the organiser and the owner see every gallery */
  seesAll: boolean
  /** may start and stop the GPU */
  canStart: boolean
  /** the team's studio (Synapse); a fan gets Spark only */
  teamMode: boolean
  /** the tools that put a face or a body on another person */
  swapTools: boolean
  departmentId: string | null
  /** may ask for the GPU to be started */
  canRequest: boolean
}
