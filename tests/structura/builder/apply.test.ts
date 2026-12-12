import { describe, expect, it } from 'vitest'
import { controlClock } from '../../../src/domain/control/state'
import { createRequests } from '../../../src/domain/teren/dispatch'
import { issueLink, revokeLink } from '../../../src/domain/teren/links'
import { isActive } from '../../../src/domain/structura/duty'
import { isOn } from '../../../src/domain/structura/synthetic'
import { restoreSnapshot, takeSnapshot } from '../../../src/domain/snapshot'
import { applyBlockers, applyDraft, diffPatch, MAX_SNAPSHOT_CHARS, previewApply, previewRevert, revertApply } from '../../../src/domain/structura/builder/apply'
import { createDraft, editDraft, materialize } from '../../../src/domain/structura/builder/draft'
import { historyOf } from '../../../src/domain/structura/builder/history'
import { runEdit, undoEdit } from '../../../src/domain/structura/builder/run'
import { errorsOf, validate } from '../../../src/domain/structura/builder/validate'
import { sizeOf } from '../../../src/domain/structura/builder/templates'
import { createSeededStore, seedEverything } from '../../../src/domain/demo-data'
import { buildStore, type Store } from '../../../src/domain/store'
import { controlStore, headOfDepartment, NIGHT, NOON, ORG, OWNER } from './helpers'

const structureOf = (s: Store): string => JSON.stringify(['directions', 'departments', 'subdepartments', 'posts', 'workPoints', 'slots', 'transports'].map((c) => [...(s[c as 'posts'] as Map<string, unknown>).entries()]))

function draftWith(store: Store, ops: Parameters<typeof editDraft>[2][], template = 'festival-100k') {
  const made = createDraft(store, { template, name: 'Ediția de toamnă' }, ORG, NOON)
  if (!made.ok) throw new Error('draft')
  for (const op of ops) {
    const r = editDraft(store, made.value.id, op, ORG, NOON)
    if (!r.ok) throw new Error(r.errors[0].message)
  }
  return made.value.id
}

const RENAME = { t: 'rename', node: { kind: 'department', id: 'dep-30' }, name: 'Regie de scenă' } as const
const ADD_TEAM = { t: 'add', kind: 'subdepartment', parent: { kind: 'department', id: 'dep-30' }, name: 'Echipa de seară' } as const

describe('aplicarea unei ciorne: ce se schimbă, în previzualizare', () => {
  it('o ciornă egală cu structura activă nu are ce aplica', () => {
    const s = controlStore()
    const id = draftWith(s, [])
    const p = previewApply(s, id, ORG, NOON)
    expect(p.ok && p.value.empty).toBe(true)
    expect(p.ok && p.value.blockers).toEqual([])
    const done = applyDraft(s, id, p.ok ? p.value.fingerprint : '', ORG, NOON)
    expect(done.ok).toBe(false)
    expect(!done.ok && done.errors[0].code).toBe('NOTHING')
  })

  it('arată departamentele redenumite și echipele și posturile adăugate, și oamenii afectați', () => {
    const s = controlStore()
    const id = draftWith(s, [RENAME, ADD_TEAM])
    const p = previewApply(s, id, ORG, NOON)
    expect(p.ok).toBe(true)
    if (!p.ok) return
    expect(p.value.empty).toBe(false)
    expect(p.value.departments.renamed).toEqual([{ from: expect.any(String), to: 'Regie de scenă' }])
    expect(p.value.subdepartments.added).toBe(1)
    expect(p.value.directions).toEqual({ added: [], removed: [], renamed: [] })
    expect(p.value.posts.added).toBeGreaterThan(0)
    expect(p.value.posts.removed).toBe(0)
    expect(p.value.sizes.after.posts).toBe(p.value.sizes.before.posts + p.value.posts.added)
    expect(p.value.blockers).toEqual([])
    expect(p.value.too_big).toBe(false)
  })

  it('o direcție redenumită apare în previzualizare', () => {
    const s = controlStore()
    const dir = [...s.directions.values()][0]
    const id = draftWith(s, [{ t: 'rename', node: { kind: 'direction', id: dir.id }, name: 'Conducere și regie' }])
    const p = previewApply(s, id, ORG, NOON)
    expect(p.ok && p.value.directions.renamed).toEqual([{ from: dir.name, to: 'Conducere și regie' }])
    expect(p.ok && p.value.empty).toBe(false)
  })

  it('un post redenumit sau mutat numără oamenii afectați, cu titlul de acum', () => {
    const s = controlStore()
    const id = draftWith(s, [{ t: 'rename', node: { kind: 'post', id: 'F30' }, name: 'Șef regie de seară' }])
    const p = previewApply(s, id, ORG, NOON)
    expect(p.ok && p.value.posts.renamed).toBe(1)
    expect(p.ok && p.value.people.affected).toBe(1)
    expect(p.ok && p.value.people.names[0]).toContain(s.posts.get('F30')!.holder)
  })

  it('previzualizarea nu scrie nimic', () => {
    const s = controlStore()
    const id = draftWith(s, [RENAME])
    const before = structureOf(s)
    const seq = s.journal.all().length
    previewApply(s, id, ORG, NOON)
    previewApply(s, id, ORG, NOON)
    expect(structureOf(s)).toBe(before)
    expect(s.journal.all().length).toBe(seq)
    expect(s.structureSnapshots.size).toBe(0)
  })
})

describe('aplicarea: doar organizatorul și proprietarul, în doi pași', () => {
  it('un șef de departament sau fără drepturi nu previzualizează, nu aplică, nu revine', () => {
    const s = controlStore()
    const id = draftWith(s, [RENAME])
    const head = headOfDepartment(s, 'dep-30')
    expect(previewApply(s, id, head, NOON).ok).toBe(false)
    expect(applyDraft(s, id, 'x', head, NOON).ok).toBe(false)
    expect(revertApply(s, head, NOON).ok).toBe(false)
    expect(previewRevert(s, head, NOON).ok).toBe(false)
    const p = previewApply(s, id, OWNER, NOON)
    expect(p.ok).toBe(true)
    expect(s.structureSnapshots.size).toBe(0)
  })

  it('fără amprenta previzualizării nu se aplică, iar una veche nu mai e bună', () => {
    const s = controlStore()
    const id = draftWith(s, [RENAME])
    const p = previewApply(s, id, ORG, NOON)
    if (!p.ok) throw new Error('preview')
    const wrong = applyDraft(s, id, 'deadbeef', ORG, NOON)
    expect(!wrong.ok && wrong.errors[0].code).toBe('CHANGED')
    expect(s.structureSnapshots.size).toBe(0)
    // the draft changes after the preview: the old fingerprint no longer confirms
    editDraft(s, id, ADD_TEAM, ORG, NOON)
    const stale = applyDraft(s, id, p.value.fingerprint, ORG, NOON)
    expect(!stale.ok && stale.errors[0].code).toBe('CHANGED')
    expect(s.structureSnapshots.size).toBe(0)
  })

  it('aplică, ține structura de dinainte și scrie o singură linie în jurnal', () => {
    const s = controlStore()
    const id = draftWith(s, [RENAME, ADD_TEAM])
    const before = structureOf(s)
    const events = s.journal.all().length
    const p = previewApply(s, id, ORG, NOON)
    if (!p.ok) throw new Error('preview')
    const done = applyDraft(s, id, p.value.fingerprint, ORG, NOON)
    expect(done.ok).toBe(true)
    expect(structureOf(s)).not.toBe(before)
    expect(s.departments.get('dep-30')!.name).toBe('Regie de scenă')
    expect(sizeOf(s)).toEqual(p.value.sizes.after)
    expect(errorsOf(validate(s))).toEqual([])
    const added = s.journal.all().slice(events)
    expect(added.map((e) => e.type)).toEqual(['structura.draft_applied'])
    expect(added[0].actor).toBe('organizator')
    expect(added[0].data).toMatchObject({ draft_id: id, draft_name: 'Ediția de toamnă', posts_added: p.value.posts.added })
    const snap = s.structureSnapshots.get('latest')!
    expect(snap.draft_id).toBe(id)
    expect(JSON.stringify(snap).length).toBeLessThan(MAX_SNAPSHOT_CHARS / 4)
  })

  it('structura aplicată nu mai are nimic de aplicat din aceeași ciornă', () => {
    const s = controlStore()
    const id = draftWith(s, [RENAME])
    const p = previewApply(s, id, ORG, NOON)
    if (!p.ok) throw new Error('preview')
    expect(applyDraft(s, id, p.value.fingerprint, ORG, NOON).ok).toBe(true)
    const again = previewApply(s, id, ORG, NOON)
    expect(again.ok && again.value.empty).toBe(true)
  })

  it('o redenumire de loc se duce și în programul scenei și în punctul de plecare al transporturilor', () => {
    const s = controlStore()
    const stage = [...s.workPoints.values()].find((w) => w.kind === 'scena')!
    const id = draftWith(s, [{ t: 'rename', node: { kind: 'workpoint', id: stage.id }, name: 'Scena Delfin' }])
    const p = previewApply(s, id, ORG, NOON)
    if (!p.ok) throw new Error('preview')
    expect(p.value.places.renamed).toEqual([{ from: stage.display_name, to: 'Scena Delfin' }])
    expect(applyDraft(s, id, p.value.fingerprint, ORG, NOON).ok).toBe(true)
    const slots = [...s.slots.values()].filter((x) => x.work_point_id === stage.id)
    expect(slots.length).toBeGreaterThan(0)
    expect(slots.every((x) => x.stage === 'Scena Delfin')).toBe(true)
  })
})

describe('revenirea la structura anterioară', () => {
  const applied = () => {
    const s = controlStore()
    const id = draftWith(s, [RENAME, ADD_TEAM])
    const before = structureOf(s)
    const p = previewApply(s, id, ORG, NOON)
    if (!p.ok) throw new Error('preview')
    const done = applyDraft(s, id, p.value.fingerprint, ORG, NOON)
    if (!done.ok) throw new Error(done.errors[0].message)
    return { s, id, before }
  }

  it('readuce exact structura de dinainte, scrie o linie și folosește snapshotul', () => {
    const { s, before } = applied()
    const events = s.journal.all().length
    const prev = previewRevert(s, ORG, NOON)
    expect(prev.ok && prev.value.later_edits).toBe(0)
    expect(prev.ok && prev.value.blockers).toEqual([])
    const r = revertApply(s, ORG, NOON)
    expect(r.ok).toBe(true)
    expect(structureOf(s)).toBe(before)
    expect(s.journal.all().slice(events).map((e) => e.type)).toEqual(['structura.draft_reverted'])
    expect(s.structureSnapshots.size).toBe(0)
    expect(revertApply(s, ORG, NOON).ok).toBe(false)
  })

  it('aplicarea poate fi făcută din nou după revenire', () => {
    const { s, id } = applied()
    expect(revertApply(s, ORG, NOON).ok).toBe(true)
    const p = previewApply(s, id, ORG, NOON)
    expect(p.ok && p.value.empty).toBe(false)
    if (!p.ok) return
    expect(applyDraft(s, id, p.value.fingerprint, ORG, NOON).ok).toBe(true)
  })

  it('refuză dacă structura s-a schimbat după aplicare', () => {
    const { s } = applied()
    expect(runEdit(s, { t: 'rename', node: { kind: 'department', id: 'dep-31' }, name: 'Alt nume' }, ORG, NOON).ok).toBe(true)
    const prev = previewRevert(s, ORG, NOON)
    expect(prev.ok && prev.value.later_edits).toBe(1)
    const r = revertApply(s, ORG, NOON)
    expect(!r.ok && r.errors[0].code).toBe('LATER_EDITS')
    expect(s.departments.get('dep-30')!.name).toBe('Regie de scenă')
  })

  it('refuză dacă ce a creat aplicarea e deja legat de ceva', () => {
    const { s, before } = applied()
    const created = [...s.posts.values()].find((p) => !before.includes(JSON.stringify(p.id)))!
    const link = issueLink(s, created.id, 'organizator', new Date(NOON.getTime() + 3 * 3_600_000), NOON)
    expect(link.ok).toBe(true)
    const r = revertApply(s, ORG, NOON)
    expect(r.ok).toBe(false)
    expect(!r.ok && r.errors.map((e) => e.code)).toContain('BLOCKED_phone_link')
    if (link.ok) revokeLink(s, link.value.link.id, 'organizator', NOON)
    expect(revertApply(s, ORG, NOON).ok).toBe(true)
  })

  it('după aplicare și revenire, anularea unei schimbări de dinainte nu mai e posibilă (barieră în istoric)', () => {
    const s = controlStore()
    runEdit(s, { t: 'rename', node: { kind: 'department', id: 'dep-31' }, name: 'Nume vechi' }, ORG, NOON)
    expect(historyOf(s).applied).toHaveLength(1)
    const id = draftWith(s, [RENAME])
    const p = previewApply(s, id, ORG, NOON)
    if (!p.ok) throw new Error('preview')
    expect(applyDraft(s, id, p.value.fingerprint, ORG, NOON).ok).toBe(true)
    expect(historyOf(s).applied).toHaveLength(0)
    expect(undoEdit(s, ORG, NOON).ok).toBe(false)
    expect(historyOf(s).log.at(-1)?.kind).toBe('apply')
    expect(revertApply(s, ORG, NOON).ok).toBe(true)
    expect(historyOf(s).log.at(-1)?.kind).toBe('revert')
  })

  it('snapshotul trece prin salvarea magaziei și înapoi', () => {
    const built = buildStore(() => {})
    createSeededStore(built.store, NOON)
    seedEverything(built.store, NOON)
    const id = draftWith(built.store, [RENAME, ADD_TEAM])
    const p = previewApply(built.store, id, ORG, NOON)
    if (!p.ok) throw new Error('preview')
    expect(applyDraft(built.store, id, p.value.fingerprint, ORG, NOON).ok).toBe(true)
    const snap = JSON.parse(JSON.stringify(takeSnapshot(built)))
    const fresh = buildStore(() => {})
    restoreSnapshot(fresh, snap)
    expect(fresh.store.structureSnapshots.get('latest')?.draft_name).toBe('Ediția de toamnă')
    expect(fresh.store.departments.get('dep-30')!.name).toBe('Regie de scenă')
    expect(revertApply(fresh.store, ORG, NOON).ok).toBe(true)
    expect(fresh.store.departments.get('dep-30')!.name).not.toBe('Regie de scenă')
  })
})

describe('refuzul cu listă: nimic nu rămâne agățat de ce dispare', () => {
  /** A patch that removes exactly the given posts, for the checks that look at what still refers to them. */
  const removing = (s: Store, postIds: string[]) => {
    const { model } = materialize({ template: 'festival-100k', ops: [] }, NOON)
    for (const id of postIds) model.posts.delete(id)
    return diffPatch(s, model)
  }
  const codes = (s: Store, patch: ReturnType<typeof diffPatch>, now: Date) => applyBlockers(s, patch, now).map((b) => b.code)
  const leaf = (s: Store) => [...s.posts.values()].filter((p) => p.level === 'executie' && ![...s.posts.values()].some((q) => q.boss_id === p.id))

  it('o ciornă mică din șablon e refuzată cu o listă, nu aplicată pe jumătate', () => {
    const s = controlStore()
    const id = draftWith(s, [], 'concert-arena')
    const before = structureOf(s)
    const p = previewApply(s, id, ORG, NOON)
    expect(p.ok).toBe(true)
    if (!p.ok) return
    expect(p.value.posts.removed).toBeGreaterThan(100)
    expect(p.value.blockers.length).toBeGreaterThan(0)
    const done = applyDraft(s, id, p.value.fingerprint, ORG, NOON)
    expect(done.ok).toBe(false)
    expect(!done.ok && done.errors.length).toBe(p.value.blockers.length)
    expect(!done.ok && done.errors.every((e) => e.code.startsWith('BLOCKED_') || e.code === 'TOO_BIG')).toBe(true)
    expect(structureOf(s)).toBe(before)
    expect(s.structureSnapshots.size).toBe(0)
  })

  it('ture: un titular de tură acum', () => {
    const s = controlStore()
    for (const now of [NIGHT, NOON]) {
      const clock = controlClock(s, now)
      const on = leaf(s).find((p) => isActive(s, p) && isOn(p.shift, clock))
      if (!on) continue
      expect(codes(s, removing(s, [on.id]), now)).toContain('on_shift')
      return
    }
    throw new Error('niciun titular de tură găsit');
  })

  it('cereri de trimitere: o cerere deschisă către un post care dispare', () => {
    const s = controlStore()
    const post = leaf(s)[0]
    const to = [...s.workPoints.values()].find((w) => w.kind === 'scena')!
    createRequests(s, { people: [{ post_id: post.id, from_work_point_id: post.work_point_id }], to_work_point_id: to.id, by_post_id: null, by_label: 'Organizator' } as never, NOON)
    expect(codes(s, removing(s, [post.id]), NOON)).toContain('dispatch_request')
    const other = leaf(s).find((p) => p.id !== post.id)!
    expect(codes(s, removing(s, [other.id]), NOON)).not.toContain('dispatch_request')
  })

  it('linkuri de telefon: un link încă deschis, apoi revocat', () => {
    const s = controlStore()
    const post = leaf(s)[0]
    const link = issueLink(s, post.id, 'organizator', new Date(NOON.getTime() + 2 * 3_600_000), NOON)
    if (!link.ok) throw new Error('link')
    expect(codes(s, removing(s, [post.id]), NOON)).toContain('phone_link')
    revokeLink(s, link.value.link.id, 'organizator', NOON)
    expect(codes(s, removing(s, [post.id]), NOON)).not.toContain('phone_link')
  })

  it('firme: departamentul care le administrează sau locul unde lucrează dispare', () => {
    const s = controlStore()
    const firm = [...s.firms.values()][0]
    const { model } = materialize({ template: 'festival-100k', ops: [] }, NOON)
    model.departments.delete(firm.department_id)
    expect(applyBlockers(s, diffPatch(s, model), NOON).map((b) => b.code)).toContain('department_firms')
    const place = firm.work_point_ids[0]
    const m2 = materialize({ template: 'festival-100k', ops: [] }, NOON).model
    m2.workPoints.delete(place)
    expect(applyBlockers(s, diffPatch(s, m2), NOON).map((b) => b.code)).toContain('place_firms')
  })

  it('stocuri: un loc cu mișcări sau cereri de marfă dispare', () => {
    const s = controlStore()
    const place = [...s.workPoints.values()].find((w) => w.kind === 'bar')!
    const post = [...s.posts.values()].find((p) => p.level === 'executie')!
    s.stockRequests.set('cerere-test', { id: 'cerere-test', work_point_id: place.id, lines: [{ sku: 'apa', qty: 10 }], requested_by_post_id: post.id, requested_at: NOON.toISOString(), status: 'ceruta', decision_id: 'd', decided_by_post_id: null, decided_at: null, delivery_at: null })
    const move = { work_point_id: place.id }
    const { model } = materialize({ template: 'festival-100k', ops: [] }, NOON)
    model.workPoints.delete(move.work_point_id)
    expect(applyBlockers(s, diffPatch(s, model), NOON).map((b) => b.code)).toContain('place_stock')
  })

  it('salarizare: se recalculează din posturi, deci nu agață nimic, dar previzualizarea spune cât pleacă', () => {
    const s = controlStore()
    const id = draftWith(s, [], 'concert-arena')
    const p = previewApply(s, id, ORG, NOON)
    expect(p.ok && p.value.payroll.rows_removed).toBeGreaterThan(0)
    expect(p.ok && p.value.payroll.total_removed).toBeGreaterThan(0)
    expect(p.ok && p.value.blockers.some((b) => /salariz/i.test(b.message))).toBe(false)
  })

  it('o schimbare prea mare ca să poată fi restaurată e refuzată cu un motiv', () => {
    const s = controlStore()
    const id = draftWith(s, [], 'conferinta')
    const p = previewApply(s, id, ORG, NOON)
    expect(p.ok && p.value.too_big).toBe(true)
  })
})
