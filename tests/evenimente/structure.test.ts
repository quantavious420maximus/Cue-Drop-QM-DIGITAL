import { describe, expect, it } from 'vitest'
import { OWNER } from '../../src/domain/acces/access'
import { applyEventEdit, previewEventEdit, undoEventEdit, MAX_EVENT_EDITS } from '../../src/domain/evenimente/structure'
import { chooseTemplate } from '../../src/domain/evenimente/events'
import { eventStore } from '../../src/domain/evenimente/scoped'
import { addPerson } from '../../src/domain/oameni/import'
import { inviteToPost, revokeInvitation } from '../../src/domain/oameni/invitations'
import { revokePerson } from '../../src/domain/oameni/people'
import { errorsOf, validate } from '../../src/domain/structura/builder/validate'
import type { Op } from '../../src/domain/structura/builder/model'
import { NOW, ORGANIZER, postAccess, scopeOf, withEvent } from './helpers'

const post = (view: ReturnType<typeof eventStore>, level: 'executie' | 'sef_echipa' | 'sef_departament' = 'executie') => [...view!.posts.values()].find((p) => p.level === level)!

/** Previews and applies one edit the way the screen does: the fingerprint of the preview confirms the apply. */
function edit(real: Parameters<typeof previewEventEdit>[0], id: string, op: Op, access = ORGANIZER) {
  const p = previewEventEdit(real, access, id, op, NOW)
  if (!p.ok) return p
  return applyEventEdit(real, access, id, op, p.value.fingerprint, NOW)
}

describe('structura unui eveniment nou se poate schimba, cu previzualizare și refuz la referințe rămase', () => {
  it('redenumește un post: titlul nou apare în structura evenimentului, titularul rămâne gol, demoul nu se atinge', () => {
    const { real, event, view } = withEvent('conferinta')
    const p = post(view)
    const demoBefore = JSON.stringify([...real.posts.entries()])
    const r = edit(real, event.id, { t: 'rename', node: { kind: 'post', id: p.id }, name: 'Hostess de sală' })
    expect(r).toMatchObject({ ok: true })
    const v = eventStore(real, event.id)!
    expect(v.posts.get(p.id)).toMatchObject({ title: 'Hostess de sală', holder: '' })
    expect(JSON.stringify([...real.posts.entries()])).toBe(demoBefore)
    expect(real.journal.all().some((e) => e.type === 'evenimente.structure_edited' && e.subject === event.id)).toBe(true)
    expect(real.evenimente.get(event.id)!.edits).toHaveLength(1)
  })

  it('previzualizarea nu scrie nimic; o confirmare veche sau schimbată nu aplică', () => {
    const { real, event, view } = withEvent('conferinta')
    const p = post(view)
    const op: Op = { t: 'rename', node: { kind: 'post', id: p.id }, name: 'Altceva' }
    const before = JSON.stringify(real.evenimente.get(event.id))
    const prev = previewEventEdit(real, ORGANIZER, event.id, op, NOW)
    expect(prev).toMatchObject({ ok: true, value: { renamed: 1, added: 0, removed_posts: 0 } })
    expect(JSON.stringify(real.evenimente.get(event.id))).toBe(before)
    expect(applyEventEdit(real, ORGANIZER, event.id, op, 'nu-e-aceasta', NOW)).toMatchObject({ ok: false, errors: [{ code: 'EDIT_STALE' }] })
    expect(JSON.stringify(real.evenimente.get(event.id))).toBe(before)
  })

  it('șterge un post fără om: dispare din structură și structura rămâne validă', () => {
    const { real, event, view } = withEvent('conferinta')
    const p = post(view)
    const n = view.posts.size
    expect(edit(real, event.id, { t: 'delete', node: { kind: 'post', id: p.id } })).toMatchObject({ ok: true })
    const v = eventStore(real, event.id)!
    expect(v.posts.size).toBe(n - 1)
    expect(v.posts.has(p.id)).toBe(false)
    expect(errorsOf(validate(v as never))).toEqual([])
  })

  it('un post cu om pe el nu se șterge: refuz cu motiv, nimic schimbat', () => {
    const { real, event, view } = withEvent('conferinta')
    const p = post(view)
    expect(addPerson(view, scopeOf(view), { name: 'Ana', email: 'ana@t.ro', post: p.id }, NOW)).toMatchObject({ ok: true })
    const r = previewEventEdit(real, ORGANIZER, event.id, { t: 'delete', node: { kind: 'post', id: p.id } }, NOW)
    expect(r).toMatchObject({ ok: true, value: { blockers: [{ code: 'holder' }] } })
    expect(applyEventEdit(real, ORGANIZER, event.id, { t: 'delete', node: { kind: 'post', id: p.id } }, (r as { value: { fingerprint: string } }).value.fingerprint, NOW)).toMatchObject({ ok: false, errors: [{ code: 'BLOCKED_holder' }] })
    expect(eventStore(real, event.id)!.posts.has(p.id)).toBe(true)
  })

  it('un post rămas în istoric (om scos de pe el, invitație oprită) nu dispare nici el: nicio referință nu rămâne în aer', () => {
    const { real, event, view } = withEvent('conferinta')
    const p = post(view)
    const scope = scopeOf(view)
    const person = addPerson(view, scope, { name: 'Ana', email: 'ana@t.ro', post: p.id }, NOW)
    if (!person.ok) throw new Error('om')
    const inv = inviteToPost(view, scope, person.value.id, 24, NOW)
    if (!inv.ok) throw new Error('inv')
    revokeInvitation(view, scope, inv.value.invitation.id, NOW)
    revokePerson(view, scope, person.value.id, NOW)
    const r = previewEventEdit(real, ORGANIZER, event.id, { t: 'delete', node: { kind: 'post', id: p.id } }, NOW)
    expect(r).toMatchObject({ ok: true })
    expect((r as { value: { blockers: { code: string }[] } }).value.blockers.map((b) => b.code)).toContain('history')
  })

  it('șterge o echipă fără oameni, cu posturile ei; o echipă cu un om pe unul din posturi nu se șterge', () => {
    const { real, event, view } = withEvent('conferinta')
    const subs = [...view.subdepartments.values()]
    const team = (id: string) => [...view.posts.values()].filter((p) => p.subdepartment_id === id)
    const empty = subs[0]
    const busy = subs[1]
    const n = view.posts.size
    expect(addPerson(view, scopeOf(view), { name: 'Ion', email: 'ion@t.ro', post: team(busy.id)[0].id }, NOW)).toMatchObject({ ok: true })
    const blocked = previewEventEdit(real, ORGANIZER, event.id, { t: 'delete', node: { kind: 'subdepartment', id: busy.id } }, NOW)
    expect(blocked).toMatchObject({ ok: true, value: { blockers: [{ code: 'holder' }] } })
    expect(edit(real, event.id, { t: 'delete', node: { kind: 'subdepartment', id: empty.id } })).toMatchObject({ ok: true })
    const v = eventStore(real, event.id)!
    expect(v.subdepartments.has(empty.id)).toBe(false)
    expect(v.posts.size).toBe(n - team(empty.id).length)
    expect(errorsOf(validate(v as never))).toEqual([])
  })

  it('adaugă un post sub o echipă existentă: apare gol și se poate pune un om pe el', () => {
    const { real, event, view } = withEvent('conferinta')
    const team = [...view.subdepartments.values()][0]
    const n = view.posts.size
    expect(edit(real, event.id, { t: 'add', kind: 'post', parent: { kind: 'subdepartment', id: team.id }, name: 'Șofer de rezervă' })).toMatchObject({ ok: true })
    const v = eventStore(real, event.id)!
    expect(v.posts.size).toBe(n + 1)
    const made = [...v.posts.values()].find((p) => p.title === 'Șofer de rezervă')!
    expect(made).toMatchObject({ subdepartment_id: team.id, holder: '' })
    expect(addPerson(v, scopeOf(v), { name: 'Maria', email: 'm@t.ro', post: made.id }, NOW)).toMatchObject({ ok: true })
    // the edit is the same on every read of the event
    expect(eventStore(real, event.id)!.posts.get(made.id)?.title).toBe('Șofer de rezervă')
  })

  it('doar ce spune lista: nu se șterg departamente, nu se mută posturi, nu se adaugă scene', () => {
    const { real, event, view } = withEvent('conferinta')
    const dep = [...view.departments.values()][0]
    const p = post(view)
    for (const op of [
      { t: 'delete', node: { kind: 'department', id: dep.id } },
      { t: 'move', node: { kind: 'post', id: p.id }, to: { kind: 'subdepartment', id: [...view.subdepartments.values()][0].id } },
      { t: 'add_scene' },
      { t: 'add', kind: 'department', parent: { kind: 'direction', id: dep.direction_id }, name: 'Nou' },
    ] as Op[]) expect(previewEventEdit(real, ORGANIZER, event.id, op, NOW), op.t).toMatchObject({ ok: false, errors: [{ code: 'OP_NOT_ALLOWED' }] })
  })

  it('doar organizatorul și proprietarul; un post, orice alt rol sau un eveniment care nu există nu pot', () => {
    const { real, event, view } = withEvent('conferinta')
    const op: Op = { t: 'rename', node: { kind: 'post', id: post(view).id }, name: 'Alt nume' }
    expect(previewEventEdit(real, OWNER, event.id, op, NOW)).toMatchObject({ ok: true })
    expect(previewEventEdit(real, postAccess(post(view).id), event.id, op, NOW)).toMatchObject({ ok: false, errors: [{ code: 'NOT_ALLOWED' }] })
    expect(previewEventEdit(real, null, event.id, op, NOW)).toMatchObject({ ok: false, errors: [{ code: 'NOT_ALLOWED' }] })
    expect(previewEventEdit(real, ORGANIZER, 'ev9', op, NOW)).toMatchObject({ ok: false, errors: [{ code: 'EVENT_NOT_FOUND' }] })
    expect(previewEventEdit(real, ORGANIZER, event.id, { t: 'rename', node: { kind: 'post', id: 'nu-exista' }, name: 'x' }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'NOT_FOUND' }] })
    expect(previewEventEdit(real, ORGANIZER, event.id, { ...op, name: '' } as Op, NOW)).toMatchObject({ ok: false, errors: [{ code: 'BAD_NAME' }] })
  })

  it('anulează ultima schimbare; o adăugare pe care s-a pus deja un om nu se anulează', () => {
    const { real, event, view } = withEvent('conferinta')
    const team = [...view.subdepartments.values()][0]
    expect(undoEventEdit(real, ORGANIZER, event.id, NOW)).toMatchObject({ ok: false, errors: [{ code: 'NOTHING' }] })
    edit(real, event.id, { t: 'rename', node: { kind: 'post', id: post(view).id }, name: 'Alt nume' })
    expect(undoEventEdit(real, ORGANIZER, event.id, NOW)).toMatchObject({ ok: true })
    expect(eventStore(real, event.id)!.posts.get(post(view).id)?.title).toBe(post(view).title)
    edit(real, event.id, { t: 'add', kind: 'post', parent: { kind: 'subdepartment', id: team.id }, name: 'Nou' })
    const v = eventStore(real, event.id)!
    const made = [...v.posts.values()].find((p) => p.title === 'Nou')!
    addPerson(v, scopeOf(v), { name: 'Maria', email: 'm@t.ro', post: made.id }, NOW)
    expect(undoEventEdit(real, ORGANIZER, event.id, NOW)).toMatchObject({ ok: false, errors: [{ code: 'BLOCKED_holder' }] })
    expect(eventStore(real, event.id)!.posts.has(made.id)).toBe(true)
  })

  it('o schimbare care ar lăsa structura nevalidă e refuzată de aceleași verificări ca la constructor', () => {
    const { real, event, view } = withEvent('conferinta')
    const lead = post(view, 'sef_echipa')
    const under = [...view.posts.values()].find((p) => p.boss_id === lead.id)
    if (under) expect(previewEventEdit(real, ORGANIZER, event.id, { t: 'delete', node: { kind: 'post', id: lead.id } }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'HAS_CHILDREN' }] })
  })

  it('șablonul schimbat (cât timp nu e nimeni pe posturi) șterge schimbările, ca să nu rămână referințe la posturi care nu mai sunt', () => {
    const { real, event, view } = withEvent('conferinta')
    edit(real, event.id, { t: 'rename', node: { kind: 'post', id: post(view).id }, name: 'Alt nume' })
    expect(chooseTemplate(real, ORGANIZER, event.id, 'concert-arena', NOW)).toMatchObject({ ok: true })
    expect(real.evenimente.get(event.id)!.edits ?? []).toEqual([])
  })

  it('numărul schimbărilor e limitat', () => {
    const { real, event, view } = withEvent('conferinta')
    const p = post(view)
    for (let i = 0; i < MAX_EVENT_EDITS; i++) expect(edit(real, event.id, { t: 'rename', node: { kind: 'post', id: p.id }, name: `Nume ${i}` }), String(i)).toMatchObject({ ok: true })
    expect(edit(real, event.id, { t: 'rename', node: { kind: 'post', id: p.id }, name: 'Prea mult' })).toMatchObject({ ok: false, errors: [{ code: 'EDIT_LIMIT' }] })
  })
})
