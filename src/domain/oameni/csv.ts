import { MAX_CSV_CHARS, fail, type Result } from './types'
import { plain } from './state'

export interface CsvRecord {
  /** The line of the file where the record starts, from 1. */
  line: number
  cells: string[]
}

/** The separator of the first line: whichever of `,` `;` and tab shows most outside quotes, a comma on a tie. */
function separatorOf(text: string): string {
  const counts: Record<string, number> = { ',': 0, ';': 0, '\t': 0 }
  let quoted = false
  for (const ch of text) {
    if (ch === '"') quoted = !quoted
    else if (!quoted && (ch === '\n' || ch === '\r')) break
    else if (!quoted && ch in counts) counts[ch]++
  }
  return [',', ';', '\t'].reduce((best, c) => (counts[c] > counts[best] ? c : best), ',')
}

/** CSV as people write it: quotes, doubled quotes, line breaks inside quotes, `\r\n`, a BOM, blank lines (skipped, but the line numbers stay true). Nothing is read as a formula or a command. */
export function parseCsv(input: string): Result<{ rows: CsvRecord[]; separator: string }> {
  if (input.length > MAX_CSV_CHARS) return fail('CSV_TOO_BIG', 'Textul e prea mare. Împarte fișierul în mai multe.')
  const text = input.replace(/^﻿/, '')
  if (text.trim() === '') return fail('CSV_EMPTY', 'Nu e nimic de citit.')
  const sep = separatorOf(text)
  const rows: CsvRecord[] = []
  let cells: string[] = []
  let cell = ''
  let quoted = false
  let line = 1
  let start = 1
  const endCell = () => {
    cells.push(cell)
    cell = ''
  }
  const endRow = () => {
    endCell()
    if (cells.some((c) => c.trim() !== '')) rows.push({ line: start, cells })
    cells = []
  }
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"'
          i++
        } else quoted = false
      } else {
        if (ch === '\n') line++
        cell += ch
      }
    } else if (ch === '"' && cell === '') quoted = true
    else if (ch === sep) endCell()
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      endRow()
      line++
      start = line
    } else cell += ch
  }
  if (quoted) return fail('CSV_QUOTE', 'Un câmp a rămas cu ghilimele deschise.')
  if (cell !== '' || cells.length > 0) endRow()
  return { ok: true, value: { rows, separator: sep } }
}

/** What a column of the header is. */
export type Column = 'name' | 'email' | 'phone' | 'firm' | 'post_code' | 'post_name'

const fold = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

const ALIASES: Record<Column, string[]> = {
  name: ['nume', 'name', 'nume si prenume', 'nume prenume', 'full name', 'fullname', 'persoana', 'person'],
  email: ['email', 'e mail', 'mail', 'adresa email'],
  phone: ['telefon', 'phone', 'tel', 'mobil', 'mobile', 'numar telefon'],
  firm: ['firma', 'company', 'companie', 'angajator', 'employer', 'organizatie', 'organization'],
  post_code: ['cod', 'cod post', 'post id', 'id post', 'post code', 'code', 'cod_post'],
  post_name: ['post', 'functie', 'rol', 'role', 'titlu', 'title', 'position', 'nume post'],
}

const columnOf = (header: string): Column | null => {
  const f = fold(header)
  return (Object.keys(ALIASES) as Column[]).find((c) => ALIASES[c].some((a) => fold(a) === f)) ?? null
}

/** One data row, every field cleaned and cut to a size no field of the product needs more than. */
export interface PeopleRow {
  line: number
  name: string
  email: string
  phone: string
  firm: string
  post_code: string
  post_name: string
}

const CELL_CAP = 200

/** The header decides what each column is; a file with no name column, or with one column twice, is refused as a whole. A row with nothing in it is not a row. */
export function readPeopleTable(records: CsvRecord[]): Result<{ rows: PeopleRow[]; ignored: string[] }> {
  const [header, ...body] = records
  if (!header) return fail('CSV_EMPTY', 'Nu e nimic de citit.')
  const map = header.cells.map(columnOf)
  const seen = new Set<Column>()
  for (const c of map) {
    if (!c) continue
    if (seen.has(c)) return fail('DUPLICATE_COLUMN', 'Aceeași coloană apare de două ori în antet.')
    seen.add(c)
  }
  if (!seen.has('name')) return fail('NO_NAME_COLUMN', 'Antetul nu are coloana „nume”.')
  const ignored = header.cells.filter((_, i) => !map[i]).map((h) => plain(h)).filter((h) => h !== '')
  const rows: PeopleRow[] = []
  for (const rec of body) {
    const row: PeopleRow = { line: rec.line, name: '', email: '', phone: '', firm: '', post_code: '', post_name: '' }
    map.forEach((c, i) => {
      if (c) row[c] = plain(rec.cells[i] ?? '').slice(0, CELL_CAP)
    })
    if (row.name || row.email || row.phone || row.firm || row.post_code || row.post_name) rows.push(row)
  }
  return { ok: true, value: { rows, ignored } }
}
