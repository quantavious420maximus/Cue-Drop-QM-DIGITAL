import { describe, expect, it } from 'vitest'
import { parseCsv, readPeopleTable } from '../../src/domain/oameni/csv'

describe('parseCsv', () => {
  it('desparte pe virgulă, cu ghilimele, ghilimele duble și linii în câmp', () => {
    const r = parseCsv('nume,firma\n"Pop, Ana","Firma ""Alfa"""\n"Doi\nRânduri",X')
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.value.rows.map((x) => x.cells)).toEqual([['nume', 'firma'], ['Pop, Ana', 'Firma "Alfa"'], ['Doi\nRânduri', 'X']])
    expect(r.value.rows.map((x) => x.line)).toEqual([1, 2, 3])
  })

  it('alege singur separatorul: punct și virgulă sau tab', () => {
    const semi = parseCsv('nume;email\nAna;a@x.ro')
    const tab = parseCsv('nume\temail\nAna\ta@x.ro')
    for (const r of [semi, tab]) {
      expect(r.ok && r.value.rows[1].cells).toEqual(['Ana', 'a@x.ro'])
    }
  })

  it('trece peste BOM, linii goale și sfârșit de rând Windows, păstrând numărul liniei', () => {
    const r = parseCsv('﻿nume,email\r\n\r\nAna,a@x.ro\r\n')
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.value.rows).toEqual([{ line: 1, cells: ['nume', 'email'] }, { line: 3, cells: ['Ana', 'a@x.ro'] }])
  })

  it('refuză ghilimele rămase deschise și un fișier prea mare sau gol', () => {
    expect(parseCsv('nume\n"Ana')).toEqual({ ok: false, errors: [{ code: 'CSV_QUOTE', message: expect.any(String) }] })
    expect(parseCsv('   \n ')).toMatchObject({ ok: false, errors: [{ code: 'CSV_EMPTY' }] })
    expect(parseCsv('nume\n' + 'x'.repeat(200_000))).toMatchObject({ ok: false, errors: [{ code: 'CSV_TOO_BIG' }] })
  })
})

describe('readPeopleTable', () => {
  const read = (text: string) => {
    const p = parseCsv(text)
    if (!p.ok) throw new Error('parse')
    return readPeopleTable(p.value.rows)
  }

  it('recunoaște antetul în română și engleză, cu diacritice sau fără', () => {
    const t = read('Nume,E-mail,Telefon,Firmă,Cod post,Post\nAna,a@x.ro,0700,Alfa,1.2,Șef')
    expect(t.ok).toBe(true)
    if (!t.ok) return
    expect(t.value.rows[0]).toMatchObject({ line: 2, name: 'Ana', email: 'a@x.ro', phone: '0700', firm: 'Alfa', post_code: '1.2', post_name: 'Șef' })
    const en = read('name,email,phone,company,post\nBob,b@x.ro,1,Beta,Gate lead')
    expect(en.ok && en.value.rows[0]).toMatchObject({ name: 'Bob', firm: 'Beta', post_name: 'Gate lead', post_code: '' })
  })

  it('fără coloana de nume nu merge, iar coloanele necunoscute sunt doar raportate', () => {
    expect(read('email,post\na@x.ro,Z')).toMatchObject({ ok: false, errors: [{ code: 'NO_NAME_COLUMN' }] })
    const t = read('nume,culoare\nAna,roșu')
    expect(t.ok && t.value.ignored).toEqual(['culoare'])
  })

  it('un antet cu aceeași coloană de două ori e refuzat, iar o înregistrare fără nimic nu devine rând', () => {
    expect(read('nume,nume\nA,B')).toMatchObject({ ok: false, errors: [{ code: 'DUPLICATE_COLUMN' }] })
    const t = read('nume,email\n,\nAna,a@x.ro')
    expect(t.ok && t.value.rows.length).toBe(1)
  })

  it('taie câmpurile la lungimea de siguranță și scoate caracterele de control', () => {
    const t = read(`nume\n${'a'.repeat(300)}\u0007b`)
    expect(t.ok && t.value.rows[0].name.length).toBeLessThanOrEqual(200)
    expect(t.ok && t.value.rows[0].name.includes('\u0007')).toBe(false)
  })
})
