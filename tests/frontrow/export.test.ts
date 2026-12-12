import { describe, expect, it } from 'vitest'
import { BOM } from '../../src/domain/bani/csv'
import { FRONTROW_NOTE, FRONTROW_TABLES, frontrowCsv, isFrontrowTable, safeText } from '../../src/domain/frontrow/export'
import { missionResults } from '../../src/domain/frontrow/queries'
import { NOW, seed } from './helpers'

/** The rows of a file as arrays of fields (the fields of the seed have no quotes inside). */
const rowsOf = (body: string): string[][] => body.replace(BOM, '').trimEnd().split('\r\n').map((l) => l.split(';'))
const col = (head: string[], name: string): number => head.findIndex((h) => h.startsWith(name))

describe('CSV-ul rezultatelor Frontrow', () => {
  it('are două tabele și numele lor se recunosc doar exact', () => {
    expect([...FRONTROW_TABLES]).toEqual(['pe-misiune', 'pe-artist'])
    expect(isFrontrowTable('pe-misiune')).toBe(true)
    expect(isFrontrowTable('pe-fani')).toBe(false)
    expect(isFrontrowTable(undefined)).toBe(false)
  })

  it('coloanele adăugate la 1 decembrie (răspunsuri în feed) vin la sfârșit, cele vechi își păstrează numele și locul', () => {
    const state = seed()
    const [head, ...rows] = rowsOf(frontrowCsv(state, 'pe-misiune', NOW).body)
    expect(head.slice(0, 14)).toEqual(['Misiune', 'Artist', 'Tip', 'Stare', 'Termen', 'Postări', 'Aprobate', 'De aprobat', 'Respinse', 'Vizualizări (MODEL, nu măsurate)', 'Puncte date', 'Cei mai activi fani', 'Au bilet (aceiași fani, da/nu)', 'Nota'])
    expect(head.slice(14)).toEqual(['Răspunsuri în feed (verificare simulată)', 'Puncte din răspunsuri în feed'])
    const m1 = rows.find((r) => r[0].startsWith('Fă un TikTok'))!
    expect([m1[14], m1[15]]).toEqual(['1', '5']) // f-2 replied once to the post s-1
    const [aHead, ...aRows] = rowsOf(frontrowCsv(state, 'pe-artist', NOW).body)
    expect(aHead.slice(0, 12)).toEqual(['Artist', 'Misiuni aprobate', 'Postări', 'Aprobate', 'De aprobat', 'Respinse', 'Vizualizări (MODEL, nu măsurate)', 'Puncte date (din misiuni)', 'Bonus de săptămână acordat', 'Cei mai activi fani', 'Au bilet (aceiași fani, da/nu)', 'Nota'])
    expect(aHead.slice(12)).toEqual(['Răspunsuri în feed (verificare simulată)', 'Puncte din răspunsuri în feed', 'Postări ale artistului în feed'])
    const sera = aRows.find((r) => r[0].startsWith('Sera'))!
    expect(sera.slice(12)).toEqual(['5', '25', '2'])
    expect(aRows.find((r) => r[0].startsWith('Matei'))!.slice(12)).toEqual(['0', '0', '2'])
  })

  it('începe cu BOM UTF-8, are diacriticele întregi, liniile se termină cu CRLF și numele fișierului spune tabelul', () => {
    const f = frontrowCsv(seed(), 'pe-misiune', NOW)
    expect(f.filename).toBe('scena-frontrow-pe-misiune.csv')
    expect(f.body.charCodeAt(0)).toBe(0xfeff)
    expect(f.body.endsWith('\r\n')).toBe(true)
    expect(f.body).toContain('Postări')
    expect(f.body).toContain('Zorilă'.slice(0, 3))
    expect(Buffer.from(f.body, 'utf8').subarray(0, 3).toString('hex')).toBe('efbbbf')
  })

  it('pe misiune: un rând pentru fiecare misiune aprobată, cu cifrele din rezultatele de pe ecran', () => {
    const state = seed()
    const [head, ...rows] = rowsOf(frontrowCsv(state, 'pe-misiune', NOW).body)
    const results = missionResults(state)
    expect(rows).toHaveLength(results.length)
    expect(rows.length).toBe(3) // the proposal m-4 is not a result
    const m1 = rows.find((r) => r[0].includes('Lumini de neon') && r[0].startsWith('Fă un TikTok'))!
    const r1 = results.find((r) => r.mission.id === 'm-1')!
    expect(m1[col(head, 'Postări')]).toBe(String(r1.submissions))
    expect(m1[col(head, 'Aprobate')]).toBe(String(r1.approved))
    expect(m1[col(head, 'De aprobat')]).toBe('2')
    expect(m1[col(head, 'Vizualizări')]).toBe(String(r1.modelViews))
    expect(m1[col(head, 'Stare')]).toBe('deschisă')
    expect(m1[col(head, 'Tip')]).toBe('creare')
  })

  it('punctele date sunt cele ale jurnalului pentru acea misiune, iar fanii cei mai activi vin în ordine', () => {
    const state = seed()
    const [head, ...rows] = rowsOf(frontrowCsv(state, 'pe-misiune', NOW).body)
    const m1 = rows.find((r) => r[0].startsWith('Fă un TikTok'))!
    // s-1 approved for 100 points (f-1), plus the invented reply of f-2 to s-1 in the feed (5 points), views not yet synced
    const lines = state.journal.filter((e) => e.delta > 0 && ['submission_approved', 'views', 'feed_reply'].includes(e.reason))
    const onM1 = lines.filter((e) => (e.reason === 'feed_reply' ? state.replies.find((r) => r.id === e.ref)?.postId : e.ref.split('#')[0]) === 's-1')
    expect(onM1.reduce((n, e) => n + e.delta, 0)).toBe(105)
    expect(Number(m1[col(head, 'Puncte date')])).toBe(onM1.reduce((n, e) => n + e.delta, 0))
    expect(m1[col(head, 'Cei mai activi fani')].startsWith('Corina D. (100 p)')).toBe(true)
    expect(m1[col(head, 'Cei mai activi fani')].split(', ').length).toBeLessThanOrEqual(3)
    // the second mission of the first artist is a creation mission with 60 base points, approved once (s-4)
    expect(rows.find((r) => r[0].startsWith('Fă un reel'))![col(head, 'Puncte date')]).toBe('60')
  })

  it('pe artist: sume pe misiunile artistului și bonusul săptămânii separat', () => {
    const state = seed()
    const [head, ...rows] = rowsOf(frontrowCsv(state, 'pe-artist', NOW).body)
    expect(rows).toHaveLength(2)
    const sera = rows.find((r) => r[0] === 'Sera Voinic')!
    expect(sera[col(head, 'Misiuni')]).toBe('2')
    expect(sera[col(head, 'Postări')]).toBe('4') // s-1, s-2, s-3 on m-1 and s-4 on m-2
    expect(sera[col(head, 'Aprobate')]).toBe('2')
    expect(sera[col(head, 'Bonus')]).toBe('0')
    const matei = rows.find((r) => r[0].startsWith('Matei'))!
    expect(matei[col(head, 'Postări')]).toBe('1')
    expect(matei[col(head, 'Respinse')]).toBe('1')
    expect(matei[col(head, 'Puncte date')]).toBe('0')
    expect(matei[col(head, 'Cei mai activi fani')]).toBe('')
  })

  it('vizualizările sunt numite MODEL în antet, iar fiecare rând spune că datele sunt de demo', () => {
    for (const table of FRONTROW_TABLES) {
      const [head, ...rows] = rowsOf(frontrowCsv(seed(), table, NOW).body)
      expect(head.some((h) => h.includes('MODEL')), table).toBe(true)
      // the note is a column of its own; the columns added on 1 December come after it, the older ones keep their names and places
      expect(head).toContain('Nota')
      expect(rows.length).toBeGreaterThan(0)
      for (const r of rows) {
        expect(r[head.indexOf('Nota')], table).toBe(FRONTROW_NOTE)
      }
    }
    expect(FRONTROW_NOTE).toContain('model')
    expect(FRONTROW_NOTE).toContain('demo')
    expect(FRONTROW_NOTE).not.toMatch(/[\u2014\u2013]/)
  })

  it('un nume de fan sau un titlu care începe cu = + - sau @ nu poate rula ca formulă, nici cu cifre după minus', () => {
    for (const bad of ['=HYPERLINK("http://x")', '+1+1', '-1+1', '-cmd', '@SUM(A1)', '\t=1', '\r=1']) {
      expect(safeText(bad).startsWith("'"), JSON.stringify(bad)).toBe(true)
    }
    expect(safeText('Corina D.')).toBe('Corina D.')
    expect(safeText('Fă un TikTok')).toBe('Fă un TikTok')
    const state = seed()
    state.fans = state.fans.map((f) => (f.id === 'f-1' ? { ...f, name: '=1+1' } : f.id === 'f-2' ? { ...f, name: '-2+3' } : f))
    state.missions = state.missions.map((m) => (m.id === 'm-3' ? { ...m, title: '@cmd|"/c calc"!A1' } : m))
    state.artists = state.artists.map((a) => (a.id === 'a-2' ? { ...a, name: '+Matei' } : a))
    for (const table of FRONTROW_TABLES) {
      const body = frontrowCsv(state, table, NOW).body
      for (const line of body.replace(BOM, '').split('\r\n')) {
        // no field of any line starts with a formula character: a quoted field is checked after its opening quote
        for (const cell of line.split(';')) expect(cell.replace(/^"/, ''), cell).not.toMatch(/^[=+@\t]|^-(?!\d)/)
      }
      expect(body).toContain("'=1+1")
    }
    const mission = frontrowCsv(state, 'pe-misiune', NOW).body
    expect(mission).toContain("'@cmd")
    // the fans' names inside the list of the most active are not at the start of a cell for the second place on, and the first place is guarded
    expect(rowsOf(mission).some((r) => r.some((c) => c.startsWith("'=1+1")))).toBe(true)
  })

  it('un câmp cu ghilimele sau punct și virgulă rămâne un singur câmp', () => {
    const state = seed()
    state.missions = state.missions.map((m) => (m.id === 'm-1' ? { ...m, title: 'Salut; "lume"' } : m))
    const body = frontrowCsv(state, 'pe-misiune', NOW).body
    expect(body).toContain('"Salut; ""lume"""')
  })

  it('fără nicio postare, fișierul are antetul și rândurile cu zerouri, nu cifre inventate', () => {
    const state = { ...seed(), submissions: [], journal: [], reactions: [] }
    const [head, ...rows] = rowsOf(frontrowCsv(state, 'pe-misiune', NOW).body)
    expect(rows.length).toBe(3)
    for (const r of rows) {
      for (const name of ['Postări', 'Aprobate', 'Vizualizări', 'Puncte date']) expect(r[col(head, name)], name).toBe('0')
      expect(r[col(head, 'Cei mai activi fani')]).toBe('')
    }
  })
})
