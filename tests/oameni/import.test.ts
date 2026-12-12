import { describe, expect, it } from 'vitest'
import { addPerson, commitImport, planImport } from '../../src/domain/oameni/import'
import { oameniState } from '../../src/domain/oameni/state'
import { MAX_IMPORT_ROWS, MAX_PEOPLE } from '../../src/domain/oameni/types'
import { list } from '../../src/domain/journal'
import { NOW, world } from './helpers'

const csv = (...lines: string[]) => lines.join('\n')

describe('previzualizarea unui import CSV', () => {
  it('un rând bun, o dublură și un post necunoscut: fiecare cu motivul lui, nimic scris', () => {
    const w = world()
    const free = w.own[0]
    const before = JSON.stringify(oameniState(w.store))
    const journal = w.store.journal.all().length
    const r = planImport(w.store, w.all, csv('nume,email,firma,cod post', `Ana Pop,ana@x.ro,Alfa SRL,${free.id}`, `Ana Pop,ANA@x.ro,Alfa SRL,${w.own[1].id}`, 'Bob Ionescu,bob@x.ro,Beta,nu-exista-9.9', ',nimeni@x.ro,,'))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    const [good, dup, unknown, noName] = r.value.rows
    expect(good).toMatchObject({ line: 2, name: 'Ana Pop', post_id: free.id, errors: [] })
    expect(dup.errors).toEqual(['DUPLICATE_IN_FILE'])
    expect(unknown.errors).toEqual(['POST_UNKNOWN'])
    expect(noName.errors).toEqual(['NAME_MISSING'])
    expect(r.value).toMatchObject({ add: 1, skip: 3 })
    expect(JSON.stringify(oameniState(w.store))).toBe(before)
    expect(w.store.journal.all().length).toBe(journal)
  })

  it('potrivește postul după cod sau după nume, fără să ghicească: un nume care se potrivește la mai multe posturi cere codul', () => {
    const w = world()
    const post = w.own[0]
    const title = post.title
    const sameTitle = [...w.store.posts.values()].filter((p) => p.title === title)
    const r = planImport(w.store, w.all, csv('nume,post', `A,${post.id}`, `B,${title}`))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.value.rows[0].post_id).toBe(post.id)
    if (sameTitle.length > 1) {
      expect(r.value.rows[1].errors).toEqual(['POST_AMBIGUOUS'])
      expect(r.value.rows[1].candidates.length).toBeGreaterThan(1)
    }
    const unique = [...w.store.posts.values()].find((p) => [...w.store.posts.values()].filter((q) => q.title === p.title).length === 1)!
    const byName = planImport(w.store, w.all, csv('nume,post', `C,${unique.title.toUpperCase()}`))
    expect(byName.ok && byName.value.rows[0].post_id).toBe(unique.id)
  })

  it('codul și numele care arată spre posturi diferite sunt refuzate', () => {
    const w = world()
    const r = planImport(w.store, w.all, csv('nume,cod,post', `A,${w.own[0].id},${w.other[0].title}`))
    expect(r.ok && r.value.rows[0].errors).toEqual(['POST_MISMATCH'])
  })

  it('un post ocupat de cineva deja sau de un rând anterior din fișier e refuzat', () => {
    const w = world()
    const p = w.own[0]
    expect(addPerson(w.store, w.all, { name: 'Deja Aici', post: p.id }, NOW).ok).toBe(true)
    const r = planImport(w.store, w.all, csv('nume,cod post', `X,${p.id}`, `Y,${w.own[1].id}`, `Z,${w.own[1].id}`))
    expect(r.ok && r.value.rows.map((x) => x.errors)).toEqual([['POST_TAKEN'], [], ['POST_TAKEN']])
  })

  it('o persoană revocată rămâne în evidență: aceeași adresă nu se adaugă a doua oară', () => {
    const w = world()
    const a = addPerson(w.store, w.all, { name: 'Ana', email: 'ana@x.ro' }, NOW)
    expect(a.ok).toBe(true)
    const r = planImport(w.store, w.all, csv('nume,email', 'Altă Ana,Ana@X.ro'))
    expect(r.ok && r.value.rows[0].errors).toEqual(['DUPLICATE'])
  })

  it('fără e-mail, dublura se prinde după nume și firmă, nu după nume singur', () => {
    const w = world()
    addPerson(w.store, w.all, { name: 'Ion Vasile', firm: 'Alfa' }, NOW)
    const r = planImport(w.store, w.all, csv('nume,firma', 'ion  vasile,ALFA', 'Ion Vasile,Beta', 'Ion Vasile,'))
    expect(r.ok && r.value.rows.map((x) => x.errors)).toEqual([['DUPLICATE'], [], []])
  })

  it('verifică e-mailul, telefonul și lungimile', () => {
    const w = world()
    const r = planImport(w.store, w.all, csv('nume,email,telefon,firma', 'A,nu-e-email,07,x', `${'n'.repeat(81)},a@b.ro,+40 700 111 222,${'f'.repeat(81)}`, 'B,b@b.ro,=cmd|x,'))
    expect(r.ok && r.value.rows.map((x) => x.errors)).toEqual([['EMAIL_BAD', 'PHONE_BAD'], ['NAME_LONG', 'FIRM_LONG'], ['PHONE_BAD']])
  })

  it('un șef de departament nu poate pune pe cineva într-un post din afara departamentului și nici lăsa un rând fără post la un director', () => {
    const w = world()
    const r = planImport(w.store, w.mine, csv('nume,cod post', `A,${w.other[0].id}`, `B,${w.own[0].id}`, 'C,'))
    expect(r.ok && r.value.rows.map((x) => x.errors)).toEqual([['POST_OUT_OF_SCOPE'], [], []])
    const row = r.ok ? r.value.rows[2] : null
    expect(row?.department_id).toBe(w.head.department_id)
  })

  it('numele de post se caută întâi în ce e al șefului: unic la el, chiar dacă există și în alte departamente', () => {
    const w = world()
    const all = [...w.store.posts.values()]
    const here = w.own.find((p) => all.filter((q) => q.title === p.title).length === 1)!
    // același titlu, într-un alt departament
    w.store.posts.set('copie-x', { ...w.other[0], id: 'copie-x', title: here.title })
    const r = planImport(w.store, w.mine, csv('nume,post', `A,${here.title}`))
    expect(r.ok && r.value.rows[0]).toMatchObject({ post_id: here.id, errors: [] })
    const wide = planImport(w.store, w.all, csv('nume,post', `A,${here.title}`))
    expect(wide.ok && wide.value.rows[0]).toMatchObject({ post_id: null, errors: ['POST_AMBIGUOUS'], candidates: [here.id, 'copie-x'].sort() })
    const mineIds = new Set(all.filter((p) => p.department_id === w.head.department_id).map((p) => p.id))
    const titles = new Map<string, typeof all>()
    for (const p of all) titles.set(p.title, [...(titles.get(p.title) ?? []), p])
    // un titlu care există doar în alt departament nu e al lui
    const elsewhere = [...titles.values()].find((ps) => ps.every((p) => !mineIds.has(p.id)) && ps.every((p) => p.department_id !== null))!
    const out = planImport(w.store, w.mine, csv('nume,post', `B,${elsewhere[0].title}`))
    expect(out.ok && out.value.rows[0].errors).toEqual(['POST_OUT_OF_SCOPE'])
  })

  it('refuză tot fișierul: fără coloana de nume, gol, prea multe rânduri', () => {
    const w = world()
    expect(planImport(w.store, w.all, 'email\na@b.ro')).toMatchObject({ ok: false, errors: [{ code: 'NO_NAME_COLUMN' }] })
    expect(planImport(w.store, w.all, '')).toMatchObject({ ok: false, errors: [{ code: 'CSV_EMPTY' }] })
    const many = ['nume', ...Array.from({ length: MAX_IMPORT_ROWS + 1 }, (_, i) => `P${i}`)].join('\n')
    expect(planImport(w.store, w.all, many)).toMatchObject({ ok: false, errors: [{ code: 'TOO_MANY_ROWS' }] })
  })
})

describe('confirmarea importului', () => {
  it('scrie doar rândurile bune, în jurnal pune numere și id-uri, nu nume, și dă raportul', () => {
    const w = world()
    const r = commitImport(w.store, w.all, csv('nume,email,firma,cod post', `Ana Pop,ana@x.ro,Alfa,${w.own[0].id}`, `Bob,bob@x.ro,,`, `Ana Pop,ana@x.ro,,`, 'Eli,,,nu-exista'), NOW)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.value).toMatchObject({ added: 2, skipped: 2 })
    expect(r.value.reasons).toEqual({ DUPLICATE_IN_FILE: 1, POST_UNKNOWN: 1 })
    const people = oameniState(w.store).people
    expect(people.map((p) => p.name)).toEqual(['Ana Pop', 'Bob'])
    expect(people[0]).toMatchObject({ post_id: w.own[0].id, firm: 'Alfa', source: 'csv', added_by: 'proprietar', department_id: w.own[0].department_id })
    expect(people[1]).toMatchObject({ post_id: null, department_id: null })
    const events = list(w.store, { type: 'oameni.import' })
    expect(events).toHaveLength(1)
    expect(JSON.stringify(events[0].data)).not.toMatch(/Ana|ana@x/)
    expect(events[0].data).toMatchObject({ added: 2, skipped: 2 })
  })

  it('verifică din nou la confirmare: ce s-a ocupat între timp nu se scrie', () => {
    const w = world()
    const text = csv('nume,cod post', `A,${w.own[0].id}`)
    const preview = planImport(w.store, w.all, text)
    expect(preview.ok && preview.value.add).toBe(1)
    addPerson(w.store, w.all, { name: 'Mai repede', post: w.own[0].id }, NOW)
    const r = commitImport(w.store, w.all, text, NOW)
    expect(r.ok && r.value).toMatchObject({ added: 0, skipped: 1, reasons: { POST_TAKEN: 1 } })
    expect(oameniState(w.store).people).toHaveLength(1)
  })

  it('o a doua confirmare a aceluiași fișier nu dublează pe nimeni', () => {
    const w = world()
    const text = csv('nume,email', 'A,a@x.ro', 'B,b@x.ro')
    expect(commitImport(w.store, w.all, text, NOW).ok).toBe(true)
    const again = commitImport(w.store, w.all, text, NOW)
    expect(again.ok && again.value).toMatchObject({ added: 0, skipped: 2, reasons: { DUPLICATE: 2 } })
    expect(oameniState(w.store).people).toHaveLength(2)
  })

  it('structura nu se atinge: posturile rămân cum au fost, cu titularii de demo', () => {
    const w = world()
    const before = JSON.stringify([...w.store.posts.values()])
    commitImport(w.store, w.all, csv('nume,cod post', `A,${w.own[0].id}`), NOW)
    expect(JSON.stringify([...w.store.posts.values()])).toBe(before)
  })

  it('un șef adaugă doar în departamentul lui: persoana fără post primește departamentul șefului', () => {
    const w = world()
    const r = commitImport(w.store, w.mine, csv('nume,cod post', `A,${w.own[0].id}`, 'B,'), NOW)
    expect(r.ok && r.value.added).toBe(2)
    const people = oameniState(w.store).people
    expect(people.every((p) => p.department_id === w.head.department_id && p.added_by === `post:${w.head.id}`)).toBe(true)
  })

  it('o limită de oameni oprește rândurile care nu mai încap, nu tot importul', () => {
    const w = world()
    const filler = Array.from({ length: MAX_PEOPLE - 1 }, (_, i) => ({ id: `om-f${i}`, name: `F${i}`, email: null, phone: null, firm: null, post_id: null, department_id: null, added_at: NOW.toISOString(), added_by: 'organizator', source: 'csv' as const, revoked_at: null, revoked_by: null }))
    w.store.oameni.set('state', { people: filler, invitations: [] })
    const r = commitImport(w.store, w.all, csv('nume', 'U', 'V'), NOW)
    expect(r.ok && r.value).toMatchObject({ added: 1, skipped: 1, reasons: { LIMIT_PEOPLE: 1 } })
  })
})

describe('adăugarea de mână', () => {
  it('trece prin aceleași reguli ca importul', () => {
    const w = world()
    expect(addPerson(w.store, w.all, { name: '' }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'NAME_MISSING' }] })
    expect(addPerson(w.store, w.all, { name: 'A', post: 'nu-exista' }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'POST_UNKNOWN' }] })
    const ok = addPerson(w.store, w.all, { name: 'Ana', email: 'ana@x.ro', post: w.own[0].id }, NOW)
    expect(ok.ok && ok.value).toMatchObject({ name: 'Ana', post_id: w.own[0].id, source: 'manual' })
    expect(addPerson(w.store, w.all, { name: 'Alta', post: w.own[0].id }, NOW)).toMatchObject({ ok: false, errors: [{ code: 'POST_TAKEN' }] })
  })
})
