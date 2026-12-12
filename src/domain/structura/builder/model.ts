import type { Slot, Transport } from '../../logistica/types'
import type { Collection } from '../../store'
import type { Department, Direction, Post, SubDepartment, WorkPoint } from '../types'
import { LEVELS } from '../types'

/**
 * What the builder works on: the collections the structure lives in, and the two that carry a work point's name (the programme's stage and the
 * transports' starting point). A real `Store` is one of these; so is the model of a draft (plain maps), which is why every edit is written once.
 */
export interface StructureStore {
  directions: Collection<Direction>
  departments: Collection<Department>
  subdepartments: Collection<SubDepartment>
  posts: Collection<Post>
  workPoints: Collection<WorkPoint>
  slots: Collection<Slot>
  transports: Collection<Transport>
  /** Only sequences (the next id of a new post). */
  counters: Collection<number>
}

export const COLLECTIONS = ['directions', 'departments', 'subdepartments', 'posts', 'workPoints', 'slots', 'transports'] as const
export type CollectionName = (typeof COLLECTIONS)[number]

export type NodeKind = 'direction' | 'department' | 'subdepartment' | 'post' | 'workpoint'
export const NODE_KINDS: readonly NodeKind[] = ['direction', 'department', 'subdepartment', 'post', 'workpoint']
export const isNodeKind = (v: unknown): v is NodeKind => typeof v === 'string' && (NODE_KINDS as readonly string[]).includes(v)

export interface NodeRef {
  kind: NodeKind
  id: string
}

/** One edit, as data: it can be saved (a draft is a template and a list of these) and replayed. */
export type Op =
  | { t: 'rename'; node: NodeRef; name: string }
  /** `parent` is a direction (for a department), a department (for a sub-department), a sub-department (a team lead) or a post (a subordinate). */
  | { t: 'add'; kind: 'department' | 'subdepartment' | 'post'; parent: NodeRef; name: string }
  | { t: 'move'; node: NodeRef; to: NodeRef }
  | { t: 'delete'; node: NodeRef }
  | { t: 'add_scene'; name?: string }

/** Who edits and how far: everything (the owner, the organiser) or one department (its head). */
export interface Editor {
  /** The author written in the journal: `owner`, `organizator` or `post:<id>`. */
  by: string
  /** How the author is named on screen. */
  label: string
  scope: 'all' | { department_id: string }
}

export const levelIndex = (level: Post['level']): number => LEVELS.indexOf(level)

export const MAX_HISTORY = 20
export const MAX_NAME = 80

export const CENTRAL = 'central'

export const ref = (kind: NodeKind, id: string): NodeRef => ({ kind, id })
export const sameRef = (a: NodeRef, b: NodeRef): boolean => a.kind === b.kind && a.id === b.id

/** Every post under `id` (its subordinates, and theirs), `id` itself not included. Safe on a structure with a cycle. */
export function subtreeOf(posts: Collection<Post>, id: string): Post[] {
  const children = new Map<string, Post[]>()
  for (const p of posts.values()) if (p.boss_id !== null) (children.get(p.boss_id) ?? children.set(p.boss_id, []).get(p.boss_id)!).push(p)
  const out: Post[] = []
  const seen = new Set([id])
  const stack = [id]
  while (stack.length > 0) {
    for (const c of children.get(stack.pop()!) ?? []) {
      if (seen.has(c.id)) continue
      seen.add(c.id)
      out.push(c)
      stack.push(c.id)
    }
  }
  return out
}

/** The head of a department: its post of level `sef_departament`; the general director is the head of the general direction's own department. */
export function headOf(posts: Collection<Post>, departmentId: string): Post | null {
  let found: Post | null = null
  for (const p of posts.values()) {
    if (p.department_id !== departmentId || levelIndex(p.level) > levelIndex('sef_departament')) continue
    if (p.level === 'sef_departament') return p
    found ??= p
  }
  return found
}

/** May `boss` be the boss of `post`? The boss is of a higher level; execution posts may also answer to another execution post (the document has such chains). */
export const mayReportTo = (post: Post, boss: Post): boolean => levelIndex(boss.level) < levelIndex(post.level) || (post.level === 'executie' && boss.level === 'executie')
