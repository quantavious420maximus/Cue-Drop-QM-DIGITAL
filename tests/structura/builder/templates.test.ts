import { describe, expect, it } from 'vitest'
import { compareStructures } from '../../../src/domain/structura/builder/compare'
import { createDraft, deleteDraft, editDraft, materialize, MAX_DRAFTS, undoDraft } from '../../../src/domain/structura/builder/draft'
import { reduced, sizeOf, TEMPLATES, templateById } from '../../../src/domain/structura/builder/templates'
import { errorsOf, validate } from '../../../src/domain/structura/builder/validate'
import { buildStore } from '../../../src/domain/store'
import { restoreSnapshot, takeSnapshot } from '../../../src/domain/snapshot'
import { controlStore, NOON, ORG, headOfDepartment } from './helpers'

describe('șabloanele', () => {
  it.each(TEMPLATES.map((t) => [t.name, t.id]))('„%s” e o structură validă: un singur vârf, fără cercuri, nimeni fără șef', (_n, id) => {
    const s = reduced(templateById(id)!)
    expect(errorsOf(validate(s)), id).toEqual([])
  })
  it('„Festival 100k+” e organigrama de acum: 12 direcții, 84 de departamente, 168 de subdepartamente, 959 de posturi', () => {
    expect(sizeOf(reduced(templateById('festival-100k')!))).toMatchObject({ directions: 12, departments: 84, subdepartments: 168, posts: 959 })
  })
  it('cele mici sunt reduceri coerente: mai puține direcții, departamente și posturi, în ordinea mărimii', () => {
    const sizes = Object.fromEntries(TEMPLATES.map((t) => [t.id, sizeOf(reduced(t))]))
    expect(sizes['festival-20k'].posts).toBeLessThan(sizes['festival-100k'].posts)
    expect(sizes['concert-arena'].posts).toBeLessThan(sizes['festival-20k'].posts)
    expect(sizes['clasica-amfiteatru'].posts).toBeLessThan(sizes['concert-arena'].posts)
    expect(sizes['conferinta'].posts).toBeLessThan(sizes['concert-arena'].posts)
    for (const t of TEMPLATES.slice(1)) expect(sizes[t.id].departments, t.id).toBeLessThan(84)
  })
  it('regulile, nu mâna: același șablon dă de fiecare dată aceeași structură', () => {
    const a = reduced(templateById('festival-20k')!)
    const b = reduced(templateById('festival-20k')!)
    expect(JSON.stringify([...a.posts.entries()])).toBe(JSON.stringify([...b.posts.entries()]))
  })
  it('numărul locurilor urmează regula (20k: 3 scene, 2 sectoare, 4 baruri) și echipele pe locuri își numără copiile', () => {
    const s = reduced(templateById('festival-20k')!)
    const count = (k: string) => [...s.workPoints.values()].filter((w) => w.kind === k).length
    expect([count('scena'), count('sector'), count('bar'), count('stand')]).toEqual([3, 2, 4, 5])
    expect(s.subdepartments.get('sub-30a')!.units).toBe(3)
    expect([...s.posts.values()].filter((p) => p.id.startsWith('30a.') && p.level === 'sef_echipa')).toHaveLength(3)
    // a place that stays has all of its posts; one that goes has none
    expect([...s.posts.values()].filter((p) => p.work_point_id === 'scena-3')).toHaveLength(39)
    expect([...s.posts.values()].filter((p) => p.work_point_id === 'scena-4')).toHaveLength(0)
  })
  it('conferința nu are partea artistică și nici baruri; arena păstrează o singură scenă', () => {
    const c = reduced(templateById('conferinta')!)
    expect([...c.departments.values()].some((d) => d.code === '21')).toBe(false)
    expect([...c.workPoints.values()].filter((w) => w.kind === 'bar')).toHaveLength(0)
    const a = reduced(templateById('concert-arena')!)
    expect([...a.workPoints.values()].filter((w) => w.kind === 'scena')).toHaveLength(1)
  })
})

describe('ciorna de structură: un șablon și o listă de schimbări, nu o a doua copie', () => {
  it('se creează, se editează în memorie, se compară cu cea activă și nu atinge structura activă', () => {
    const s = controlStore()
    const posts = s.posts.size
    const made = createDraft(s, { template: 'festival-20k', name: 'Ediția de toamnă' }, ORG, NOON)
    expect(made.ok).toBe(true)
    if (!made.ok) return
    expect(editDraft(s, made.value.id, { t: 'add_scene' }, ORG, NOON).ok).toBe(true)
    expect(editDraft(s, made.value.id, { t: 'rename', node: { kind: 'department', id: 'dep-30' }, name: 'Regie de scenă' }, ORG, NOON).ok).toBe(true)
    const draft = s.structureDrafts.get(made.value.id)!
    expect(draft.ops).toHaveLength(2)
    const { model, skipped } = materialize(draft, NOON)
    expect(skipped).toEqual([])
    expect(model.workPoints.has('scena-4')).toBe(true)
    expect(model.departments.get('dep-30')!.name).toBe('Regie de scenă')
    // the active structure did not change
    expect(s.posts.size).toBe(posts)
    expect(s.departments.get('dep-30')!.name).not.toBe('Regie de scenă')
    const cmp = compareStructures(s, model)
    expect(cmp.totals.find((t) => t.label === 'Posturi')!.active).toBe(posts)
    expect(cmp.totals.find((t) => t.label === 'Posturi')!.draft).toBeLessThan(posts)
    expect(cmp.departments.renamed).toEqual([{ id: 'dep-30', from: s.departments.get('dep-30')!.name, to: 'Regie de scenă' }])
    expect(cmp.departments.only_active.length).toBeGreaterThan(0)
  })
  it('F2 · un șablon care scoate un departament arată contractele și firmele lui ca afectate', () => {
    const s = controlStore()
    const made = createDraft(s, { template: 'conferinta', name: 'Conferință' }, ORG, NOON)
    if (!made.ok) throw new Error('no draft')
    const { model } = materialize(s.structureDrafts.get(made.value.id)!, NOON)
    const dropped = new Set([...s.departments.values()].map((d) => d.id).filter((id) => !model.departments.has(id)))
    expect(dropped.size).toBeGreaterThan(0)
    const expectedContracts = [...s.contracts.values()].filter((c) => dropped.has(c.department_id))
    const expectedFirms = [...s.firms.values()].filter((f) => dropped.has(f.department_id))
    expect(expectedContracts.length + expectedFirms.length).toBeGreaterThan(0)
    const cmp = compareStructures(s, model, { firms: s.firms.values(), contracts: s.contracts.values() })
    expect(cmp.affected.contracts.count).toBe(expectedContracts.length)
    expect(cmp.affected.firms.count).toBe(expectedFirms.length)
    for (const f of expectedFirms.slice(0, 3)) expect(cmp.affected.firms.names).toContain(f.name)
    // against itself nothing is affected, and without accounts the row is empty
    expect(compareStructures(s, s, { firms: s.firms.values(), contracts: s.contracts.values() }).affected).toEqual({ contracts: { count: 0, names: [] }, firms: { count: 0, names: [] } })
    expect(compareStructures(s, model).affected.contracts.count).toBe(0)
  })
  it('în magazie ocupă câțiva kilobiți: șablon și schimbări, fără posturi', () => {
    const built = buildStore(() => {})
    const s = controlStore()
    void s
    const before = JSON.stringify(takeSnapshot(built)).length
    const store = built.store
    const made = createDraft(store, { template: 'conferinta', name: 'Conferința de primăvară' }, ORG, NOON)
    expect(made.ok).toBe(true)
    if (!made.ok) return
    for (let i = 0; i < 5; i++) editDraft(store, made.value.id, { t: 'add_scene', name: `Sală ${i + 2}` }, ORG, NOON)
    const after = JSON.stringify(takeSnapshot(built)).length
    // the drafts' own part of the snapshot, apart from the journal lines that note who did what
    expect(JSON.stringify([...store.structureDrafts.values()]).length).toBeLessThan(2000)
    expect(after - before).toBeLessThan(6000)
  })
  it('o schimbare care nu se aplică nu se păstrează; „anulează” scoate ultima; o ciornă se șterge; sunt cel mult 6', () => {
    const s = controlStore()
    const made = createDraft(s, { template: 'conferinta', name: 'C' }, ORG, NOON)
    if (!made.ok) throw new Error('no draft')
    const id = made.value.id
    expect(editDraft(s, id, { t: 'delete', node: { kind: 'post', id: 'DG' } }, ORG, NOON).ok).toBe(false)
    expect(s.structureDrafts.get(id)!.ops).toHaveLength(0)
    editDraft(s, id, { t: 'rename', node: { kind: 'department', id: 'dep-30' }, name: 'Alt nume' }, ORG, NOON)
    expect(undoDraft(s, id, ORG, NOON).ok).toBe(true)
    expect(s.structureDrafts.get(id)!.ops).toHaveLength(0)
    for (let i = 0; i < MAX_DRAFTS; i++) createDraft(s, { template: 'conferinta', name: `D${i}` }, ORG, NOON)
    expect(createDraft(s, { template: 'conferinta', name: 'prea multe' }, ORG, NOON)).toMatchObject({ ok: false, errors: [{ code: 'TOO_MANY' }] })
    expect(deleteDraft(s, id, ORG, NOON).ok).toBe(true)
  })
  it('doar organizatorul și proprietarul fac ciorne; șeful unui departament nu', () => {
    const s = controlStore()
    expect(createDraft(s, { template: 'conferinta', name: 'X' }, headOfDepartment(s, 'dep-30'), NOON)).toMatchObject({ ok: false, errors: [{ code: 'REFUSED' }] })
    expect(createDraft(s, { template: 'nu-exista', name: 'X' }, ORG, NOON).ok).toBe(false)
  })
  it('trece prin salvare și încărcare, jurnalul păstrează autorul', () => {
    const built = buildStore(() => {})
    const made = createDraft(built.store, { template: 'concert-arena', name: 'Arena' }, ORG, NOON)
    if (!made.ok) throw new Error('no draft')
    editDraft(built.store, made.value.id, { t: 'rename', node: { kind: 'workpoint', id: 'scena-1' }, name: 'Scena arenei' }, ORG, NOON)
    const copy = buildStore(() => {})
    restoreSnapshot(copy, takeSnapshot(built))
    expect(copy.store.structureDrafts.get(made.value.id)!.ops).toHaveLength(1)
    expect(materialize(copy.store.structureDrafts.get(made.value.id)!, NOON).model.workPoints.get('scena-1')!.display_name).toBe('Scena arenei')
    expect(copy.store.journal.all().at(-1)).toMatchObject({ type: 'structura.draft_edited', actor: 'organizator' })
  })
})
