import type { NodeRef, Op } from './model'

/** What dropping `dragged` on `target` asks for, or null when that drop means nothing: a post goes into a team or under another post, a team into a department, a department under a direction. */
export function dropOp(dragged: NodeRef, target: NodeRef): Op | null {
  if (dragged.kind === target.kind && dragged.id === target.id) return null
  const ok =
    (dragged.kind === 'post' && (target.kind === 'subdepartment' || target.kind === 'post')) ||
    (dragged.kind === 'subdepartment' && target.kind === 'department') ||
    (dragged.kind === 'department' && target.kind === 'direction')
  return ok ? { t: 'move', node: dragged, to: target } : null
}

/** What can be added under a node, and what it is called: the kind of node a „Adaugă” button makes. */
export function addKindUnder(parent: NodeRef['kind'], level?: number): { kind: 'department' | 'subdepartment' | 'post'; label: string } | null {
  switch (parent) {
    case 'direction':
      return { kind: 'department', label: 'departament' }
    case 'department':
      return { kind: 'subdepartment', label: 'echipă (subdepartament)' }
    case 'subdepartment':
      return { kind: 'post', label: 'șef de echipă' }
    case 'post':
      return level !== undefined && level >= 4 ? null : level === 3 ? { kind: 'post', label: 'post de execuție' } : null
    default:
      return null
  }
}
