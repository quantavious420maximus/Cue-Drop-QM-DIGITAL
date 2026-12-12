import { fold, SEARCH_MIN } from './search'

/**
 * The shapes of the team tree and the pure helpers its screen uses (opening a path, looking for a name, the letters of an avatar).
 * Nothing here reads the store, so the browser can run it on the tree the server already cut to the session's reach.
 */

/** One person of the tree: the holder of a post. Only what the structure pages already show: no birth date, no pay, no contract. */
export interface TeamPerson {
  /** The post the person holds; the person's page and the post's page are both keyed by it. */
  id: string
  name: string
  title: string
  /** The work point the post stands at, by the name the organiser gave it. */
  place: string
  /** On shift now, by the clock the control room follows. */
  on: boolean
  /** A team lead. */
  lead: boolean
}

export interface TeamSub {
  id: string
  name: string
  /** The first team lead, for the card. */
  lead: TeamPerson | null
  /** The team leads first, then everybody else in the order of the document. */
  people: TeamPerson[]
  on: number
}

export interface TeamDepartment {
  id: string
  code: string
  name: string
  head: TeamPerson | null
  subs: TeamSub[]
  /** The head and the people of the teams. */
  people: number
}

export interface TeamDirection {
  id: string
  nr: number
  name: string
  mandate?: string
  /** The director of the direction (the general director for the first one). */
  head: TeamPerson | null
  departments: TeamDepartment[]
  people: number
}

export interface TeamTree {
  /** True when the session sees the whole organisation; false when it sees only its own branch. */
  whole: boolean
  /** The general director, when the session may see that post. */
  head: TeamPerson | null
  directions: TeamDirection[]
  people: number
  departments: number
  subs: number
}

/** Where a node sits: the direction, then the department and the team when it is that deep. */
export interface TreePath {
  direction: string
  department?: string
  sub?: string
}

/** The path that opens a direction, a department or a team of the tree, by its id; null when the tree does not hold it. */
export function pathTo(tree: TeamTree, id: string): TreePath | null {
  for (const dir of tree.directions) {
    if (dir.id === id) return { direction: dir.id }
    for (const dep of dir.departments) {
      if (dep.id === id) return { direction: dir.id, department: dep.id }
      for (const sub of dep.subs) if (sub.id === id) return { direction: dir.id, department: dep.id, sub: sub.id }
    }
  }
  return null
}

export const TREE_HITS = 6

export interface TreeHit {
  kind: 'direction' | 'department' | 'sub' | 'person'
  /** The id of the node, or the post of the person. */
  id: string
  /** What is shown: the name of the node or of the person. */
  label: string
  /** One quiet line: where the node sits, or the person's post and team. */
  detail: string
  /** What to open so the match is on the screen. */
  path: TreePath
}

export interface TreeSearch {
  /** What was looked for, folded. Shorter than two letters finds nothing. */
  text: string
  hits: TreeHit[]
  /** More matched than are listed. */
  more: boolean
}

/**
 * Looks in the tree the session already has (so it can never find what the session may not see), with the rule of the structure's search:
 * lower case, no diacritics, at least two letters; a department by its number or name, a person by name or post title. The teams and the
 * directions are found by name too. Departments first, then teams and directions, then people, in the order of the document.
 */
export function findInTree(tree: TeamTree, text: string, limit = TREE_HITS): TreeSearch {
  const q = fold(String(text ?? '').trim())
  if (q.length < SEARCH_MIN) return { text: q, hits: [], more: false }
  const has = (s: string): boolean => fold(s).includes(q)
  const nodes: TreeHit[] = []
  const people: TreeHit[] = []
  const seen = new Set<string>()
  const addPerson = (p: TeamPerson | null, where: string, path: TreePath): void => {
    if (!p || seen.has(p.id) || !has(`${p.name} ${p.title}`)) return
    seen.add(p.id)
    people.push({ kind: 'person', id: p.id, label: p.name, detail: `${p.title} · ${where}`, path })
  }
  for (const dir of tree.directions) {
    if (has(dir.name)) nodes.push({ kind: 'direction', id: dir.id, label: dir.name, detail: '', path: { direction: dir.id } })
    addPerson(dir.head, dir.name, { direction: dir.id })
    for (const dep of dir.departments) {
      const at: TreePath = { direction: dir.id, department: dep.id }
      if (has(`${dep.code} ${dep.name}`)) nodes.unshift({ kind: 'department', id: dep.id, label: dep.name, detail: dir.name, path: at })
      addPerson(dep.head, dep.name, at)
      for (const sub of dep.subs) {
        const inside: TreePath = { ...at, sub: sub.id }
        if (has(sub.name)) nodes.push({ kind: 'sub', id: sub.id, label: sub.name, detail: dep.name, path: inside })
        for (const p of sub.people) addPerson(p, sub.name, inside)
      }
    }
  }
  // the departments were put in front as they were met: back in the order of the document
  const departments = nodes.filter((n) => n.kind === 'department').reverse()
  const all = [...departments, ...nodes.filter((n) => n.kind !== 'department'), ...people]
  return { text: q, hits: all.slice(0, limit), more: all.length > limit }
}

/** The two letters of an avatar: the first letter of the first name and of the last one. No photo exists, and none is invented. */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return ''
  const first = parts[0][0] ?? ''
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? '') : ''
  return (first + last).toLocaleUpperCase('ro')
}

/** How many people of a team are shown before „Arată toți”. */
export const TEAM_PAGE = 24

/**
 * Which Romanian form a count takes: „1 om”, „7 oameni”, „20 de oameni”. From 20 on the noun takes „de”, except where the last two
 * digits are 01 to 19 („105 oameni”). English only tells one from many.
 */
export function countForm(n: number): 'one' | 'few' | 'many' {
  if (n === 1) return 'one'
  const tail = n % 100
  return n === 0 || (tail >= 1 && tail <= 19) ? 'few' : 'many'
}

export type StructureView = 'lista' | 'arbore'

/** The address parameter of the structure page that keeps „Listă” or „Arbore”. Absent (or anything else) is the list, the page as it always was. */
export const VIEW_PARAM = 'vedere'
/** The tree is what the page opens on (it shows the people at once); the level-by-level list is asked for with `?vedere=lista`. */
export const viewOf = (v: unknown): StructureView => (v === 'lista' ? 'lista' : 'arbore')
