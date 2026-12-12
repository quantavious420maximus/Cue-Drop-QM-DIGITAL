import type { Result } from '../structura/types'

export type { Result }

/** The longest message, in characters. Plain text only: no markup, no links turned into anything. */
export const MESSAGE_MAX = 2000
/** The most posts one message may mention. */
export const MENTIONS_MAX = 10

/** What a thread can be about. `problema`: the key of an issue of Event Control; `loc`: a work point; `contract`, `factura`: ids of the accounts; `post`: a post of the structure. */
export const OBJECT_KINDS = ['problema', 'loc', 'contract', 'factura', 'post'] as const
export type ObjectKind = (typeof OBJECT_KINDS)[number]
export const isObjectKind = (v: unknown): v is ObjectKind => typeof v === 'string' && (OBJECT_KINDS as readonly string[]).includes(v)

export interface ObjectRef {
  kind: ObjectKind
  id: string
}

/**
 * A conversation. `obiect`: about one object; `departamente`: between two departments; `directa`: to one post (or one department) without an object.
 * Who may see it is only who is in it: the posts in `post_ids` and every post of the departments in `department_ids`. The owner and the organiser see all.
 */
export interface Thread {
  id: string
  kind: 'obiect' | 'departamente' | 'directa'
  subject: string
  object: ObjectRef | null
  department_ids: string[]
  post_ids: string[]
  created_by_post_id: string
  created_at: string
  last_at: string
  message_count: number
  handoff_id: string | null
  /** The simulation run (the prepared hard evening) it was opened in: it goes away when that run stops. */
  sim_run?: string
}

/** One message. `n` counts from 1 inside the thread: „read up to n” is what the seen record keeps. */
export interface Message {
  id: string
  thread_id: string
  n: number
  from_post_id: string
  at: string
  text: string
  /** Posts picked from the list, never typed. They are in the thread from then on. */
  mentions: string[]
  to_department_id: string | null
  to_post_id: string | null
  /** The simulation run (the prepared hard evening) it was written in: it goes away when that run stops. */
  sim_run?: string
}

export const HANDOFF_STATUSES = ['trimisa', 'primita', 'in_lucru', 'inchisa', 'refuzata'] as const
export type HandoffStatus = (typeof HANDOFF_STATUSES)[number]

export const HANDOFF_STATUS_LABEL: Record<HandoffStatus, string> = {
  trimisa: 'Trimisă',
  primita: 'Primită',
  in_lucru: 'În lucru',
  inchisa: 'Închisă',
  refuzata: 'Refuzată',
}

/** Open: still somebody's to do. */
export const isOpenStatus = (s: HandoffStatus): boolean => s !== 'inchisa' && s !== 'refuzata'

export interface HandoffStep {
  status: HandoffStatus
  at: string
  by_post_id: string
  reason?: string
  /** The department had no head post: the organiser answered in the name of its most senior post. */
  stand_in?: true
}

/**
 * A task one department hands to another (`predare`), or assigns to one post with a confirmation of receipt (`atribuire`: `to_post_id` is set,
 * and only that post confirms). It has a term and a status, and a thread where it is talked about.
 */
export interface Handoff {
  id: string
  kind: 'predare' | 'atribuire'
  thread_id: string
  subject: string
  detail: string
  object: ObjectRef | null
  from_post_id: string
  from_department_id: string | null
  to_department_id: string | null
  to_post_id: string | null
  /** ISO. */
  due: string
  status: HandoffStatus
  refuse_reason: string | null
  created_at: string
  updated_at: string
  history: HandoffStep[]
}

/** What one reader has read: for each thread, the number `n` of the last message read. A reader is `post:<id>`, `all` (the owner and the organiser) or a box (`department:<id>`). */
export interface MessageSeen {
  key: string
  threads: Record<string, number>
}
