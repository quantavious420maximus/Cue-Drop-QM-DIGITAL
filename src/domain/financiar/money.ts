import type { Bani } from '../types'

/** Integer bani as lei with the Romanian format: `12.345,67 lei`. Never a float on the way: the integer part is cut from the integer. */
export function formatLei(bani: Bani, withUnit = true): string {
  const sign = bani < 0 ? '-' : ''
  const abs = Math.abs(Math.round(bani))
  const lei = Math.floor(abs / 100)
  const rest = String(abs % 100).padStart(2, '0')
  const grouped = String(lei).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `${sign}${grouped},${rest}${withUnit ? ' lei' : ''}`
}

/** Lei typed by a person (`1234,5`, `1.234,50`) as integer bani, or null when it is not a number. */
export function parseLei(text: string): Bani | null {
  const t = text.trim().replace(/\s|lei/gi, '')
  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(t)) return null
  const [int, dec = ''] = t.replace(/\./g, '').split(',')
  return Number(int) * 100 + Number(dec.padEnd(2, '0'))
}
