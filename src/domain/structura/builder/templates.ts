import { buildOrganisation } from '../seed'
import type { Department, Direction, Post, SubDepartment, WorkPoint, WorkPointKind } from '../types'
import { subtreeOf, type StructureStore } from './model'

/** The kinds of place that come in numbered copies (`Scenă 1` to `Scenă 6`): a template says how many of each it keeps. */
export type CountedKind = Exclude<WorkPointKind, 'central'>

export interface TemplateRules {
  /** How many places of each kind stay (the first ones, by number). A kind that is not named keeps all of its places. */
  keep: Partial<Record<CountedKind, number>>
  /** Departments that do not exist at this size, by code (`36` is „Scenografie și efecte”). Their teams and posts go. */
  drop_departments: string[]
  /** At most this many execution posts under each team lead; null keeps them all. */
  exec_per_team: number | null
}

export interface Template {
  id: string
  name: string
  blurb: string
  rules: TemplateRules
}

/**
 * The templates. The big one is the organigram of the owner as it is. Every other is a reduction of it made by rules: how many places of each kind,
 * which departments only exist at scale, how deep each team is. Nothing is written post by post: the same rules always give the same structure.
 */
const SCALE = ['03', '06', '09', '19', '24', '25', '36', '59', '71', '73', '79', '83', '84']
const SMALL = [...SCALE, '58', '38', '40', '41']
const QUIET = [...SMALL, '04', '55', '62', '66', '67', '68', '69', '70', '75', '76', '82']
const MEETING = ['20', '21', '22', '23', '24', '25', '26', '27', '29', '32', '34', '35', '36', '37', '38', '39', '40', '41', '43', '44', '47', '55', '58', '60', '62', '64', '65', '68', '69', '70', '71', '72', '73', '74', '76', '82', '83', '84', '03', '06', '09', '19']

export const TEMPLATES: readonly Template[] = [
  { id: 'festival-100k', name: 'Festival 100k+', blurb: 'Organigrama de acum, fără nicio reducere: 12 direcții, toate departamentele, șase scene.', rules: { keep: {}, drop_departments: [], exec_per_team: null } },
  { id: 'festival-20k', name: 'Festival mediu 20k', blurb: 'Trei scene, două sectoare, o treime din baruri și standuri; fără departamentele care există doar la scară mare.', rules: { keep: { scena: 3, sector: 2, poarta: 3, bar: 4, stand: 5, bloc_sanitar: 4, magazin: 2, punct_info: 2 }, drop_departments: SCALE, exec_per_team: null } },
  { id: 'concert-arena', name: 'Concert în arenă', blurb: 'O scenă, două sectoare, două porți; fără camping, construcții temporare, apă și iluminat de amplasament.', rules: { keep: { scena: 1, sector: 2, poarta: 2, bar: 3, stand: 3, bloc_sanitar: 3, magazin: 1, punct_info: 1 }, drop_departments: SMALL, exec_per_team: null } },
  { id: 'clasica-amfiteatru', name: 'Seară de muzică clasică în amfiteatru', blurb: 'O scenă, un sector, o poartă; echipe mai mici (doi oameni sub fiecare șef), fără food court, merch și parteneriate comerciale mari.', rules: { keep: { scena: 1, sector: 1, poarta: 1, bar: 1, stand: 0, bloc_sanitar: 2, magazin: 0, punct_info: 1 }, drop_departments: QUIET, exec_per_team: 1 } },
  { id: 'conferinta', name: 'Conferință', blurb: 'O sală principală, o poartă, două puncte de informare; fără partea artistică, baruri, scenografie și camping.', rules: { keep: { scena: 1, sector: 1, poarta: 1, bar: 0, stand: 2, bloc_sanitar: 2, magazin: 0, punct_info: 2 }, drop_departments: MEETING, exec_per_team: 1 } },
]

export const templateById = (id: string): Template | undefined => TEMPLATES.find((t) => t.id === id)

const numberOf = (name: string): number => Number(/(\d+)\s*$/.exec(name)?.[1] ?? 0)

/** The structure of the document as plain maps: the starting point of every template. Built once; the records are never changed in place, only replaced. */
let base: ReturnType<typeof buildOrganisation> | null = null
const organisation = (): ReturnType<typeof buildOrganisation> => (base ??= buildOrganisation())

/** A structure on plain maps, with no slots, no transports and no counters of its own: what a draft is made of in memory. */
export function emptyModel(): StructureStore {
  return { directions: new Map<string, Direction>(), departments: new Map<string, Department>(), subdepartments: new Map<string, SubDepartment>(), posts: new Map<string, Post>(), workPoints: new Map<string, WorkPoint>(), slots: new Map(), transports: new Map(), counters: new Map() }
}

/**
 * The organigram of the document, reduced by the rules of a template. The result is checked by the tests to be a valid structure (one root, no cycles,
 * everyone answering to somebody who is there): posts go in whole groups, never one from the middle of a chain.
 */
export function reduced(t: Template): StructureStore {
  const built = organisation()
  const s = emptyModel()
  for (const x of built.directions) s.directions.set(x.id, x)
  for (const x of built.departments) s.departments.set(x.id, x)
  for (const x of built.subdepartments) s.subdepartments.set(x.id, x)
  for (const x of built.workPoints) s.workPoints.set(x.id, x)
  for (const x of built.posts) s.posts.set(x.id, x)
  const { keep, drop_departments, exec_per_team } = t.rules

  // places: the first N of each kind
  const gonePlaces = new Set<string>()
  for (const [kind, n] of Object.entries(keep) as [CountedKind, number][]) {
    const places = [...s.workPoints.values()].filter((w) => w.kind === kind).sort((a, b) => numberOf(a.name) - numberOf(b.name))
    for (const w of places.slice(n)) gonePlaces.add(w.id)
  }
  // departments that only exist at scale
  const goneDepartments = new Set([...s.departments.values()].filter((d) => drop_departments.includes(d.code)).map((d) => d.id))
  const goneSubs = new Set([...s.subdepartments.values()].filter((x) => goneDepartments.has(x.department_id)).map((x) => x.id))
  const gonePosts = new Set<string>()
  for (const p of s.posts.values()) if ((p.department_id !== null && goneDepartments.has(p.department_id)) || gonePlaces.has(p.work_point_id)) gonePosts.add(p.id)
  // depth of the teams: the first N execution posts under each lead stay, with whatever is under them
  if (exec_per_team !== null) {
    for (const lead of s.posts.values()) {
      if (lead.level !== 'sef_echipa' || gonePosts.has(lead.id)) continue
      const kids = [...s.posts.values()].filter((p) => p.boss_id === lead.id && p.level === 'executie').sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))
      for (const k of kids.slice(exec_per_team)) {
        gonePosts.add(k.id)
        for (const d of subtreeOf(s.posts, k.id)) gonePosts.add(d.id)
      }
    }
  }
  // whatever answered to a post that goes, goes with it
  let more = true
  while (more) {
    more = false
    for (const p of s.posts.values()) {
      if (gonePosts.has(p.id) || p.boss_id === null || !gonePosts.has(p.boss_id)) continue
      gonePosts.add(p.id)
      more = true
    }
  }
  for (const id of gonePosts) s.posts.delete(id)
  for (const id of gonePlaces) s.workPoints.delete(id)
  for (const id of goneDepartments) s.departments.delete(id)
  for (const id of goneSubs) s.subdepartments.delete(id)
  // a team that had copies per place counts the copies it still has; one with none is gone
  const leads = new Map<string, number>()
  const people = new Set<string>()
  for (const p of s.posts.values()) {
    if (p.subdepartment_id) people.add(p.subdepartment_id)
    if (p.level === 'sef_echipa' && p.subdepartment_id) leads.set(p.subdepartment_id, (leads.get(p.subdepartment_id) ?? 0) + 1)
  }
  for (const sub of [...s.subdepartments.values()]) {
    if (sub.deployment !== 'Central' && !people.has(sub.id)) s.subdepartments.delete(sub.id)
    else if (sub.deployment !== 'Central') s.subdepartments.set(sub.id, { ...sub, units: Math.max(1, leads.get(sub.id) ?? 1) })
  }
  // a direction with no department left goes, with its director (the general direction's own department always stays)
  for (const d of [...s.directions.values()]) {
    if ([...s.departments.values()].some((x) => x.direction_id === d.id)) continue
    s.directions.delete(d.id)
    for (const p of [...s.posts.values()]) if (p.direction_id === d.id) s.posts.delete(p.id)
  }
  return s
}

/** Counts of a structure, for a card or a comparison. */
export function sizeOf(s: StructureStore): { directions: number; departments: number; subdepartments: number; posts: number; workPoints: number } {
  return { directions: s.directions.size, departments: s.departments.size, subdepartments: s.subdepartments.size, posts: s.posts.size, workPoints: s.workPoints.size }
}
