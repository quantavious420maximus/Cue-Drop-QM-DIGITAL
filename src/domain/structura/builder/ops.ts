import type { Store } from '../../store'
import type { Result } from '../../types'
import { CENTRAL_ID, workPointId } from '../layout'
import { employerOf, hasSubstitute, holderOf, shiftOf, substituteOf } from '../synthetic'
import type { Department, Post, SubDepartment, WorkPoint } from '../types'
import { LEVELS } from '../types'
import { blockersOf, type DeletionSet } from './refs'
import { CENTRAL, headOf, levelIndex, MAX_NAME, mayReportTo, subtreeOf, type Editor, type NodeRef, type Op, type StructureStore } from './model'
import { applyPatch, record, type Patch } from './patch'
import { errorsOf, issueKey, validate } from './validate'

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

export interface OpContext {
  now: Date
  /** The live store, when there is one: only then are the references of a deletion checked (a draft has none). */
  refs?: Store
}

export interface Performed {
  /** What happened, in a sentence, for the journal and the screen. Empty patch: nothing changed. */
  label: string
  patch: Patch
}

function cleanName(v: unknown): string | null {
  if (typeof v !== 'string') return null
  const t = v.trim().replace(/\s+/g, ' ')
  return t === '' || t.length > MAX_NAME ? null : t
}
const BAD_NAME = `Scrie un nume de cel mult ${MAX_NAME} de caractere.`

const nextSeq = (s: StructureStore, key: string): number => {
  const n = (s.counters.get(key) ?? 0) + 1
  s.counters.set(key, n)
  return n
}

// ---- rights -----------------------------------------------------------------------------------------------------

/** The department a node sits in, for the rights of a department head. Null for what belongs to no department (a direction, a place). */
function departmentOf(s: StructureStore, n: NodeRef): string | null {
  switch (n.kind) {
    case 'department':
      return s.departments.has(n.id) ? n.id : null
    case 'subdepartment':
      return s.subdepartments.get(n.id)?.department_id ?? null
    case 'post':
      return s.posts.get(n.id)?.department_id ?? null
    default:
      return null
  }
}

const REFUSED = 'Nu ai voie să schimbi asta: șeful unui departament editează doar sub departamentul lui, iar organizatorul și proprietarul tot.'

/** May this editor change this node? The owner and the organiser: everything. A department head: the sub-departments and the posts under his department, never the department itself and never the posts of his own level or above. */
export function mayEdit(s: StructureStore, ed: Editor, n: NodeRef): boolean {
  if (ed.scope === 'all') return true
  if (n.kind !== 'subdepartment' && n.kind !== 'post') return false
  if (departmentOf(s, n) !== ed.scope.department_id) return false
  if (n.kind === 'post') {
    const p = s.posts.get(n.id)
    return !!p && levelIndex(p.level) > levelIndex('sef_departament')
  }
  return true
}

/** May this editor put something under `parent` (a place to add to or to move into)? */
function mayEnter(s: StructureStore, ed: Editor, parent: NodeRef): boolean {
  if (ed.scope === 'all') return true
  return (parent.kind === 'subdepartment' || parent.kind === 'post' || parent.kind === 'department') && departmentOf(s, parent) === ed.scope.department_id
}

// ---- small helpers on the structure ------------------------------------------------------------------------------


function director(s: StructureStore, directionId: string): Post | null {
  for (const p of s.posts.values()) if (p.direction_id === directionId && p.level === 'director_directie') return p
  for (const p of s.posts.values()) if (p.level === 'directie_generala') return p
  return null
}

function setBoss(p: Post, boss: Post): Post {
  return { ...p, boss_id: boss.id, reports_to: boss.title }
}

/** Puts `posts` (a post and everything under it) in a department, team and direction. */
function resettle(s: StructureStore, posts: Post[], where: { department_id: string | null; subdepartment_id: string | null; direction_id: string }): void {
  for (const p of posts) s.posts.set(p.id, { ...p, ...where })
}

const newPostId = (s: StructureStore): string => {
  let id: string
  do id = `n-${nextSeq(s, 'structura_post_seq')}`
  while (s.posts.has(id))
  return id
}

const NOTE = 'Adăugat în constructor: responsabilitatea se completează.'

function makePost(s: StructureStore, base: Pick<Post, 'id' | 'title' | 'level' | 'department_id' | 'subdepartment_id' | 'direction_id' | 'work_point_id'>, boss: Post): Post {
  const index = s.posts.size
  const atCentral = base.work_point_id === CENTRAL_ID
  let inPoint = 0
  for (const p of s.posts.values()) if (p.work_point_id === base.work_point_id) inPoint++
  const code = base.department_id ? (s.departments.get(base.department_id)?.code ?? '') : ''
  return {
    ...base,
    boss_id: boss.id,
    reports_to: boss.title,
    responsibility: NOTE,
    reports_when: '',
    escalate_situation: '',
    escalate_to: boss.title,
    holder: holderOf(index),
    substitute: hasSubstitute(base.level) ? substituteOf(index) : null,
    employer: employerOf(code, !atCentral, base.title, base.work_point_id),
    shift: shiftOf(atCentral, inPoint),
    synthetic: true,
  }
}

// ---- the edits --------------------------------------------------------------------------------------------------

function rename(s: StructureStore, ed: Editor, node: NodeRef, rawName: string): Result<string> {
  const name = cleanName(rawName)
  if (name === null) return fail('BAD_NAME', BAD_NAME)
  if (!mayEdit(s, ed, node)) return fail('REFUSED', REFUSED)
  switch (node.kind) {
    case 'direction': {
      const d = s.directions.get(node.id)
      if (!d) return fail('NOT_FOUND', `Direcția ${node.id} nu există.`)
      s.directions.set(d.id, { ...d, name })
      return { ok: true, value: `Direcția „${d.name}” se numește acum „${name}”.` }
    }
    case 'department': {
      const d = s.departments.get(node.id)
      if (!d) return fail('NOT_FOUND', `Departamentul ${node.id} nu există.`)
      s.departments.set(d.id, { ...d, name })
      return { ok: true, value: `Departamentul „${d.name}” se numește acum „${name}”.` }
    }
    case 'subdepartment': {
      const d = s.subdepartments.get(node.id)
      if (!d) return fail('NOT_FOUND', `Subdepartamentul ${node.id} nu există.`)
      s.subdepartments.set(d.id, { ...d, name })
      return { ok: true, value: `Subdepartamentul „${d.name}” se numește acum „${name}”.` }
    }
    case 'post': {
      const p = s.posts.get(node.id)
      if (!p) return fail('NOT_FOUND', `Postul ${node.id} nu există.`)
      s.posts.set(p.id, { ...p, title: name })
      // what the subordinates say they report to follows the title
      for (const c of [...s.posts.values()]) if (c.boss_id === p.id && c.reports_to === p.title) s.posts.set(c.id, { ...c, reports_to: name })
      return { ok: true, value: `Postul „${p.title}” (${p.id}) se numește acum „${name}”.` }
    }
    case 'workpoint': {
      const w = s.workPoints.get(node.id)
      if (!w) return fail('NOT_FOUND', `Punctul de lucru ${node.id} nu există.`)
      s.workPoints.set(w.id, { ...w, display_name: name })
      for (const slot of [...s.slots.values()]) if (slot.work_point_id === w.id) s.slots.set(slot.id, { ...slot, stage: name })
      for (const t of [...s.transports.values()]) if (t.from === w.display_name) s.transports.set(t.id, { ...t, from: name })
      return { ok: true, value: `Locul „${w.display_name}” se numește acum „${name}”.` }
    }
  }
}

function addDepartment(s: StructureStore, ed: Editor, parent: NodeRef, rawName: string): Result<string> {
  const name = cleanName(rawName)
  if (name === null) return fail('BAD_NAME', BAD_NAME)
  if (ed.scope !== 'all') return fail('REFUSED', REFUSED)
  const direction = parent.kind === 'direction' ? s.directions.get(parent.id) : undefined
  if (!direction) return fail('BAD_PARENT', 'Un departament se adaugă sub o direcție.')
  let code = 0
  for (const d of s.departments.values()) code = Math.max(code, Number(d.code) || 0)
  code += 1
  if (code > 99) return fail('NO_CODE', 'Nu mai există coduri de departament libere (01 până la 99).')
  const boss = director(s, direction.id)
  if (!boss) return fail('NO_DIRECTOR', 'Direcția nu are director și structura nu are director general: nu am cui să raportez șeful departamentului.')
  const cc = String(code).padStart(2, '0')
  const dep: Department = { id: `dep-${cc}`, direction_id: direction.id, code: cc, name, head_title: `Șef ${name}`, reports_to: boss.title, enabled: true }
  if (s.departments.has(dep.id)) return fail('ID_TAKEN', `Departamentul ${dep.id} există deja.`)
  s.departments.set(dep.id, dep)
  const head = makePost(s, { id: `F${code}`, title: dep.head_title, level: 'sef_departament', department_id: dep.id, subdepartment_id: null, direction_id: direction.id, work_point_id: CENTRAL_ID }, boss)
  if (s.posts.has(head.id)) return fail('ID_TAKEN', `Postul ${head.id} există deja.`)
  s.posts.set(head.id, head)
  return { ok: true, value: `Departament nou „${name}” (${cc}) sub „${direction.name}”, cu șeful lui.` }
}

function addSubdepartment(s: StructureStore, ed: Editor, parent: NodeRef, rawName: string): Result<string> {
  const name = cleanName(rawName)
  if (name === null) return fail('BAD_NAME', BAD_NAME)
  const dep = parent.kind === 'department' ? s.departments.get(parent.id) : undefined
  if (!dep) return fail('BAD_PARENT', 'Un subdepartament se adaugă sub un departament.')
  if (!mayEnter(s, ed, parent)) return fail('REFUSED', REFUSED)
  const head = headOf(s.posts, dep.id)
  if (!head) return fail('NO_HEAD', `Departamentul „${dep.name}” nu are șef: adaugă întâi un șef, apoi o echipă.`)
  const n = Number(dep.code)
  const letters = 'abcdefghijklmnopqrstuvwxyz'
  const id = [...letters].map((l) => `sub-${n}${l}`).find((x) => !s.subdepartments.has(x))
  if (!id) return fail('NO_ID', 'Departamentul are deja prea multe subdepartamente.')
  const letter = id.slice(`sub-${n}`.length)
  const lead: Post = makePost(s, { id: `${n}${letter}.1`, title: 'Șef de echipă', level: 'sef_echipa', department_id: dep.id, subdepartment_id: id, direction_id: dep.direction_id, work_point_id: CENTRAL_ID }, head)
  if (s.posts.has(lead.id)) return fail('ID_TAKEN', `Postul ${lead.id} există deja.`)
  const sub: SubDepartment = { id, department_id: dep.id, name, lead_title: lead.title, post_a: '', post_b: '', deployment: 'Central', units: 1, escalates_when: '', escalation_target: '' }
  s.subdepartments.set(id, sub)
  s.posts.set(lead.id, lead)
  return { ok: true, value: `Subdepartament nou „${name}” în „${dep.name}”, cu un șef de echipă.` }
}

function addPostUnder(s: StructureStore, ed: Editor, parent: NodeRef, rawName: string): Result<string> {
  const title = cleanName(rawName)
  if (title === null) return fail('BAD_NAME', BAD_NAME)
  if (!mayEnter(s, ed, parent)) return fail('REFUSED', REFUSED)
  if (parent.kind === 'subdepartment') {
    const sub = s.subdepartments.get(parent.id)
    const dep = sub ? s.departments.get(sub.department_id) : undefined
    if (!sub || !dep) return fail('BAD_PARENT', 'Subdepartamentul nu există.')
    const head = headOf(s.posts, dep.id)
    if (!head) return fail('NO_HEAD', `Departamentul „${dep.name}” nu are șef.`)
    const sibling = [...s.posts.values()].find((p) => p.subdepartment_id === sub.id && p.level === 'sef_echipa')
    const post = makePost(s, { id: newPostId(s), title, level: 'sef_echipa', department_id: dep.id, subdepartment_id: sub.id, direction_id: dep.direction_id, work_point_id: sibling?.work_point_id ?? CENTRAL_ID }, head)
    s.posts.set(post.id, post)
    return { ok: true, value: `Post nou „${title}” (${post.id}), șef de echipă în „${sub.name}”.` }
  }
  const boss = parent.kind === 'post' ? s.posts.get(parent.id) : undefined
  if (!boss) return fail('BAD_PARENT', 'Un post se adaugă sub un subdepartament sau sub un alt post.')
  const level = LEVELS[levelIndex(boss.level) + 1]
  if (!level || levelIndex(boss.level) < levelIndex('sef_echipa')) return fail('BAD_PARENT', 'Sub un șef de departament sau mai sus se adaugă o echipă (un subdepartament), nu un post.')
  if (boss.subdepartment_id === null) return fail('BAD_PARENT', 'Postul acesta nu e într-o echipă.')
  const post = makePost(s, { id: newPostId(s), title, level, department_id: boss.department_id, subdepartment_id: boss.subdepartment_id, direction_id: boss.direction_id, work_point_id: boss.work_point_id }, boss)
  s.posts.set(post.id, post)
  return { ok: true, value: `Post nou „${title}” (${post.id}) sub „${boss.title}”.` }
}

/** The free spot for a new place: the first one on a coarse grid that is at least 10 units from every other. */
function freeSpot(s: StructureStore): { x: number; z: number } {
  const taken = [...s.workPoints.values()]
  for (let z = 20; z <= 90; z += 5) {
    for (let x = 10; x <= 90; x += 5) {
      if (taken.every((w) => Math.hypot(w.x - x, w.z - z) >= 10)) return { x, z }
    }
  }
  return { x: 50, z: 50 }
}

const SCENE_NUMBER = /(\d+)\s*$/

function addScene(s: StructureStore, ed: Editor, wanted: string | undefined): Result<string> {
  if (ed.scope !== 'all') return fail('REFUSED', REFUSED)
  const scenes = [...s.workPoints.values()].filter((w) => w.kind === 'scena')
  let n = 0
  for (const w of scenes) n = Math.max(n, Number(SCENE_NUMBER.exec(w.name)?.[1] ?? 0))
  const name = wanted === undefined || wanted.trim() === '' ? `Scenă ${n + 1}` : cleanName(wanted)
  if (name === null) return fail('BAD_NAME', BAD_NAME)
  const id = workPointId(name)
  if (id === '' || s.workPoints.has(id)) return fail('ID_TAKEN', `Există deja un loc cu numele „${name}”.`)
  // the model: the stage with the most posts; its team of each technical sub-department is copied
  const count = new Map<string, number>()
  for (const p of s.posts.values()) count.set(p.work_point_id, (count.get(p.work_point_id) ?? 0) + 1)
  const model = [...scenes].sort((a, b) => (count.get(b.id) ?? 0) - (count.get(a.id) ?? 0) || a.id.localeCompare(b.id))[0]
  if (!model || !count.get(model.id)) return fail('NO_MODEL', 'Nicio scenă nu are echipă tehnică de copiat.')
  const instance = Number(SCENE_NUMBER.exec(name)?.[1] ?? n + 1)
  const modelPosts = [...s.posts.values()].filter((p) => p.work_point_id === model.id)
  const leads = modelPosts.filter((p) => p.level === 'sef_echipa')
  // a lead's id is `<team>.<instance>`: the copy gets the same team and the new instance number
  const rename = new Map<string, string>()
  for (const lead of leads) {
    const m = /^(.+)\.(\d+)$/.exec(lead.id)
    const newId = m ? `${m[1]}.${instance}` : `${lead.id}.${instance}`
    if (s.posts.has(newId)) return fail('ID_TAKEN', `Postul ${newId} există deja: alege alt număr pentru scenă.`)
    rename.set(lead.id, newId)
  }
  for (const p of modelPosts) {
    if (p.level === 'sef_echipa') continue
    const lead = leads.find((l) => p.id.startsWith(`${l.id}.`))
    if (!lead) return fail('NO_MODEL', `Postul ${p.id} nu se leagă de un șef de echipă al scenei model.`)
    const newId = `${rename.get(lead.id)}${p.id.slice(lead.id.length)}`
    if (s.posts.has(newId)) return fail('ID_TAKEN', `Postul ${newId} există deja.`)
    rename.set(p.id, newId)
  }
  const spot = freeSpot(s)
  const wp: WorkPoint = { id, kind: 'scena', name, display_name: name, x: spot.x, z: spot.z, facing: 'n', size: 'medie' }
  s.workPoints.set(id, wp)
  const base = s.posts.size
  let i = 0
  const touched = new Set<string>()
  for (const p of [...leads, ...modelPosts.filter((x) => x.level !== 'sef_echipa')]) {
    const newId = rename.get(p.id)!
    const code = p.department_id ? (s.departments.get(p.department_id)?.code ?? '') : ''
    s.posts.set(newId, {
      ...p,
      id: newId,
      boss_id: p.boss_id !== null && rename.has(p.boss_id) ? rename.get(p.boss_id)! : p.boss_id,
      work_point_id: id,
      holder: holderOf(base + i),
      substitute: hasSubstitute(p.level) ? substituteOf(base + i) : null,
      employer: employerOf(code, true, p.title, id),
      shift: shiftOf(false, i),
    })
    if (p.level === 'sef_echipa' && p.subdepartment_id) touched.add(p.subdepartment_id)
    i++
  }
  for (const subId of touched) {
    const sub = s.subdepartments.get(subId)
    if (sub) s.subdepartments.set(subId, { ...sub, units: sub.units + 1 })
  }
  return { ok: true, value: `Scenă nouă „${name}”, cu echipa tehnică din „${model.display_name}”: ${i} posturi în ${touched.size} echipe.` }
}

// ---- move -------------------------------------------------------------------------------------------------------

/** The lead of a team that has the fewest people under it: where a new execution post goes when only the team is named. */
function leastLoadedLead(s: StructureStore, subId: string): Post | null {
  const load = new Map<string, number>()
  for (const p of s.posts.values()) if (p.boss_id) load.set(p.boss_id, (load.get(p.boss_id) ?? 0) + 1)
  const leads = [...s.posts.values()].filter((p) => p.subdepartment_id === subId && p.level === 'sef_echipa').sort((a, b) => (load.get(a.id) ?? 0) - (load.get(b.id) ?? 0) || a.id.localeCompare(b.id, 'en', { numeric: true }))
  return leads[0] ?? null
}

function movePost(s: StructureStore, ed: Editor, node: NodeRef, to: NodeRef): Result<string> {
  const p = s.posts.get(node.id)
  if (!p) return fail('NOT_FOUND', `Postul ${node.id} nu există.`)
  if (!mayEdit(s, ed, node) || !mayEnter(s, ed, to)) return fail('REFUSED', REFUSED)
  if (levelIndex(p.level) < levelIndex('sef_echipa')) return fail('CANNOT_MOVE', 'Șefii de departament, directorii și directorul general nu se mută: se schimbă prin structura de deasupra lor.')
  let boss: Post | undefined
  let where: { department_id: string | null; subdepartment_id: string | null; direction_id: string }
  if (to.kind === 'subdepartment') {
    const sub = s.subdepartments.get(to.id)
    const dep = sub ? s.departments.get(sub.department_id) : undefined
    if (!sub || !dep) return fail('NOT_FOUND', `Subdepartamentul ${to.id} nu există.`)
    if (p.level === 'sef_echipa') {
      boss = headOf(s.posts, dep.id) ?? undefined
      if (!boss) return fail('NO_HEAD', `Departamentul „${dep.name}” nu are șef căruia să-i raporteze echipa.`)
    } else {
      boss = leastLoadedLead(s, sub.id) ?? undefined
      if (!boss) return fail('NO_LEAD', `Subdepartamentul „${sub.name}” nu are șef de echipă: adaugă unul, apoi mută postul.`)
    }
    where = { department_id: dep.id, subdepartment_id: sub.id, direction_id: dep.direction_id }
  } else if (to.kind === 'post') {
    boss = s.posts.get(to.id)
    if (!boss) return fail('NOT_FOUND', `Postul ${to.id} nu există.`)
    if (boss.id === p.id || subtreeOf(s.posts, p.id).some((x) => x.id === boss!.id)) return fail('CYCLE', 'Un post nu poate răspunde unui post de sub el: ar ieși un cerc.')
    if (!mayReportTo(p, boss)) return fail('LEVEL', `„${boss.title}” nu e de nivel mai înalt decât „${p.title}”.`)
    if (boss.level === 'sef_departament' || levelIndex(boss.level) < levelIndex('sef_departament')) {
      if (p.level !== 'sef_echipa' || p.subdepartment_id === null || s.subdepartments.get(p.subdepartment_id)?.department_id !== boss.department_id) return fail('LEVEL', 'Sub un șef de departament stau șefii de echipă ai departamentului lui: mută echipa într-un subdepartament.')
      where = { department_id: boss.department_id, subdepartment_id: p.subdepartment_id, direction_id: boss.direction_id }
    } else {
      if (boss.subdepartment_id === null) return fail('LEVEL', 'Postul acesta nu e într-o echipă.')
      where = { department_id: boss.department_id, subdepartment_id: boss.subdepartment_id, direction_id: boss.direction_id }
    }
  } else return fail('BAD_TARGET', 'Un post se mută într-un subdepartament sau sub alt post.')
  if (boss.id === p.boss_id && where.subdepartment_id === p.subdepartment_id) return { ok: true, value: '' }
  // the post and everything under it settle in the new team, department and direction
  resettle(s, [p, ...subtreeOf(s.posts, p.id)], where)
  const moved = s.posts.get(p.id)!
  s.posts.set(p.id, setBoss(moved, boss))
  return { ok: true, value: `Postul „${p.title}” (${p.id}), cu titularul lui ${p.holder}, răspunde acum lui „${boss.title}” (${boss.id}).` }
}

function moveSubdepartment(s: StructureStore, ed: Editor, node: NodeRef, to: NodeRef): Result<string> {
  const sub = s.subdepartments.get(node.id)
  if (!sub) return fail('NOT_FOUND', `Subdepartamentul ${node.id} nu există.`)
  if (!mayEdit(s, ed, node) || !mayEnter(s, ed, to)) return fail('REFUSED', REFUSED)
  const dep = to.kind === 'department' ? s.departments.get(to.id) : undefined
  if (!dep) return fail('BAD_TARGET', 'Un subdepartament se mută într-un departament.')
  if (dep.id === sub.department_id) return { ok: true, value: '' }
  const head = headOf(s.posts, dep.id)
  if (!head) return fail('NO_HEAD', `Departamentul „${dep.name}” nu are șef căruia să-i raporteze echipele.`)
  const inTeam = [...s.posts.values()].filter((p) => p.subdepartment_id === sub.id)
  const ids = new Set(inTeam.map((p) => p.id))
  s.subdepartments.set(sub.id, { ...sub, department_id: dep.id })
  for (const p of inTeam) {
    const settled: Post = { ...p, department_id: dep.id, direction_id: dep.direction_id }
    // the leads of the team answered to the old head; they answer to the new one. Everyone else keeps their lead.
    s.posts.set(p.id, p.boss_id === null || ids.has(p.boss_id) ? settled : setBoss(settled, head))
  }
  return { ok: true, value: `Subdepartamentul „${sub.name}” (${inTeam.length} posturi) e acum în „${dep.name}”.` }
}

function moveDepartment(s: StructureStore, ed: Editor, node: NodeRef, to: NodeRef): Result<string> {
  const dep = s.departments.get(node.id)
  if (!dep) return fail('NOT_FOUND', `Departamentul ${node.id} nu există.`)
  if (ed.scope !== 'all') return fail('REFUSED', REFUSED)
  const direction = to.kind === 'direction' ? s.directions.get(to.id) : undefined
  if (!direction) return fail('BAD_TARGET', 'Un departament se mută sub o direcție.')
  if (direction.id === dep.direction_id) return { ok: true, value: '' }
  const boss = director(s, direction.id)
  if (!boss) return fail('NO_DIRECTOR', `Direcția „${direction.name}” nu are director.`)
  s.departments.set(dep.id, { ...dep, direction_id: direction.id, reports_to: boss.title })
  const inside = [...s.posts.values()].filter((p) => p.department_id === dep.id)
  for (const p of inside) {
    const settled: Post = { ...p, direction_id: direction.id }
    s.posts.set(p.id, p.level === 'sef_departament' ? setBoss(settled, boss) : settled)
  }
  return { ok: true, value: `Departamentul „${dep.name}” (${inside.length} posturi) e acum în direcția „${direction.name}”.` }
}

// ---- delete -----------------------------------------------------------------------------------------------------

export function deletionSet(s: StructureStore, node: NodeRef): Result<DeletionSet> {
  const empty: DeletionSet = { posts: [], subdepartments: [], departments: [], directions: [], workPoints: [] }
  const posts = (pred: (p: Post) => boolean): Post[] => [...s.posts.values()].filter(pred)
  switch (node.kind) {
    case 'post': {
      const p = s.posts.get(node.id)
      if (!p) return fail('NOT_FOUND', `Postul ${node.id} nu există.`)
      const under = subtreeOf(s.posts, p.id)
      if (under.length > 0) return fail('HAS_CHILDREN', `„${p.title}” (${p.id}) are ${under.length} ${under.length === 1 ? 'subordonat' : 'subordonați'}: mută-i sau șterge-i întâi.`)
      return { ok: true, value: { ...empty, posts: [p] } }
    }
    case 'subdepartment': {
      const sub = s.subdepartments.get(node.id)
      if (!sub) return fail('NOT_FOUND', `Subdepartamentul ${node.id} nu există.`)
      return { ok: true, value: { ...empty, subdepartments: [sub], posts: posts((p) => p.subdepartment_id === sub.id) } }
    }
    case 'department': {
      const dep = s.departments.get(node.id)
      if (!dep) return fail('NOT_FOUND', `Departamentul ${node.id} nu există.`)
      return { ok: true, value: { ...empty, departments: [dep], subdepartments: [...s.subdepartments.values()].filter((x) => x.department_id === dep.id), posts: posts((p) => p.department_id === dep.id) } }
    }
    case 'direction': {
      const dir = s.directions.get(node.id)
      if (!dir) return fail('NOT_FOUND', `Direcția ${node.id} nu există.`)
      const deps = [...s.departments.values()].filter((d) => d.direction_id === dir.id)
      const ids = new Set(deps.map((d) => d.id))
      return { ok: true, value: { ...empty, directions: [dir], departments: deps, subdepartments: [...s.subdepartments.values()].filter((x) => ids.has(x.department_id)), posts: posts((p) => p.direction_id === dir.id) } }
    }
    case 'workpoint': {
      const w = s.workPoints.get(node.id)
      if (!w) return fail('NOT_FOUND', `Punctul de lucru ${node.id} nu există.`)
      if (w.id === CENTRAL || w.kind === 'central') return fail('CANNOT_DELETE', 'Clădirea de comandă nu se șterge.')
      return { ok: true, value: { ...empty, workPoints: [w], posts: posts((p) => p.work_point_id === w.id) } }
    }
  }
}

function deleteNode(s: StructureStore, ed: Editor, node: NodeRef, ctx: OpContext): Result<string> {
  if (!mayEdit(s, ed, node)) return fail('REFUSED', REFUSED)
  const set = deletionSet(s, node)
  if (!set.ok) return set
  const { posts, subdepartments, departments, directions, workPoints } = set.value
  // a deletion takes a closed group: nobody outside it answers to somebody inside it
  const inside = new Set(posts.map((p) => p.id))
  const stray = [...s.posts.values()].filter((p) => !inside.has(p.id) && p.boss_id !== null && inside.has(p.boss_id))
  if (stray.length > 0) return fail('HAS_CHILDREN', `${stray.length === 1 ? 'Un post de' : `${stray.length} posturi de`} în afara grupului răspund unor posturi care s-ar șterge (de exemplu „${stray[0].title}”, ${stray[0].id}): mută-le întâi.`)
  if (ctx.refs) {
    const blockers = blockersOf(ctx.refs, set.value, ctx.now)
    if (blockers.length > 0) return { ok: false, errors: blockers.map((b) => ({ code: `BLOCKED_${b.code}`, message: b.message })) }
  }
  for (const p of posts) s.posts.delete(p.id)
  for (const x of subdepartments) s.subdepartments.delete(x.id)
  for (const x of departments) s.departments.delete(x.id)
  for (const x of directions) s.directions.delete(x.id)
  for (const x of workPoints) s.workPoints.delete(x.id)
  // a place that had team instances gives them back: the teams count one fewer
  if (workPoints.length > 0) {
    const gone = new Map<string, number>()
    for (const p of posts) if (p.level === 'sef_echipa' && p.subdepartment_id) gone.set(p.subdepartment_id, (gone.get(p.subdepartment_id) ?? 0) + 1)
    for (const [subId, n] of gone) {
      const sub = s.subdepartments.get(subId)
      if (sub && sub.deployment !== 'Central') s.subdepartments.set(subId, { ...sub, units: Math.max(1, sub.units - n) })
    }
  }
  const what = node.kind === 'post' ? `postul „${posts[0].title}” (${posts[0].id})` : node.kind === 'workpoint' ? `locul „${workPoints[0].display_name}”` : node.kind === 'subdepartment' ? `subdepartamentul „${subdepartments[0].name}”` : node.kind === 'department' ? `departamentul „${departments[0].name}”` : `direcția „${directions[0].name}”`
  const extra = node.kind === 'post' ? '' : ` cu ${posts.length} ${posts.length === 1 ? 'post' : 'posturi'}`
  return { ok: true, value: `Șters ${what}${extra}.` }
}

// ---- the entry --------------------------------------------------------------------------------------------------

const move = (s: StructureStore, ed: Editor, node: NodeRef, to: NodeRef): Result<string> => {
  switch (node.kind) {
    case 'post':
      return movePost(s, ed, node, to)
    case 'subdepartment':
      return moveSubdepartment(s, ed, node, to)
    case 'department':
      return moveDepartment(s, ed, node, to)
    default:
      return fail('BAD_TARGET', 'Asta nu se mută din arbore.')
  }
}

/**
 * Does one edit on a structure. The edit is checked against the editor's rights, written, and the structure is validated again: if the edit left an
 * error that was not there before (a cycle, a post answering to nobody) it is taken back and refused. A deletion on a live store also lists what still points at it.
 * Returns what changed as a patch, for the journal. Pure with respect to the journal: it writes only the structure.
 */
export function performOp(s: StructureStore, op: Op, ed: Editor, ctx: OpContext): Result<Performed> {
  const before = new Set(errorsOf(validate(s)).map(issueKey))
  const done = record(s, (view): Result<string> => {
    switch (op.t) {
      case 'rename':
        return rename(view, ed, op.node, op.name)
      case 'add':
        return op.kind === 'department' ? addDepartment(view, ed, op.parent, op.name) : op.kind === 'subdepartment' ? addSubdepartment(view, ed, op.parent, op.name) : addPostUnder(view, ed, op.parent, op.name)
      case 'move':
        return move(view, ed, op.node, op.to)
      case 'delete':
        return deleteNode(view, ed, op.node, ctx)
      case 'add_scene':
        return addScene(view, ed, op.name)
      default:
        return fail('BAD_OP', 'Operație necunoscută.')
    }
  })
  if (!done.value.ok) {
    // an edit that failed half way leaves nothing behind
    applyPatch(s, done.patch, 'back')
    return done.value
  }
  const fresh = errorsOf(validate(s)).find((i) => !before.has(issueKey(i)))
  if (fresh) {
    applyPatch(s, done.patch, 'back')
    return fail('INVALID', `Schimbarea lasă structura nevalidă: ${fresh.message}`)
  }
  return { ok: true, value: { label: done.value.value, patch: done.patch } }
}

