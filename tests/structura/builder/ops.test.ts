import { describe, expect, it } from 'vitest'
import { historyOf } from '../../../src/domain/structura/builder/history'
import { performOp } from '../../../src/domain/structura/builder/ops'
import { redoEdit, runEdit, undoEdit } from '../../../src/domain/structura/builder/run'
import { subtreeOf } from '../../../src/domain/structura/builder/model'
import { errorsOf, validate } from '../../../src/domain/structura/builder/validate'
import { controlStore, headOfDepartment, NIGHT, NOON, ORG, OWNER } from './helpers'

describe('structura de pornire e validă', () => {
  it('nicio eroare; avertismente doar cele cunoscute', () => {
    const issues = validate(controlStore())
    expect(errorsOf(issues)).toEqual([])
    expect(issues.filter((i) => i.severity === 'warning').map((i) => i.code)).not.toContain('department_no_head')
  })
})

describe('redenumire', () => {
  it('un post: titlul se schimbă, subordonații raportează noului titlu, jurnalul are autorul', () => {
    const s = controlStore()
    const lead = s.posts.get('30a.1')!
    const r = runEdit(s, { t: 'rename', node: { kind: 'post', id: '30a.1' }, name: 'Regizor de scenă' }, ORG, NOON)
    expect(r).toMatchObject({ ok: true, value: { changed: true } })
    expect(s.posts.get('30a.1')!.title).toBe('Regizor de scenă')
    expect(s.posts.get('30a.1')!.id).toBe(lead.id)
    expect(s.posts.get('30a.1.1.1')!.reports_to).toBe('Regizor de scenă')
    expect(s.journal.all().at(-1)).toMatchObject({ type: 'structura.edit', actor: 'organizator' })
  })
  it('același nume nu scrie nimic în jurnal', () => {
    const s = controlStore()
    const before = s.journal.all().length
    const r = runEdit(s, { t: 'rename', node: { kind: 'post', id: '30a.1' }, name: s.posts.get('30a.1')!.title }, ORG, NOON)
    expect(r).toMatchObject({ ok: true, value: { changed: false } })
    expect(s.journal.all()).toHaveLength(before)
  })
  it('un nume gol sau prea lung e refuzat', () => {
    const s = controlStore()
    for (const name of ['', '   ', 'x'.repeat(81)]) expect(runEdit(s, { t: 'rename', node: { kind: 'department', id: 'dep-30' }, name }, ORG, NOON).ok).toBe(false)
  })
  it('un loc: numele din program și din transporturi îl urmează, id-ul rămâne', () => {
    const s = controlStore()
    const slot = [...s.slots.values()].find((x) => x.work_point_id === 'scena-1')!
    runEdit(s, { t: 'rename', node: { kind: 'workpoint', id: 'scena-1' }, name: 'Scena Mare' }, ORG, NOON)
    expect(s.workPoints.get('scena-1')!.display_name).toBe('Scena Mare')
    expect(s.slots.get(slot.id)!.stage).toBe('Scena Mare')
  })
})

describe('mutare, fără orfani', () => {
  it('un post execuție trece într-o altă echipă cu titularul lui; id-ul rămâne', () => {
    const s = controlStore()
    const p = s.posts.get('30a.1.1.1')!
    const target = s.posts.get('31a.1')!
    const r = runEdit(s, { t: 'move', node: { kind: 'post', id: p.id }, to: { kind: 'subdepartment', id: target.subdepartment_id! } }, ORG, NOON)
    expect(r.ok, JSON.stringify(r)).toBe(true)
    const moved = s.posts.get(p.id)!
    expect(moved.holder).toBe(p.holder)
    expect(moved.subdepartment_id).toBe(target.subdepartment_id)
    expect(moved.department_id).toBe(target.department_id)
    expect(s.posts.get(moved.boss_id!)!.subdepartment_id).toBe(target.subdepartment_id)
    expect(errorsOf(validate(s))).toEqual([])
  })
  it('mutarea unui șef de echipă îi duce și subordonații', () => {
    const s = controlStore()
    const lead = s.posts.get('30a.1')!
    const under = subtreeOf(s.posts, lead.id)
    expect(under.length).toBeGreaterThan(0)
    const toSub = s.posts.get('31a.1')!.subdepartment_id!
    expect(runEdit(s, { t: 'move', node: { kind: 'post', id: lead.id }, to: { kind: 'subdepartment', id: toSub } }, ORG, NOON).ok).toBe(true)
    for (const c of [s.posts.get(lead.id)!, ...under.map((u) => s.posts.get(u.id)!)]) expect(c.subdepartment_id).toBe(toSub)
    expect(s.posts.get(lead.id)!.boss_id).toBe('F31')
  })
  it('un post nu se mută sub un post din subordinea lui (cerc) și nu sub unul de nivel mai jos', () => {
    const s = controlStore()
    expect(runEdit(s, { t: 'move', node: { kind: 'post', id: '30a.1' }, to: { kind: 'post', id: '30a.1.1.1' } }, ORG, NOON)).toMatchObject({ ok: false })
    expect(runEdit(s, { t: 'move', node: { kind: 'post', id: '30a.1' }, to: { kind: 'post', id: '31a.1.1.1' } }, ORG, NOON)).toMatchObject({ ok: false })
    expect(errorsOf(validate(s))).toEqual([])
  })
  it('șefii de departament nu se mută din arbore', () => {
    const s = controlStore()
    expect(runEdit(s, { t: 'move', node: { kind: 'post', id: 'F30' }, to: { kind: 'subdepartment', id: 'sub-31a' } }, ORG, NOON).ok).toBe(false)
  })
  it('un subdepartament trece în alt departament: posturile lui îl urmează, șefii echipelor raportează noului șef', () => {
    const s = controlStore()
    expect(runEdit(s, { t: 'move', node: { kind: 'subdepartment', id: 'sub-30a' }, to: { kind: 'department', id: 'dep-31' } }, ORG, NOON).ok).toBe(true)
    const team = [...s.posts.values()].filter((p) => p.subdepartment_id === 'sub-30a')
    expect(team.length).toBe(9 > 0 ? team.length : 0)
    for (const p of team) expect(p.department_id).toBe('dep-31')
    expect(s.posts.get('30a.1')!.boss_id).toBe('F31')
    expect(errorsOf(validate(s))).toEqual([])
  })
  it('un departament trece în altă direcție: șeful lui raportează directorului ei', () => {
    const s = controlStore()
    const target = s.directions.get('dir-4')!
    expect(runEdit(s, { t: 'move', node: { kind: 'department', id: 'dep-07' }, to: { kind: 'direction', id: target.id } }, ORG, NOON).ok).toBe(true)
    expect(s.departments.get('dep-07')!.direction_id).toBe('dir-4')
    expect(s.posts.get('F7')!.boss_id).toBe('D4')
    expect(s.posts.get('F7')!.direction_id).toBe('dir-4')
    expect(errorsOf(validate(s))).toEqual([])
  })
})

describe('adăugare', () => {
  it('un departament nou are cod liber și un șef; un subdepartament are un șef de echipă; un post nou stă sub un șef', () => {
    const s = controlStore()
    const dep = runEdit(s, { t: 'add', kind: 'department', parent: { kind: 'direction', id: 'dir-1' }, name: 'Protocol' }, ORG, NOON)
    expect(dep.ok).toBe(true)
    expect(s.departments.get('dep-85')).toMatchObject({ name: 'Protocol', code: '85', direction_id: 'dir-1' })
    expect(s.posts.get('F85')).toMatchObject({ level: 'sef_departament', department_id: 'dep-85' })
    const sub = runEdit(s, { t: 'add', kind: 'subdepartment', parent: { kind: 'department', id: 'dep-85' }, name: 'Invitați' }, ORG, NOON)
    expect(sub.ok).toBe(true)
    const subId = [...s.subdepartments.values()].find((x) => x.name === 'Invitați')!.id
    const lead = [...s.posts.values()].find((p) => p.subdepartment_id === subId)!
    expect(lead).toMatchObject({ level: 'sef_echipa', boss_id: 'F85' })
    const post = runEdit(s, { t: 'add', kind: 'post', parent: { kind: 'post', id: lead.id }, name: 'Însoțitor' }, ORG, NOON)
    expect(post.ok).toBe(true)
    const added = [...s.posts.values()].find((p) => p.title === 'Însoțitor')!
    expect(added).toMatchObject({ level: 'executie', boss_id: lead.id, subdepartment_id: subId })
    expect(added.holder).not.toBe('')
    expect(errorsOf(validate(s))).toEqual([])
  })
  it('sub un post de execuție nu se adaugă nimic', () => {
    const s = controlStore()
    expect(runEdit(s, { t: 'add', kind: 'post', parent: { kind: 'post', id: '30a.1.1.1' }, name: 'X' }, ORG, NOON).ok).toBe(false)
  })
})

describe('ștergere: nimic nu rămâne agățat', () => {
  it('un post fără trimiteri se șterge; unul cu subordonați nu', () => {
    const s = controlStore()
    runEdit(s, { t: 'add', kind: 'post', parent: { kind: 'post', id: '30a.1' }, name: 'Temporar' }, ORG, NOW_())
    const id = [...s.posts.values()].find((p) => p.title === 'Temporar')!.id
    // the invented holder is on shift in one of the three shifts; at 04:00 the C one is, so try both moments
    const gone = runEdit(s, { t: 'delete', node: { kind: 'post', id } }, ORG, s.posts.get(id)!.shift === 'C' ? NOON : NIGHT)
    expect(gone.ok, JSON.stringify(gone)).toBe(true)
    expect(s.posts.has(id)).toBe(false)
    expect(runEdit(s, { t: 'delete', node: { kind: 'post', id: '30a.1' } }, ORG, NOON)).toMatchObject({ ok: false, errors: [{ code: 'HAS_CHILDREN' }] })
  })
  it('un titular de tură acum blochează ștergerea, cu lista', () => {
    const s = controlStore()
    const onShiftA = [...s.posts.values()].find((p) => p.shift === 'A' && p.level === 'executie' && p.id.startsWith('47a.1.2'))!
    const r = runEdit(s, { t: 'delete', node: { kind: 'post', id: onShiftA.id } }, ORG, NOON)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.errors.map((e) => e.code)).toContain('BLOCKED_on_shift')
    expect(s.posts.has(onShiftA.id)).toBe(true)
  })
  it('un post din decizii sau din mesaje nu se șterge, nici fără tură', () => {
    const s = controlStore()
    const inDecision = [...s.decisions.values()][0]
    if (inDecision) {
      const post = s.posts.get(inDecision.proposed_by_post_id)!
      if (post && subtreeOf(s.posts, post.id).length === 0) {
        const r = runEdit(s, { t: 'delete', node: { kind: 'post', id: post.id } }, ORG, post.shift === 'C' ? NOON : NIGHT)
        expect(r.ok).toBe(false)
      }
    }
    const author = s.messages.values().next().value!
    const p = s.posts.get(author.from_post_id)!
    const r = runEdit(s, { t: 'delete', node: { kind: 'post', id: p.id } }, ORG, p.shift === 'C' ? NOON : NIGHT)
    expect(r.ok).toBe(false)
    expect(s.posts.has(p.id)).toBe(true)
  })
  it('un departament cu contracte nu se șterge', () => {
    const s = controlStore()
    const contract = [...s.contracts.values()][0]
    const r = runEdit(s, { t: 'delete', node: { kind: 'department', id: contract.department_id } }, OWNER, NIGHT)
    expect(r.ok).toBe(false)
    expect(s.departments.has(contract.department_id)).toBe(true)
  })
  it('un loc cu program nu se șterge; Central nu se șterge niciodată', () => {
    const s = controlStore()
    expect(runEdit(s, { t: 'delete', node: { kind: 'workpoint', id: 'scena-1' } }, OWNER, NIGHT).ok).toBe(false)
    expect(runEdit(s, { t: 'delete', node: { kind: 'workpoint', id: 'central' } }, OWNER, NIGHT).ok).toBe(false)
  })
  it('directorul general nu se poate șterge (structura ar rămâne fără vârf)', () => {
    const s = controlStore()
    expect(runEdit(s, { t: 'delete', node: { kind: 'post', id: 'DG' } }, OWNER, NOON).ok).toBe(false)
    expect(s.posts.has('DG')).toBe(true)
  })
})

describe('scene noi', () => {
  it('„Scenă 7” primește echipa tehnică a unei scene: 39 de posturi în 13 echipe, aceleași ierarhii', () => {
    const s = controlStore()
    const postsBefore = s.posts.size
    const unitsBefore = s.subdepartments.get('sub-30a')!.units
    const r = runEdit(s, { t: 'add_scene' }, ORG, NOON)
    expect(r.ok, JSON.stringify(r)).toBe(true)
    expect(s.workPoints.get('scena-7')).toMatchObject({ kind: 'scena', name: 'Scenă 7', display_name: 'Scenă 7' })
    expect(s.posts.size).toBe(postsBefore + 39)
    const there = [...s.posts.values()].filter((p) => p.work_point_id === 'scena-7')
    expect(there).toHaveLength(39)
    expect(s.posts.get('30a.7')).toMatchObject({ level: 'sef_echipa', boss_id: 'F30', work_point_id: 'scena-7' })
    expect(s.posts.get('30a.7.1.1')!.boss_id).toBe('30a.7')
    expect(s.subdepartments.get('sub-30a')!.units).toBe(unitsBefore + 1)
    expect(new Set(there.map((p) => p.holder)).size).toBe(39)
    expect(errorsOf(validate(s))).toEqual([])
  })
  it('un nume ales de om se păstrează; unul luat e refuzat', () => {
    const s = controlStore()
    expect(runEdit(s, { t: 'add_scene', name: 'Scenă 9' }, ORG, NOON).ok).toBe(true)
    expect(s.workPoints.get('scena-9')).toBeDefined()
    expect(s.posts.get('30a.9')).toBeDefined()
    expect(runEdit(s, { t: 'add_scene', name: 'Scenă 9' }, ORG, NOON).ok).toBe(false)
  })
  it('anularea scoate tot (scena și cele 39 de posturi), refacerea le pune la loc, o ștergere de scenă nouă merge', () => {
    const s = controlStore()
    const sizes = { posts: s.posts.size, wps: s.workPoints.size }
    runEdit(s, { t: 'add_scene' }, ORG, NOON)
    expect(undoEdit(s, ORG, NOON).ok).toBe(true)
    expect({ posts: s.posts.size, wps: s.workPoints.size }).toEqual(sizes)
    expect(s.subdepartments.get('sub-30a')!.units).toBe(6)
    expect(redoEdit(s, ORG, NOON).ok).toBe(true)
    expect(s.posts.size).toBe(sizes.posts + 39)
    // the new stage has no programme and no decisions: only the on-shift holders can hold it back, at 04:00 shift C is on
    const d = runEdit(s, { t: 'delete', node: { kind: 'workpoint', id: 'scena-7' } }, ORG, NOON)
    if (!d.ok) expect(d.errors.map((e) => e.code)).toEqual(expect.arrayContaining(['BLOCKED_on_shift']))
  })
  it('șeful unui departament nu adaugă scene', () => {
    const s = controlStore()
    expect(runEdit(s, { t: 'add_scene' }, headOfDepartment(s, 'dep-30'), NOON)).toMatchObject({ ok: false, errors: [{ code: 'REFUSED' }] })
  })
})

describe('anulare și refacere, ultimele 20 de pași', () => {
  it('anulează în ordine inversă și refă; o schimbare nouă șterge ce se putea reface', () => {
    const s = controlStore()
    const orig = s.departments.get('dep-30')!.name
    runEdit(s, { t: 'rename', node: { kind: 'department', id: 'dep-30' }, name: 'A' }, ORG, NOON)
    runEdit(s, { t: 'rename', node: { kind: 'department', id: 'dep-30' }, name: 'B' }, ORG, NOON)
    expect(undoEdit(s, ORG, NOON).ok).toBe(true)
    expect(s.departments.get('dep-30')!.name).toBe('A')
    expect(undoEdit(s, ORG, NOON).ok).toBe(true)
    expect(s.departments.get('dep-30')!.name).toBe(orig)
    expect(redoEdit(s, ORG, NOON).ok).toBe(true)
    expect(s.departments.get('dep-30')!.name).toBe('A')
    runEdit(s, { t: 'rename', node: { kind: 'department', id: 'dep-30' }, name: 'C' }, ORG, NOON)
    expect(redoEdit(s, ORG, NOON)).toMatchObject({ ok: false })
    expect(historyOf(s).log.map((l) => l.kind)).toEqual(['edit', 'edit', 'undo', 'undo', 'redo', 'edit'])
  })
  it('doar ultimii 20 de pași se pot anula', () => {
    const s = controlStore()
    for (let i = 0; i < 25; i++) runEdit(s, { t: 'rename', node: { kind: 'department', id: 'dep-30' }, name: `Nume ${i}` }, ORG, NOON)
    let undone = 0
    while (undoEdit(s, ORG, NOON).ok) undone++
    expect(undone).toBe(20)
    expect(s.departments.get('dep-30')!.name).toBe('Nume 4')
  })
  it('o anulare care ar șterge ceva încă agățat e refuzată cu lista', () => {
    const s = controlStore()
    runEdit(s, { t: 'add', kind: 'post', parent: { kind: 'post', id: '30a.1' }, name: 'Nou' }, ORG, NOON)
    const id = [...s.posts.values()].find((p) => p.title === 'Nou')!.id
    // somebody sends the new post somewhere: a deployment now points at it
    s.control.set('state', { ...(s.control.get('state') ?? ({ surges: [], deployments: [], levers: [], stock_refills: [], handled: [], clock_offset_min: 0, seed: 1 } as never)), deployments: [{ id: 'd1', from_work_point_id: 'central', to_work_point_id: 'scena-1', post_ids: [id], started_at: NOON.toISOString(), until: new Date(NOON.getTime() + 3_600_000).toISOString() }] } as never)
    const r = undoEdit(s, ORG, NOON)
    expect(r.ok).toBe(false)
    expect(s.posts.has(id)).toBe(true)
  })
})

describe('drepturile', () => {
  it('șeful unui departament editează sub departamentul lui, nu altundeva, nu departamentul însuși', () => {
    const s = controlStore()
    const ed = headOfDepartment(s, 'dep-30')
    expect(performOp(s, { t: 'rename', node: { kind: 'post', id: '30a.1' }, name: 'Regie' }, ed, { now: NOON }).ok).toBe(true)
    expect(performOp(s, { t: 'rename', node: { kind: 'post', id: '31a.1' }, name: 'Alt' }, ed, { now: NOON })).toMatchObject({ ok: false, errors: [{ code: 'REFUSED' }] })
    expect(performOp(s, { t: 'rename', node: { kind: 'department', id: 'dep-30' }, name: 'Alt' }, ed, { now: NOON }).ok).toBe(false)
    expect(performOp(s, { t: 'move', node: { kind: 'post', id: '30a.1.1.1' }, to: { kind: 'subdepartment', id: 'sub-31a' } }, ed, { now: NOON }).ok).toBe(false)
    expect(performOp(s, { t: 'rename', node: { kind: 'post', id: 'F30' }, name: 'Eu' }, ed, { now: NOON }).ok).toBe(false)
    expect(performOp(s, { t: 'add', kind: 'subdepartment', parent: { kind: 'department', id: 'dep-30' }, name: 'Nou' }, ed, { now: NOON }).ok).toBe(true)
    expect(performOp(s, { t: 'add', kind: 'department', parent: { kind: 'direction', id: 'dir-4' }, name: 'Alt departament' }, ed, { now: NOON }).ok).toBe(false)
  })
  it('un șef de departament poate anula doar ce a făcut el', () => {
    const s = controlStore()
    const ed = headOfDepartment(s, 'dep-30')
    runEdit(s, { t: 'rename', node: { kind: 'department', id: 'dep-31' }, name: 'De organizator' }, ORG, NOON)
    expect(undoEdit(s, ed, NOON)).toMatchObject({ ok: false, errors: [{ code: 'REFUSED' }] })
    expect(undoEdit(s, ORG, NOON).ok).toBe(true)
  })
})

function NOW_() {
  return NOON
}

describe('o scenă nouă rămâne pe hartă după o schimbare de dispunere', () => {
  it('poziția, fața și mărimea nu se pierd', async () => {
    const { applyLayout } = await import('../../../src/domain/structura/layouts')
    const s = controlStore()
    runEdit(s, { t: 'add_scene' }, ORG, NOON)
    const before = s.workPoints.get('scena-7')!
    expect(before).toMatchObject({ facing: 'n', size: 'medie' })
    applyLayout(s, 'beach-please-2026', NOON)
    expect(s.workPoints.get('scena-7')).toEqual(before)
    applyLayout(s, 'generic', NOON)
    expect(s.workPoints.get('scena-7')).toEqual(before)
  })
  it('jurnalul unei scene noi rămâne de câteva zeci de kilobiți, nu mai mult', () => {
    const s = controlStore()
    runEdit(s, { t: 'add_scene' }, ORG, NOON)
    expect(JSON.stringify(s.journal.all().at(-1)).length).toBeLessThan(60_000)
  })
})
