import { isNodeKind, type NodeRef, type Op } from './model'

const node = (v: unknown): NodeRef | null => {
  const o = v as { kind?: unknown; id?: unknown } | null
  return o && typeof o === 'object' && isNodeKind(o.kind) && typeof o.id === 'string' && o.id.length > 0 && o.id.length <= 80 ? { kind: o.kind, id: o.id } : null
}

/** An edit as it arrives from a browser: nothing in it is trusted, every field is checked and everything else is thrown away. */
export function parseOp(v: unknown): Op | null {
  const o = v as Record<string, unknown> | null
  if (!o || typeof o !== 'object') return null
  switch (o.t) {
    case 'rename': {
      const n = node(o.node)
      return n && typeof o.name === 'string' && o.name.length <= 400 ? { t: 'rename', node: n, name: o.name } : null
    }
    case 'add': {
      const parent = node(o.parent)
      const kind = o.kind
      return parent && (kind === 'department' || kind === 'subdepartment' || kind === 'post') && typeof o.name === 'string' && o.name.length <= 400 ? { t: 'add', kind, parent, name: o.name } : null
    }
    case 'move': {
      const n = node(o.node)
      const to = node(o.to)
      return n && to ? { t: 'move', node: n, to } : null
    }
    case 'delete': {
      const n = node(o.node)
      return n ? { t: 'delete', node: n } : null
    }
    case 'add_scene':
      return o.name === undefined || o.name === null ? { t: 'add_scene' } : typeof o.name === 'string' && o.name.length <= 400 ? { t: 'add_scene', name: o.name } : null
    default:
      return null
  }
}
