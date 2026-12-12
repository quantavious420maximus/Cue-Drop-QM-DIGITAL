/** The CSV the money pages export: `;` between fields (what Excel in Romanian expects), a comma as the decimal mark, UTF-8 with a BOM so diacritics open right. */
export const BOM = '﻿'
export const SEPARATOR = ';'

export type Cell = string | number | null

/** One field: quoted when it holds the separator, a quote, a line break or edge spaces; a text that a spreadsheet would run as a formula gets a leading apostrophe. */
export function field(value: Cell): string {
  if (value === null || value === undefined) return ''
  if (typeof value === 'number') return Number.isFinite(value) ? String(value).replace('.', ',') : ''
  let text = value.replace(/\r\n|\r|\n/g, ' ')
  if (/^[=+@\t]/.test(text) || /^-(?!\d)/.test(text)) text = `'${text}`
  return /[;"]/.test(text) || /^\s|\s$/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export const line = (cells: readonly Cell[]): string => cells.map(field).join(SEPARATOR)

/** The whole file: BOM, header, rows, each line ending in CRLF. */
export function toCsv(columns: readonly string[], rows: readonly (readonly Cell[])[]): string {
  return BOM + [line(columns), ...rows.map(line)].join('\r\n') + '\r\n'
}

/** Bani as lei with two decimals, a number for the spreadsheet. */
export const lei = (bani: number | null): number | null => (bani === null ? null : Math.round(bani) / 100)
