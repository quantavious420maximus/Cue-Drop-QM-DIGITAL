import raw from '../../../seed/organigrama-100k.json'
import type { Store } from '../store'
import { CENTRAL_ID, LAYOUT, workPointId } from './layout'
import { linkProgramme } from './link'
import { DEFAULT_LAYOUT, LAYOUT_SEED_KEY, placeAll, upgradeLayout } from './layouts'
import { employerOf, hasSubstitute, holderOf, shiftOf, substituteOf } from './synthetic'
import type { Department, Direction, Level, LiveProcedure, Post, SubDepartment, WorkPoint } from './types'

/** The seed counter. A store saved with another number (or none) gets the structure again, and loses the old one. */
export const SEED_VERSION = 1
export const SEED_VERSION_KEY = 'structura_seed_version'

/**
 * The employers of the posts as a second, smaller upgrade: a store older than this one has its posts' „Angajator” worked out again (more contractor
 * firms of the accounts have people now) without losing the structure or anything done on it. Post ids, holders, shifts and counts do not change.
 */
export const EMPLOYERS_VERSION = 2
export const EMPLOYERS_KEY = 'structura_employers_version'

type Row = Record<string, string | null>
interface RawOrganisation {
  directii: Row[]
  departamente: Row[]
  subdepartamente: Row[]
  posturi: Row[]
  decizii_live: Row[]
}
const data = raw as unknown as RawOrganisation

const LEVEL: Record<string, Level> = {
  'Direcție generală': 'directie_generala',
  'Director direcție': 'director_directie',
  'Șef departament': 'sef_departament',
  'Șef de echipă': 'sef_echipa',
  'Execuție': 'executie',
}

const text = (row: Row, key: string): string => {
  const v = row[key]
  if (typeof v !== 'string') throw new Error(`Organigramă: lipsește „${key}”.`)
  return v
}

/** `13 · Finanțe și controlling` as its two parts. */
function splitDepartment(label: string): { code: string; name: string } {
  const [code, ...rest] = label.split(' · ')
  if (!/^\d{2}$/.test(code) || rest.length === 0) throw new Error(`Organigramă: departamentul „${label}” nu are forma „NN · nume”.`)
  return { code, name: rest.join(' · ') }
}

const departmentId = (code: string): string => `dep-${code}`

/** The eight live procedures of the document, as data. Cheap: eight rows. */
export function readProcedures(): LiveProcedure[] {
  return data.decizii_live.map((r, i) => ({
    id: `proc-${i + 1}`,
    situation: text(r, 'Situație'),
    notices: text(r, 'Cine observă'),
    first_responder: text(r, 'Primul responsabil'),
    coordinates_with: text(r, 'Cu cine coordonează'),
    decides: text(r, 'Cine decide în simulare'),
    records: text(r, 'Ce se consemnează'),
  }))
}

interface Built {
  directions: Direction[]
  departments: Department[]
  subdepartments: SubDepartment[]
  workPoints: WorkPoint[]
  posts: Post[]
  procedures: LiveProcedure[]
}

/** The whole structure from the document, with the invented columns filled in. Pure: the same data comes out every time. */
export function buildOrganisation(): Built {
  const directions: Direction[] = data.directii.map((r) => {
    const nr = Number(text(r, 'Nr.'))
    return { id: `dir-${nr}`, nr, name: text(r, 'Direcție'), head_title: text(r, 'Conducător'), mandate: text(r, 'Mandat') }
  })
  const directionByName = new Map(directions.map((d) => [d.name, d.id]))

  const departments: Department[] = []
  const departmentByLabel = new Map<string, Department>()
  const letterOf = new Map<string, string>()
  for (const r of data.departamente) {
    const label = text(r, 'Departament')
    const { code, name } = splitDepartment(label)
    const direction = directionByName.get(text(r, 'Direcție'))
    if (!direction) throw new Error(`Organigramă: direcția „${text(r, 'Direcție')}” lipsește.`)
    const department: Department = { id: departmentId(code), direction_id: direction, code, name, head_title: text(r, 'Șef departament'), reports_to: text(r, 'Raportează către'), enabled: true }
    departments.push(department)
    departmentByLabel.set(label, department)
    letterOf.set(`${label}|${text(r, 'Subdepartament A')}`, 'a')
    letterOf.set(`${label}|${text(r, 'Subdepartament B')}`, 'b')
  }

  const subByKey = new Map<string, string>()
  const subdepartments: SubDepartment[] = data.subdepartamente.map((r) => {
    const label = text(r, 'Departament')
    const department = departmentByLabel.get(label)
    const letter = letterOf.get(`${label}|${text(r, 'Subdepartament')}`)
    if (!department || !letter) throw new Error(`Organigramă: subdepartamentul „${text(r, 'Subdepartament')}” nu are departament.`)
    const id = `sub-${Number(department.code)}${letter}`
    subByKey.set(`${label}|${text(r, 'Subdepartament')}`, id)
    return {
      id,
      department_id: department.id,
      name: text(r, 'Subdepartament'),
      lead_title: text(r, 'Conducător echipă'),
      post_a: text(r, 'Post A'),
      post_b: text(r, 'Post B'),
      deployment: text(r, 'Repartizare'),
      units: Number(text(r, 'Unități simulate')),
      escalates_when: text(r, 'Când escaladează'),
      escalation_target: text(r, 'Destinație funcțională'),
    }
  })

  // the work points, in the order the document first names them, each on our own layout
  const names = [...new Set(data.posturi.map((p) => text(p, 'Punct de lucru')))]
  const workPoints: WorkPoint[] = names.map((name) => {
    const at = LAYOUT.get(name)
    if (!at) throw new Error(`Organigramă: punctul de lucru „${name}” nu are loc în dispunerea terenului.`)
    return { id: workPointId(name), kind: at.kind, name, display_name: name, x: at.x, z: at.z }
  })
  const placedPoints = placeAll(workPoints, DEFAULT_LAYOUT)

  const seen = new Map<string, number>()
  const posts: Post[] = data.posturi.map((r, index) => {
    const label = text(r, 'Departament')
    const department = departmentByLabel.get(label) ?? null
    const direction = directionByName.get(text(r, 'Direcție'))
    const level = LEVEL[text(r, 'Nivel')]
    if ((!department && level !== 'director_directie') || !direction || !level) throw new Error(`Organigramă: postul ${text(r, 'ID post')} nu se leagă de structură.`)
    const pointName = text(r, 'Punct de lucru')
    const atCentral = pointName === 'Central'
    const inPoint = seen.get(pointName) ?? 0
    seen.set(pointName, inPoint + 1)
    const boss = text(r, 'ID șef direct')
    return {
      id: text(r, 'ID post'),
      title: text(r, 'Titlu post'),
      boss_id: boss === '—' ? null : boss,
      reports_to: text(r, 'Raportează către'),
      direction_id: direction,
      department_id: department?.id ?? null,
      subdepartment_id: subByKey.get(`${label}|${text(r, 'Subdepartament')}`) ?? null,
      level,
      work_point_id: workPointId(pointName),
      responsibility: text(r, 'Responsabilitate'),
      reports_when: text(r, 'Când raportează'),
      escalate_situation: text(r, 'Situație de escaladat'),
      escalate_to: text(r, 'Cui escaladează'),
      holder: holderOf(index),
      substitute: hasSubstitute(level) ? substituteOf(index) : null,
      employer: employerOf(department?.code ?? '', !atCentral, text(r, 'Titlu post'), workPointId(pointName)),
      shift: shiftOf(atCentral, inPoint),
      synthetic: true,
    }
  })

  const procedures = readProcedures()

  return { directions, departments, subdepartments, workPoints: placedPoints, posts, procedures }
}

const STRUCTURE = ['directions', 'departments', 'subdepartments', 'posts', 'workPoints', 'procedures'] as const

/** Empties the structure, not the decisions taken: those are the record of what people did. */
function clearStructure(store: Store): void {
  for (const name of STRUCTURE) {
    const collection = store[name] as { entries(): IterableIterator<[string, unknown]>; delete(key: string): boolean }
    for (const [key] of [...collection.entries()]) collection.delete(key)
  }
}

/**
 * The structure of an event as data: 12 directions, 84 departments, 168 sub-departments, 959 posts, 48 work points and the
 * 8 live procedures, with invented holders, employers and shifts (all `synthetic`). Then the programme is tied to the work points.
 * Versioned: a store saved with another `structura_seed_version` (or none, like every store before this structure) loses the old
 * structure and gets this one; a store that is current is left exactly as it is, so what an organiser changed stays.
 */
export function seedStructura(store: Store, now: Date = new Date()): void {
  const fresh = store.counters.get(SEED_VERSION_KEY) !== SEED_VERSION
  if (fresh) {
    clearStructure(store)
    const built = buildOrganisation()
    for (const d of built.directions) store.directions.set(d.id, d)
    for (const d of built.departments) store.departments.set(d.id, d)
    for (const s of built.subdepartments) store.subdepartments.set(s.id, s)
    for (const w of built.workPoints) store.workPoints.set(w.id, w)
    for (const p of built.posts) store.posts.set(p.id, p)
    for (const p of built.procedures) store.procedures.set(p.id, p)
    store.counters.set(SEED_VERSION_KEY, SEED_VERSION)
    // a structure just built is on the default layout already: only its version has to be written
    store.counters.set(LAYOUT_SEED_KEY, 0)
    store.counters.set(EMPLOYERS_KEY, EMPLOYERS_VERSION)
  }
  if ((store.counters.get(EMPLOYERS_KEY) ?? 1) < EMPLOYERS_VERSION) {
    upgradeEmployers(store)
    store.counters.set(EMPLOYERS_KEY, EMPLOYERS_VERSION)
  }
  upgradeLayout(store, now, fresh)
  linkProgramme(store)
}

/** Sets every post's employer from the rules of `employerOf`, writing only the posts that change. Idempotent. */
export function upgradeEmployers(store: Store): number {
  let changed = 0
  for (const post of [...store.posts.values()]) {
    if (!post.synthetic) continue
    const code = post.department_id ? (store.departments.get(post.department_id)?.code ?? '') : ''
    const employer = employerOf(code, post.work_point_id !== CENTRAL_ID, post.title, post.work_point_id)
    if (employer === post.employer) continue
    store.posts.set(post.id, { ...post, employer })
    changed++
  }
  return changed
}

export const GENERAL_DIRECTOR_ID = 'DG'
export { CENTRAL_ID }
