import { levelIndex, mayReportTo, type NodeRef, type StructureStore } from './model'

export type Severity = 'error' | 'warning'

export interface StructureIssue {
  severity: Severity
  code: string
  message: string
  node?: NodeRef
}

/** A stable key: the same problem has the same key before and after an edit. */
export const issueKey = (i: StructureIssue): string => `${i.code}|${i.node?.kind ?? ''}|${i.node?.id ?? ''}`

/**
 * What is wrong with a structure. Errors are what an edit may not leave behind (a post answering to nobody, a cycle, a boss of a lower level than
 * the post, two roots, a post outside its team's department); warnings are what a person should look at but may go on with (a department with no
 * head, a team with no people). Pure: reads only.
 */
export function validate(s: StructureStore): StructureIssue[] {
  const out: StructureIssue[] = []
  const at = (kind: NodeRef['kind'], id: string): NodeRef => ({ kind, id })

  const roots: string[] = []
  for (const p of s.posts.values()) {
    const node = at('post', p.id)
    if (p.boss_id === null) roots.push(p.id)
    else {
      const boss = s.posts.get(p.boss_id)
      if (!boss) out.push({ severity: 'error', code: 'boss_missing', message: `Postul „${p.title}” (${p.id}) răspunde unui post care nu mai există.`, node })
      else if (!mayReportTo(p, boss)) out.push({ severity: 'error', code: 'boss_level', message: `Postul „${p.title}” (${p.id}) are șef „${boss.title}”, care nu e de nivel mai înalt.`, node })
    }
    if (!s.directions.has(p.direction_id)) out.push({ severity: 'error', code: 'no_direction', message: `Postul „${p.title}” (${p.id}) nu are direcție.`, node })
    if (p.department_id !== null && !s.departments.has(p.department_id)) out.push({ severity: 'error', code: 'no_department', message: `Postul „${p.title}” (${p.id}) e într-un departament care nu există.`, node })
    if (p.subdepartment_id !== null) {
      const sub = s.subdepartments.get(p.subdepartment_id)
      if (!sub) out.push({ severity: 'error', code: 'no_subdepartment', message: `Postul „${p.title}” (${p.id}) e într-un subdepartament care nu există.`, node })
      else if (sub.department_id !== p.department_id) out.push({ severity: 'error', code: 'sub_mismatch', message: `Postul „${p.title}” (${p.id}) e într-un alt departament decât echipa lui.`, node })
    }
    if (!s.workPoints.has(p.work_point_id)) out.push({ severity: 'error', code: 'no_work_point', message: `Postul „${p.title}” (${p.id}) stă la un punct de lucru care nu există.`, node })
  }
  if (roots.length === 0 && s.posts.size > 0) out.push({ severity: 'error', code: 'no_root', message: 'Niciun post nu e în vârful structurii.' })
  if (roots.length > 1) out.push({ severity: 'error', code: 'many_roots', message: `${roots.length} posturi nu răspund nimănui; trebuie să fie unul singur.` })

  // a cycle: following the bosses from a post comes back to it
  const state = new Map<string, 0 | 1 | 2>()
  for (const [start] of s.posts.entries()) {
    if (state.get(start) === 2) continue
    const path: string[] = []
    let id: string | null = start
    while (id !== null && state.get(id) !== 2) {
      if (state.get(id) === 1) {
        out.push({ severity: 'error', code: 'cycle', message: `Lanțul de șefi se închide în cerc la postul ${id}.`, node: at('post', id) })
        break
      }
      state.set(id, 1)
      path.push(id)
      id = s.posts.get(id)?.boss_id ?? null
    }
    for (const q of path) state.set(q, 2)
  }

  for (const sub of s.subdepartments.values()) if (!s.departments.has(sub.department_id)) out.push({ severity: 'error', code: 'sub_orphan', message: `Subdepartamentul „${sub.name}” nu are departament.`, node: at('subdepartment', sub.id) })
  for (const d of s.departments.values()) if (!s.directions.has(d.direction_id)) out.push({ severity: 'error', code: 'department_orphan', message: `Departamentul „${d.name}” nu are direcție.`, node: at('department', d.id) })

  // warnings: no head, no people
  const heads = new Map<string, string>()
  const teamSize = new Map<string, number>()
  for (const p of s.posts.values()) {
    if (p.department_id && levelIndex(p.level) <= levelIndex('sef_departament') && (p.level === 'sef_departament' || !heads.has(p.department_id))) heads.set(p.department_id, p.holder)
    if (p.subdepartment_id) teamSize.set(p.subdepartment_id, (teamSize.get(p.subdepartment_id) ?? 0) + 1)
  }
  for (const d of s.departments.values()) {
    const holder = heads.get(d.id)
    if (holder === undefined) out.push({ severity: 'warning', code: 'department_no_head', message: `Departamentul „${d.name}” nu are șef.`, node: at('department', d.id) })
    else if (holder.trim() === '') out.push({ severity: 'warning', code: 'department_no_holder', message: `Șeful departamentului „${d.name}” nu are titular.`, node: at('department', d.id) })
  }
  for (const sub of s.subdepartments.values()) if (!teamSize.get(sub.id)) out.push({ severity: 'warning', code: 'team_empty', message: `Subdepartamentul „${sub.name}” nu are niciun post.`, node: at('subdepartment', sub.id) })
  return out
}

export const errorsOf = (issues: readonly StructureIssue[]): StructureIssue[] => issues.filter((i) => i.severity === 'error')
